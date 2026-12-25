"""Fetch typed SDK contracts and expose JSON-compatible Home Assistant state."""

import asyncio
import logging
from collections.abc import Awaitable, Mapping
from datetime import timedelta
from time import monotonic, time
from typing import Any

from bsm_api_client import AuthError, BedrockServerManagerApi
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from pydantic import BaseModel

from .auth import needs_reauthentication
from .capabilities import RESOURCE_OPERATIONS
from .const import DOMAIN
from .state import ResourceState

_LOGGER = logging.getLogger(__name__)
MIN_API_TIMEOUT = 180
DEFAULT_TELEMETRY_PUSH_INTERVAL = 30.0
_METRICS_VOLATILE_KEYS = frozenset(
    {"timestamp", "epoch", "revision", "uptime_seconds", "loop_lag_ms"}
)
_ROUNDED_METRIC_KEYS = frozenset(
    {
        "app_cpu_percent",
        "app_ram_mb",
        "loop_lag_ms",
        "sys_cpu_percent",
        "sys_ram_mb",
        "sys_ram_total_mb",
        "sys_ram_percent",
        "disk_read_kib_s",
        "disk_write_kib_s",
        "net_rx_kib_s",
        "net_tx_kib_s",
    }
)


def _normalize_process_info(info: dict[str, Any] | None) -> dict[str, Any] | None:
    """Round noisy process floats so sub-decimal jitter does not churn Recorder."""
    if not isinstance(info, dict):
        return info
    normalized = dict(info)
    for key in ("cpu_percent", "memory_mb"):
        value = normalized.get(key)
        if isinstance(value, float):
            normalized[key] = round(value, 1)
    return normalized


def _normalize_metrics(payload: dict[str, Any]) -> dict[str, Any]:
    """Round noisy metric floats for stable Recorder storage."""
    normalized = dict(payload)
    for key in _ROUNDED_METRIC_KEYS:
        value = normalized.get(key)
        if isinstance(value, float):
            normalized[key] = round(value, 1)
    return normalized


def json_data(value: Any) -> Any:
    """Serialize nested contracts at the HA entity and frontend boundary."""
    if isinstance(value, BaseModel):
        return value.model_dump(mode="json")
    if isinstance(value, dict):
        return {key: json_data(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [json_data(item) for item in value]
    return value


class BsmCoordinator(DataUpdateCoordinator):
    """Preserve good data on partial failures and guard concurrent live updates."""

    def __init__(
        self,
        hass: HomeAssistant,
        api: BedrockServerManagerApi,
        name: str,
        scan_interval: int,
        config_entry: ConfigEntry | None = None,
    ) -> None:
        self.manager_device_id = (
            hass.data.get(DOMAIN, {})
            .get(config_entry.entry_id, {})
            .get("manager_device_id")
            if config_entry
            else None
        )
        self.api = api
        self.state = ResourceState()
        self.defaults: dict[str, Any] = {}
        self._push_generation: dict[str, int] = {}
        self.resource_revisions: dict[str, int] = {}
        self.unavailable_resources: set[str] = set()
        self.unsupported_resources: set[str] = set()
        self.forbidden_resources: set[str] = set()
        self.resource_errors: dict[str, dict[str, Any]] = {}
        self.resource_updated_at: dict[str, float] = {}
        self._requested_resources: set[str] | None = None
        self._full_refresh_pending = False
        super().__init__(
            hass,
            _LOGGER,
            config_entry=config_entry,
            name=name,
            update_interval=timedelta(seconds=scan_interval),
        )

    def invalidate(
        self, stamp: dict[str, Any], resources: set[str] | None = None
    ) -> bool:
        """Discard in-flight HTTP data when an accepted mutation event arrives."""
        accepted = self.state.invalidate(stamp)
        if accepted:
            for resource in resources or ():
                self.resource_revisions[resource] = (
                    self.resource_revisions.get(resource, 0) + 1
                )
            if resources is None:
                self._requested_resources = None
                self._full_refresh_pending = True
            elif self.data is not None and not self._full_refresh_pending:
                self._requested_resources = (
                    self._requested_resources or set()
                ) | resources
        return accepted

    def _publish_push(self, data: dict[str, Any]) -> None:
        """Publish live data without postponing HTTP polls or cancelling retries."""
        self.data = data
        self.last_update_success = True
        self.async_update_listeners()

    def schedule_refresh(self) -> None:
        """Schedule through the entry owner when available, including mutation bursts."""
        runtime = getattr(self.api, "runtime", None)
        if runtime is not None:
            runtime.schedule_refresh(self)
        else:
            self.hass.async_create_task(self.async_request_refresh())

    def diagnostics(self) -> dict[str, Any]:
        """Describe freshness and safe failure details for every coordinator."""
        return {
            "unavailable_resources": sorted(self.unavailable_resources),
            "unsupported_resources": sorted(self.unsupported_resources),
            "forbidden_resources": sorted(self.forbidden_resources),
            "resource_updated_at": dict(self.resource_updated_at),
            "resource_errors": dict(self.resource_errors),
        }

    def _record_error(self, key: str, error: Exception) -> None:
        """Keep error types and HTTP status without retaining credentials or payloads."""
        causes: list[str] = []
        cause = error.__cause__
        while cause is not None and len(causes) < 4:
            causes.append(type(cause).__name__)
            cause = cause.__cause__
        self.resource_errors[key] = {
            "type": type(error).__name__,
            "status_code": getattr(error, "status_code", None),
            "causes": causes,
            "occurred_at": time(),
        }
        _LOGGER.debug("BSM resource %s failed: %s", key, self.resource_errors[key])

    def supports(self, operation_id: str) -> bool:
        """Use discovered capabilities when available, otherwise shipped support."""
        if getattr(self.api, "schema", None) is None:
            return True
        capabilities = getattr(self.api, "capabilities", None)
        return capabilities is None or capabilities.has(operation_id)

    def allows_operation(self, operation: str) -> bool:
        access = getattr(self.api, "ha_access", None)
        return access is None or access.operation(
            operation, getattr(self, "server_name", None)
        )["state"] not in {"denied", "unsupported"}

    async def _refresh_access(self) -> None:
        access = getattr(self.api, "ha_access", None)
        if access is not None:
            try:
                await access.refresh(self.api)
            except AuthError as error:
                raise ConfigEntryAuthFailed(
                    "The BSM login needs to be renewed"
                ) from error

    def capability_attributes(self) -> dict[str, Any]:
        access = getattr(self.api, "ha_access", None)
        return (
            {"bsm_access": access.snapshot(getattr(self, "server_name", None))}
            if access is not None
            else {}
        )

    def resource_metadata(self, resource: str | None) -> dict[str, Any]:
        """Describe unsupported, unavailable and retained data independently."""
        updated = self.resource_updated_at.get(resource or "")
        state = (
            "forbidden"
            if resource in self.forbidden_resources
            else (
                "unsupported"
                if resource in self.unsupported_resources
                else (
                    "stale"
                    if updated
                    and (
                        resource in self.unavailable_resources
                        or not self.last_update_success
                    )
                    else (
                        "unavailable"
                        if resource in self.unavailable_resources
                        or not self.last_update_success
                        else "current" if updated else "unknown"
                    )
                )
            )
        )
        return {
            "bsm_resource_state": state,
            "bsm_updated_at": updated,
            "bsm_last_error": self.resource_errors.get(resource or ""),
        }

    def _permission_filtered_calls(
        self, calls: Mapping[str, Awaitable[Any]]
    ) -> dict[str, Awaitable[Any]]:
        """Avoid HTTP requests already known to be forbidden by current grants."""
        access = getattr(self.api, "ha_access", None)
        if access is not None:
            calls = dict(calls)
            for resource, call in calls.items():
                operation = RESOURCE_OPERATIONS.get(resource)
                if (
                    operation
                    and access.operation(operation, getattr(self, "server_name", None))[
                        "state"
                    ]
                    == "denied"
                ):
                    if hasattr(call, "close"):
                        call.close()

                    async def denied():
                        raise AuthError(
                            "The credential does not grant this resource",
                            status_code=403,
                        )

                    calls[resource] = denied()
        return dict(calls)

    async def _fetch(
        self,
        calls: Mapping[str, Awaitable[Any]],
        fields: dict[str, str],
        critical: str | None = None,
    ) -> dict:
        calls = self._permission_filtered_calls(calls)
        generation = self.state.generation
        push_generation = self._push_generation.copy()
        try:
            async with asyncio.timeout(MIN_API_TIMEOUT):
                results = await asyncio.gather(*calls.values(), return_exceptions=True)
        except TimeoutError as error:
            self.unavailable_resources.update(calls)
            for key in calls:
                self._record_error(key, error)
            raise UpdateFailed("Timed out communicating with BSM") from error
        # Expired credentials trigger reauthentication; forbidden resources do not.
        for key, result in zip(calls, results):
            if isinstance(result, AuthError) and needs_reauthentication(result):
                self._record_error(key, result)
                raise ConfigEntryAuthFailed(str(result)) from result
        data = {**self.defaults, **(self.data or {})}
        if generation != self.state.generation:
            return data
        successes, failures = self._merge_results(
            data, calls, results, fields, critical, push_generation
        )
        if not successes:
            if failures and not set(failures) <= self.forbidden_resources:
                raise UpdateFailed(
                    "No BSM data available: "
                    + ", ".join(
                        f"{key} ({self.resource_errors.get(key, {}).get('type', 'unknown')}, HTTP {self.resource_errors.get(key, {}).get('status_code')})"
                        for key in failures
                    )
                )
            return data
        data.update(status="success", message="Data updated")
        if failures:
            _LOGGER.debug(
                "Keeping previous %s data after partial fetch failure: %s",
                self.name,
                ", ".join(failures),
            )
        return data

    def _merge_results(
        self,
        data: dict,
        calls: Mapping[str, Awaitable[Any]],
        results: list[Any],
        fields: dict[str, str],
        critical: str | None,
        push_generation: dict[str, int],
    ) -> tuple[int, list[str]]:
        """Merge successful resources while keeping partial failures isolated."""
        successes = 0
        failures = []
        for key, result in zip(calls, results):
            if isinstance(result, Exception):
                self._record_error(key, result)
                if isinstance(result, AuthError) and result.status_code == 403:
                    self.forbidden_resources.add(key)
                    self.unavailable_resources.add(key)
                    failures.append(key)
                    continue
                self.unavailable_resources.add(key)
                if key == critical:
                    raise UpdateFailed(str(result)) from result
                failures.append(key)
                continue
            if push_generation.get(key, 0) != self._push_generation.get(key, 0):
                continue
            if self._apply_result(data, key, result, fields):
                successes += 1
        return successes, failures

    def _apply_result(
        self, data: dict, key: str, result: Any, fields: dict[str, str]
    ) -> bool:
        """Merge an accepted typed response into its independent resource."""
        payload = json_data(result)
        if key == "diagnostics":
            sections = {
                section.get("data", {}).get("kind"): section
                for section in payload.get("sections", [])
                if isinstance(section.get("data"), dict)
            }
            events = sections.get("events", {})
            transport = sections.get("transport", {})
            payload = {
                "issue_count": (
                    len(payload.get("summary", {}).get("findings", []))
                    if payload.get("summary", {}).get("status") in {"ok", "degraded"}
                    else None
                ),
                "event_pending_workers": (
                    events.get("data", {}).get("activity", {}).get("pending_workers")
                    if not events.get("stale")
                    and events.get("status") not in {"unknown", "unavailable"}
                    else None
                ),
                "delivery_failures": (
                    transport.get("data", {}).get("failed_sends")
                    if not transport.get("stale")
                    and transport.get("status") not in {"unknown", "unavailable"}
                    else None
                ),
            }
        stamp = payload
        if key == "metrics" and isinstance(payload.get("latest"), dict):
            latest = payload["latest"]
            if latest.get("epoch") is not None or latest.get("revision") is not None:
                stamp = latest
        if not self.state.accept(key, stamp):
            return False
        previous = data.get(key)
        if key == "summary":
            data.update(
                server_status=payload["status"],
                online_players=payload.get("players") or [],
                player_count=payload.get("player_count") or 0,
                players_available=payload.get("players_available", True),
                version=payload["version"],
            )
        else:
            value = payload.get(fields[key]) if fields[key] else payload
            data[key] = value if value is not None else self.defaults.get(key)
        if data.get(key) != previous:
            self.resource_revisions[key] = self.resource_revisions.get(key, 0) + 1
        self.forbidden_resources.discard(key)
        self.resource_errors.pop(key, None)
        self.unavailable_resources.discard(key)
        self.resource_updated_at[key] = time()
        return True


class MinecraftBedrockCoordinator(BsmCoordinator):
    """Coordinate server configuration, access control, backups and process metrics."""

    def __init__(
        self,
        hass: HomeAssistant,
        api_client: BedrockServerManagerApi,
        server_name: str,
        scan_interval: int,
        config_entry: ConfigEntry | None = None,
    ) -> None:
        super().__init__(
            hass,
            api_client,
            f"{DOMAIN} Server ({server_name})",
            scan_interval,
            config_entry,
        )
        self.server_name = server_name
        self.process_metric_consumers = 0
        self._min_push_interval = DEFAULT_TELEMETRY_PUSH_INTERVAL
        self._last_process_push: float = 0.0
        self.defaults = {
            "process_info": None,
            "server_settings": {},
            "allowlist": [],
            "properties": {},
            "server_permissions": [],
            "server_addons": {},
            "world_backups": [],
            "allowlist_backups": [],
            "permissions_backups": [],
            "properties_backups": [],
            "online_players": [],
            "server_bans": [],
            "server_status": "UNKNOWN",
            "player_count": 0,
        }

    def update_process_info(self, payload: dict[str, Any]) -> None:
        """Apply a revisioned process snapshot without churning unchanged state."""
        if not self.state.accept("process_info", payload):
            return
        had_error = (
            "process_info" in self.resource_errors
            or "process_info" in self.unavailable_resources
        )
        self.resource_errors.pop("process_info", None)
        self.unavailable_resources.discard("process_info")
        self.forbidden_resources.discard("process_info")
        self.resource_updated_at["process_info"] = time()
        # Prevent an HTTP poll started before this push from overwriting it.
        for key in ("process_info", "summary"):
            self._push_generation[key] = self._push_generation.get(key, 0) + 1
        previous_data = self.data or {}
        old_process = previous_data.get("process_info")
        old_status = previous_data.get("server_status", "UNKNOWN")
        process = _normalize_process_info(payload.get("process_info"))
        data = {
            **self.defaults,
            **previous_data,
            "process_info": process,
            "status": "success",
        }
        if process and process.get("pid"):
            data["server_status"] = "RUNNING"
        elif data["server_status"] == "RUNNING":
            data["server_status"] = "STOPPED"
        status_or_lifecycle_changed = (
            self.data is None
            or had_error
            or data["server_status"] != old_status
            or (old_process is None) != (process is None)
            or (old_process or {}).get("pid") != (process or {}).get("pid")
        )
        if not status_or_lifecycle_changed:
            if process == old_process:
                return
            now = monotonic()
            if (
                self._last_process_push
                and (now - self._last_process_push) < self._min_push_interval
            ):
                return
        self._last_process_push = monotonic()
        self._publish_push(data)

    @staticmethod
    def _group_snapshots(snapshots: list) -> dict[str, list[str]]:
        """Group portable backup snapshots by legacy component sensor keys."""
        component_map = {
            "world": "world_backups",
            "allowlist.json": "allowlist_backups",
            "permissions.json": "permissions_backups",
            "server.properties": "properties_backups",
        }
        grouped: dict[str, list[str]] = {
            "world_backups": [],
            "allowlist_backups": [],
            "permissions_backups": [],
            "properties_backups": [],
        }
        for item in snapshots:
            if not isinstance(item, dict):
                continue
            label = str(item.get("filename") or item.get("backup_id") or "")
            if not label:
                continue
            manifest = item.get("manifest")
            raw_components = (
                manifest.get("components") if isinstance(manifest, dict) else None
            )
            components = raw_components if isinstance(raw_components, list) else []
            matched = False
            for comp in components:
                target_key = component_map.get(str(comp))
                if target_key is not None:
                    grouped[target_key].append(label)
                    matched = True
            if not matched:
                grouped["world_backups"].append(label)
        return grouped

    async def _async_update_data(self) -> dict:
        servers, content, name = self.api.servers, self.api.content, self.server_name
        methods = {
            "process_info": servers.async_get_server_process_info,
            "server_settings": servers.async_get_server_settings,
            "allowlist": servers.async_get_server_allowlist,
            "properties": servers.async_get_server_properties,
            "server_permissions": servers.async_get_server_permissions_data,
            "server_addons": content.async_get_server_addons,
            "summary": servers.async_get_server_summary,
            **(
                {"server_bans": servers.async_get_server_bans}
                if self.supports("get_server_bans")
                else {}
            ),
        }
        if not self.supports("get_server_bans"):
            self.unsupported_resources.add("server_bans")
        else:
            self.unsupported_resources.discard("server_bans")
        requested = self._requested_resources
        self._requested_resources = None
        self._full_refresh_pending = False
        calls = {
            key: method(name)
            for key, method in methods.items()
            if requested is None
            or key in requested
            or key in self.unavailable_resources
        }
        fields = {
            "process_info": "process_info",
            "server_settings": "settings",
            "allowlist": "players",
            "properties": "properties",
            "server_permissions": "permissions",
            "server_addons": "addons",
            "server_bans": "bans",
        }
        legacy_list_backups = getattr(content, "async_list_server_backups", None)
        backup_keys = (
            "world_backups",
            "allowlist_backups",
            "permissions_backups",
            "properties_backups",
        )
        if callable(legacy_list_backups):
            for kind in ("world", "allowlist", "permissions", "properties"):
                key = f"{kind}_backups"
                if (
                    requested is None
                    or key in requested
                    or key in self.unavailable_resources
                ):
                    calls[key] = legacy_list_backups(name, kind)
                fields[key] = "backups"
            return await self._fetch(calls, fields, critical="process_info")

        want_backups = (
            requested is None
            or any(key in requested for key in backup_keys)
            or any(key in self.unavailable_resources for key in backup_keys)
        )
        backups_service = getattr(self.api, "backups", None)
        if want_backups and backups_service is not None:
            calls["_snapshots"] = backups_service.async_list(name)
            fields["_snapshots"] = "backups"
        data = await self._fetch(calls, fields, critical="process_info")
        snapshots = data.pop("_snapshots", None)
        if isinstance(snapshots, list):
            data.update(self._group_snapshots(snapshots))
        return data


class ManagerDataCoordinator(BsmCoordinator):
    """Coordinate manager information, player lists, content and plugin statuses."""

    def __init__(
        self,
        hass: HomeAssistant,
        api_client: BedrockServerManagerApi,
        scan_interval: int,
        config_entry: ConfigEntry | None = None,
    ) -> None:
        super().__init__(
            hass, api_client, f"{DOMAIN} Manager", scan_interval, config_entry
        )
        self.defaults = {
            "application_settings": {},
            "info": {},
            "global_players": [],
            "available_worlds": [],
            "available_addons": [],
            "plugins_status": {},
        }

    async def _async_update_data(self) -> dict:
        discovery = getattr(self.api, "discovery", None)
        if discovery is not None and not getattr(self, "_discovered", False):
            try:
                await discovery.discover(force=True)
                self._discovered = True
            except AuthError as error:
                if needs_reauthentication(error):
                    raise ConfigEntryAuthFailed(str(error)) from error
            except Exception:
                _LOGGER.debug(
                    "Runtime API discovery unavailable; using shipped contracts"
                )
        await self._refresh_access()
        if not self.supports("get_settings"):
            self.unsupported_resources.add("application_settings")
        else:
            self.unsupported_resources.discard("application_settings")
        old_version = (self.data or {}).get("info", {}).get("app_version")
        data = await self._fetch(
            {
                **(
                    {
                        "application_settings": self.api.application.async_get_all_settings()
                    }
                    if hasattr(self.api.application, "async_get_all_settings")
                    and self.supports("get_settings")
                    else {}
                ),
                "info": self.api.application.async_get_info(),
                "global_players": self.api.players.async_get_players(),
                "available_worlds": self.api.content.async_get_content_worlds(),
                "available_addons": self.api.content.async_get_content_addons(),
                "plugins_status": self.api.plugins.async_get_plugin_statuses(),
            },
            {
                "application_settings": "settings",
                "info": "",
                "global_players": "players",
                "available_worlds": "files",
                "available_addons": "files",
                "plugins_status": "plugins",
            },
        )
        new_version = data.get("info", {}).get("app_version")
        if old_version and new_version and old_version != new_version:
            self._discovered = False
        self._sync_manager_metadata(data)
        return data

    def _sync_manager_metadata(self, data: dict) -> None:
        """Recover device and diagnostic metadata when the info resource recovers."""
        if self.config_entry is None or "info" in self.unavailable_resources:
            return
        info = data.get("info") or {}
        version, os_type = info.get("app_version"), info.get("os_type")
        if not version or not os_type:
            return
        runtime = self.hass.data.get(DOMAIN, {}).get(self.config_entry.entry_id)
        if runtime is None:
            return
        runtime.update(manager_app_version=version, manager_os_type=os_type.lower())
        device_id = runtime.get("manager_device_id")
        if device_id is None:
            return
        registry = dr.async_get(self.hass)
        device = registry.async_get(device_id)
        model = os_type.capitalize()
        if isinstance(device, dr.DeviceEntry) and (
            device.sw_version != version or device.model != model
        ):
            registry.async_update_device(device_id, sw_version=version, model=model)


class ApplicationMonitorCoordinator(BsmCoordinator):
    """Live application/host observations with a bounded HTTP fallback poll."""

    def __init__(
        self,
        hass: HomeAssistant,
        api_client: BedrockServerManagerApi,
        scan_interval: int = 30,
        config_entry: ConfigEntry | None = None,
    ) -> None:
        super().__init__(
            hass,
            api_client,
            f"{DOMAIN} Application Monitor",
            scan_interval,
            config_entry,
        )
        self.defaults = {"metrics": {}, "health": {}}
        self.diagnostic_consumers = 0
        self.metric_consumers = 0
        self.websocket_connected = False
        self.http_connected = False
        self._min_push_interval = DEFAULT_TELEMETRY_PUSH_INTERVAL
        self._last_metrics_push: float = 0.0
        self._last_metrics_comparable: dict[str, Any] | None = None

    def set_websocket_connected(self, connected: bool) -> None:
        """Notify connection entities without changing HTTP availability."""
        self.websocket_connected = connected
        self.async_update_listeners()

    def update_metrics(self, payload: dict[str, Any]) -> None:
        """Store the latest live sample, throttling and deduplicating Recorder writes."""
        if not self.state.accept("metrics", payload):
            return
        had_error_or_empty = (
            "metrics" in self.resource_errors
            or "metrics" in self.unavailable_resources
            or not (self.data or {}).get("metrics")
        )
        self._push_generation["metrics"] = self._push_generation.get("metrics", 0) + 1
        self.resource_errors.pop("metrics", None)
        self.forbidden_resources.discard("metrics")
        self.unavailable_resources.discard("metrics")
        self.resource_updated_at["metrics"] = time()
        normalized = _normalize_metrics(payload)
        comparable = {
            k: v for k, v in normalized.items() if k not in _METRICS_VOLATILE_KEYS
        }
        if not had_error_or_empty:
            if comparable == self._last_metrics_comparable:
                return
            now = monotonic()
            if (
                self._last_metrics_push
                and (now - self._last_metrics_push) < self._min_push_interval
            ):
                return
        self._last_metrics_push = monotonic()
        self._last_metrics_comparable = comparable
        self._publish_push(
            {
                **self.defaults,
                **(self.data or {}),
                "metrics": normalized,
                "status": "success",
            }
        )

    async def _async_update_data(self) -> dict:
        for resource, operation in (
            ("metrics", "get_application_metrics"),
            ("health", "get_application_health"),
        ):
            if self.supports(operation):
                self.unsupported_resources.discard(resource)
            else:
                self.unsupported_resources.add(resource)
        if self.diagnostic_consumers and not self.supports(
            "get_application_diagnostics"
        ):
            self.unsupported_resources.add("diagnostics")
        else:
            self.unsupported_resources.discard("diagnostics")
        if {"metrics", "health"} <= self.unsupported_resources:
            self.http_connected = False
            return {**self.defaults, **(self.data or {})}
        try:
            data = await self._fetch(
                {
                    **(
                        {
                            "metrics": self.api.application.async_get_application_metrics()
                        }
                        if self.supports("get_application_metrics")
                        else {}
                    ),
                    **(
                        {"health": self.api.application.async_get_application_health()}
                        if self.supports("get_application_health")
                        else {}
                    ),
                    **(
                        {
                            "diagnostics": self.api.discovery.call(
                                "get_application_diagnostics", authenticated=True
                            )
                        }
                        if self.diagnostic_consumers
                        and self.supports("get_application_diagnostics")
                        else {}
                    ),
                },
                {"metrics": "latest", "health": "", "diagnostics": ""},
            )
        except (UpdateFailed, ConfigEntryAuthFailed):
            self.http_connected = False
            raise
        self.http_connected = True
        return data
