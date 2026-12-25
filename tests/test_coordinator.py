"""Current contract serialization and HTTP/WebSocket ordering regressions."""

import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from bsm_api_client import AuthError, CannotConnectError
from bsm_api_client.models import (
    BackupSummary,
    GetAllKnownPlayersResponse,
    GetAllowlistResponse,
    GetAllServerSettingsResponse,
    GetBedrockProcessInfoResponse,
    GetPermissionsResponse,
    GetPluginStatusesResponse,
    GetPropertiesResponse,
    GetServerBansResponse,
    GetSystemAndAppInfoResponse,
    ListAvailableAddonsResponse,
    ListAvailableWorldsResponse,
    ListInstalledAddonsResponse,
    ListSnapshotsResponse,
    ServerSummary,
)
from homeassistant.exceptions import ConfigEntryAuthFailed
from homeassistant.helpers.update_coordinator import UpdateFailed

from custom_components.bedrock_server_manager.coordinator import (
    ManagerDataCoordinator,
    MinecraftBedrockCoordinator,
)


def server_api(api):
    responses = {
        "async_get_server_process_info": GetBedrockProcessInfoResponse(
            status="success", process_info=None, epoch="one", revision=1
        ),
        "async_get_server_settings": GetAllServerSettingsResponse(
            status="success", settings={"settings": {"target_version": "LATEST"}}
        ),
        "async_get_server_allowlist": GetAllowlistResponse(
            status="success", players=[{"name": "Alex", "ignoresPlayerLimit": False}]
        ),
        "async_get_server_properties": GetPropertiesResponse(
            properties={"server-name": "Example"}, raw_content="server-name=Example"
        ),
        "async_get_server_permissions_data": GetPermissionsResponse(
            permissions=[{"name": "Alex", "xuid": "123", "permission_level": "member"}]
        ),
        "async_get_server_bans": GetServerBansResponse(
            bans=[{"player_name": "Blocked", "xuid": "321"}]
        ),
        "async_get_server_summary": ServerSummary(
            name="test", status="INSTALLED", version="1.21", epoch="one", revision=1
        ),
    }
    for method, response in responses.items():
        setattr(api.servers, method, AsyncMock(return_value=response))
    api.content.async_get_server_addons = AsyncMock(
        return_value=ListInstalledAddonsResponse(
            status="success", addons={"behavior_packs": [], "resource_packs": []}
        )
    )
    api.backups = SimpleNamespace(
        async_list=AsyncMock(
            return_value=ListSnapshotsResponse(
                backups=[
                    BackupSummary(
                        backup_id="snap-1",
                        filename="backup.zip",
                        size=1024,
                        encrypted=False,
                    )
                ]
            )
        )
    )
    return api


@pytest.mark.asyncio
async def test_server_contracts_are_json_compatible(hass, api):
    coordinator = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    data = await coordinator._async_update_data()
    assert data["allowlist"][0]["name"] == "Alex"
    assert data["server_permissions"][0]["permission_level"] == "member"
    assert data["server_bans"][0]["player_name"] == "Blocked"
    assert data["world_backups"] == ["backup.zip"]
    assert data["server_addons"] == {"behavior_packs": [], "resource_packs": []}
    assert data["server_status"] == "INSTALLED"
    assert data["process_info"] is None


@pytest.mark.asyncio
async def test_manager_handles_available_addons_contract(hass, api):
    api.application.async_get_info = AsyncMock(
        return_value=GetSystemAndAppInfoResponse(
            app_version="4.1.0b1",
            os_type="linux",
            splash_text="Test",
            timezone="America/Los_Angeles",
        )
    )
    api.players.async_get_players = AsyncMock(
        return_value=GetAllKnownPlayersResponse(status="success", players=[])
    )
    api.content.async_get_content_worlds = AsyncMock(
        return_value=ListAvailableWorldsResponse(
            status="success", files=["world.mcworld"]
        )
    )
    api.content.async_get_content_addons = AsyncMock(
        return_value=ListAvailableAddonsResponse(files=["pack.mcaddon"])
    )
    api.plugins.async_get_plugin_statuses = AsyncMock(
        return_value=GetPluginStatusesResponse(status="success", plugins={})
    )
    coordinator = ManagerDataCoordinator(hass, api, 600)
    data = await coordinator._async_update_data()
    assert data["available_addons"] == ["pack.mcaddon"]
    assert data["available_worlds"] == ["world.mcworld"]

    assert data["info"]["app_version"] == "4.1.0b1"
    assert data["info"]["os_type"] == "linux"
    assert data["info"]["splash_text"] == "Test"
    assert data["info"]["timezone"] == "America/Los_Angeles"
    assert "info" not in data["info"]


@pytest.mark.asyncio
async def test_partial_failure_preserves_last_good_data(hass, api):
    coordinator = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    coordinator.async_set_updated_data(await coordinator._async_update_data())
    api.servers.async_get_server_allowlist.side_effect = CannotConnectError("offline")
    assert (await coordinator._async_update_data())["allowlist"] == coordinator.data[
        "allowlist"
    ]
    assert (
        coordinator.diagnostics()["resource_errors"]["allowlist"]["type"]
        == "CannotConnectError"
    )
    assert "offline" not in str(coordinator.diagnostics()["resource_errors"])
    api.servers.async_get_server_allowlist.side_effect = None
    await coordinator._async_update_data()
    assert "allowlist" not in coordinator.resource_errors


@pytest.mark.asyncio
async def test_noncritical_auth_failure_triggers_reauthentication(hass, api):
    coordinator = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    api.servers.async_get_server_allowlist.side_effect = AuthError("expired")
    with pytest.raises(ConfigEntryAuthFailed):
        await coordinator._async_update_data()


@pytest.mark.asyncio
async def test_process_failure_makes_server_unavailable(hass, api):
    coordinator = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    api.servers.async_get_server_process_info.side_effect = CannotConnectError(
        "offline"
    )
    with pytest.raises(UpdateFailed):
        await coordinator._async_update_data()


@pytest.mark.asyncio
async def test_push_during_http_poll_preserves_live_process_and_configuration(
    hass, api
):
    coordinator = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    coordinator.async_set_updated_data(await coordinator._async_update_data())
    ready, release = asyncio.Event(), asyncio.Event()
    original = api.servers.async_get_server_process_info.return_value

    async def delayed(*args):
        ready.set()
        await release.wait()
        return original

    api.servers.async_get_server_process_info.side_effect = delayed
    task = asyncio.create_task(coordinator._async_update_data())
    await ready.wait()
    coordinator.update_process_info(
        {
            "epoch": "one",
            "revision": 2,
            "process_info": {"pid": 123, "cpu_percent": 1, "memory_mb": 80},
        }
    )
    release.set()
    data = await task
    assert data["process_info"]["pid"] == 123
    assert data["server_status"] == "RUNNING"
    assert data["properties"] == {"server-name": "Example"}
    coordinator.update_process_info(
        {"epoch": "one", "revision": 1, "process_info": None}
    )
    assert coordinator.data["process_info"]["pid"] == 123


@pytest.mark.asyncio
async def test_mutation_invalidates_http_request_already_in_flight(hass, api):
    coordinator = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    coordinator.async_set_updated_data(await coordinator._async_update_data())
    ready, release = asyncio.Event(), asyncio.Event()

    async def delayed(*args):
        ready.set()
        await release.wait()
        return GetPropertiesResponse(properties={"server-name": "old"}, raw_content="")

    api.servers.async_get_server_properties.side_effect = delayed
    task = asyncio.create_task(coordinator._async_update_data())
    await ready.wait()
    assert coordinator.invalidate({"epoch": "one", "revision": 2})
    release.set()
    assert (await task)["properties"] == {"server-name": "Example"}


@pytest.mark.asyncio
async def test_scoped_events_fetch_only_affected_resources_and_full_refresh_wins(
    hass, api
):
    server_api(api)
    coordinator = MinecraftBedrockCoordinator(hass, api, "test", 30)
    await coordinator.async_refresh()
    api.servers.async_get_server_process_info.reset_mock()
    api.servers.async_get_server_properties.reset_mock()
    coordinator.invalidate({}, {"properties"})
    await coordinator.async_refresh()
    api.servers.async_get_server_properties.assert_awaited_once()
    api.servers.async_get_server_process_info.assert_not_awaited()
    coordinator.invalidate({})
    coordinator.invalidate({}, {"properties"})
    await coordinator.async_refresh()
    api.servers.async_get_server_process_info.assert_awaited_once()


@pytest.mark.asyncio
async def test_optional_bans_skip_absent_runtime_capability(hass, api):

    from bsm_api_client.openapi import ApiCapabilities

    server_api(api)
    api.schema = {"openapi": "3.1.0"}
    api.capabilities = ApiCapabilities({})
    coordinator = MinecraftBedrockCoordinator(hass, api, "test", 30)
    await coordinator.async_refresh()
    api.servers.async_get_server_bans.assert_not_awaited()
    assert coordinator.data["server_bans"] == []


@pytest.mark.asyncio
async def test_resource_freshness_distinguishes_current_stale_and_unsupported(
    hass, api
):
    coordinator = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    await coordinator.async_refresh()
    assert (
        coordinator.resource_metadata("properties")["bsm_resource_state"] == "current"
    )
    previous = coordinator.resource_updated_at["properties"]
    api.servers.async_get_server_properties.side_effect = CannotConnectError("offline")
    coordinator.invalidate({}, {"properties"})
    await coordinator.async_refresh()
    metadata = coordinator.resource_metadata("properties")
    assert metadata["bsm_resource_state"] == "stale"
    assert metadata["bsm_updated_at"] == previous
    assert metadata["bsm_last_error"]["type"] == "CannotConnectError"
    coordinator.unsupported_resources.add("server_bans")
    assert (
        coordinator.resource_metadata("server_bans")["bsm_resource_state"]
        == "unsupported"
    )


@pytest.mark.asyncio
async def test_live_metrics_do_not_postpone_http_recovery_after_an_outage(hass, api):
    from custom_components.bedrock_server_manager.coordinator import (
        ApplicationMonitorCoordinator,
    )

    api.application.async_get_application_metrics = AsyncMock(
        side_effect=[CannotConnectError("router restarting"), {"latest": {"cpu": 1}}]
    )
    api.application.async_get_application_health = AsyncMock(
        side_effect=[CannotConnectError("router restarting"), {"health": "healthy"}]
    )
    coordinator = ApplicationMonitorCoordinator(hass, api, scan_interval=1)
    remove = coordinator.async_add_listener(lambda: None)
    try:
        await coordinator.async_refresh()
        assert not coordinator.http_connected
        deadline = coordinator._unsub_refresh.__self__.when()
        for revision in range(1, 21):
            coordinator.update_metrics({"epoch": "a", "revision": revision, "cpu": 1})
            assert coordinator._unsub_refresh.__self__.when() == deadline
            assert not coordinator.http_connected
        # The real HA scheduler must still perform the recovery read despite pushes.
        await asyncio.sleep(max(0, deadline - hass.loop.time()) + 0.05)
        await hass.async_block_till_done()
        assert coordinator.http_connected
        assert "health" not in coordinator.unavailable_resources
        assert coordinator.data["health"]["health"] == "healthy"
    finally:
        remove()
        await coordinator.async_shutdown()


@pytest.mark.asyncio
async def test_live_process_updates_preserve_the_server_http_poll_deadline(hass, api):
    server_api(api)
    coordinator = MinecraftBedrockCoordinator(hass, api, "test", 30)
    remove = coordinator.async_add_listener(lambda: None)
    try:
        await coordinator.async_refresh()
        deadline = coordinator._unsub_refresh.__self__.when()
        for revision in range(2, 12):
            coordinator.update_process_info(
                {"epoch": "one", "revision": revision, "process_info": {"pid": 123}}
            )
            assert coordinator._unsub_refresh.__self__.when() == deadline
        assert coordinator.data["server_status"] == "RUNNING"
    finally:
        remove()
        await coordinator.async_shutdown()


@pytest.mark.asyncio
async def test_live_recovery_clears_resource_errors(hass, api):
    from custom_components.bedrock_server_manager.coordinator import (
        ApplicationMonitorCoordinator,
    )

    monitor = ApplicationMonitorCoordinator(hass, api)
    monitor._record_error("metrics", CannotConnectError("offline"))
    monitor.unavailable_resources.add("metrics")
    monitor.update_metrics({"epoch": "a", "revision": 1, "app_cpu_percent": 1})
    assert monitor.resource_metadata("metrics")["bsm_last_error"] is None
    server = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    server._record_error("process_info", CannotConnectError("offline"))
    server.update_process_info({"epoch": "a", "revision": 1, "process_info": None})
    assert server.resource_metadata("process_info")["bsm_last_error"] is None


@pytest.mark.asyncio
async def test_unavailable_players_do_not_make_server_status_unavailable(hass, api):
    from custom_components.bedrock_server_manager.const import KEY_ONLINE_PLAYERS_COUNT
    from custom_components.bedrock_server_manager.sensor import (
        SERVER_SENSOR_DESCRIPTIONS,
        MinecraftServerSensor,
    )

    coordinator = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    api.servers.async_get_server_summary.return_value = ServerSummary(
        name="test",
        status="RUNNING",
        version="1.21",
        player_count=0,
        players=[],
        players_available=False,
    )
    coordinator.async_set_updated_data(await coordinator._async_update_data())

    def sensor(key):
        description = next(d for d in SERVER_SENSOR_DESCRIPTIONS if d.key == key)
        return MinecraftServerSensor(
            coordinator,
            description,
            "test",
            ("bedrock_server_manager", "http://host_test"),
            None,
            None,
            None,
        )

    assert coordinator.data["players_available"] is False
    assert not sensor(KEY_ONLINE_PLAYERS_COUNT).available
    assert sensor("status").available


@pytest.mark.asyncio
async def test_manager_preserves_new_plugin_scope_flags_via_typed_sdk(hass, api):
    """Keep scope and runtime metadata from the released plugin model."""
    api.application.async_get_info = AsyncMock(
        return_value=GetSystemAndAppInfoResponse(
            app_version="4", os_type="linux", splash_text="Test"
        )
    )
    api.players.async_get_players = AsyncMock(
        return_value=GetAllKnownPlayersResponse(status="success", players=[])
    )
    api.content.async_get_content_worlds = AsyncMock(
        return_value=ListAvailableWorldsResponse(status="success", files=[])
    )
    api.content.async_get_content_addons = AsyncMock(
        return_value=ListAvailableAddonsResponse(files=[])
    )
    api.plugins.async_get_plugin_statuses = AsyncMock(
        return_value=GetPluginStatusesResponse(
            plugins={
                "profiles": {
                    "enabled": True,
                    "has_global_settings": True,
                    "has_server_settings": True,
                    "permissions": ["plugins:read"],
                    "status": "LOADED",
                }
            }
        )
    )
    api.discovery = SimpleNamespace(
        discover=AsyncMock(return_value={}),
        call=AsyncMock(
            return_value={
                "status": "success",
                "plugins": {
                    "profiles": {
                        "enabled": True,
                        "has_global_settings": True,
                        "has_server_settings": True,
                    }
                },
            }
        ),
    )
    coordinator = ManagerDataCoordinator(hass, api, 600)
    data = await coordinator._async_update_data()
    assert data["plugins_status"]["profiles"]["has_global_settings"] is True
    assert data["plugins_status"]["profiles"]["has_server_settings"] is True
    api.plugins.async_get_plugin_statuses.assert_awaited_once()


@pytest.mark.asyncio
async def test_live_telemetry_pushes_deduplicate_round_and_throttle(hass, api):
    from custom_components.bedrock_server_manager.coordinator import (
        ApplicationMonitorCoordinator,
    )

    monitor = ApplicationMonitorCoordinator(hass, api)
    notifications = 0

    def on_update():
        nonlocal notifications
        notifications += 1

    remove = monitor.async_add_listener(on_update)
    try:
        monitor.update_metrics(
            {
                "epoch": "a",
                "revision": 1,
                "timestamp": 1000.0,
                "uptime_seconds": 10.0,
                "app_cpu_percent": 1.24,
                "app_ram_mb": 128.44,
            }
        )
        assert notifications == 1
        assert monitor.data["metrics"]["app_cpu_percent"] == 1.2
        assert monitor.data["metrics"]["app_ram_mb"] == 128.4

        # Sub-decimal jitter + ticking uptime/timestamp must not notify listeners.
        monitor.update_metrics(
            {
                "epoch": "a",
                "revision": 2,
                "timestamp": 1003.0,
                "uptime_seconds": 13.0,
                "app_cpu_percent": 1.21,
                "app_ram_mb": 128.42,
            }
        )
        assert notifications == 1

        # A real change inside the throttle window is also suppressed until interval elapses.
        monitor.update_metrics(
            {
                "epoch": "a",
                "revision": 3,
                "timestamp": 1006.0,
                "uptime_seconds": 16.0,
                "app_cpu_percent": 5.0,
                "app_ram_mb": 128.4,
            }
        )
        assert notifications == 1

        # Once the throttle window elapses, real changes publish.
        monitor._last_metrics_push -= 31.0
        monitor.update_metrics(
            {
                "epoch": "a",
                "revision": 4,
                "timestamp": 1036.0,
                "uptime_seconds": 46.0,
                "app_cpu_percent": 5.0,
                "app_ram_mb": 128.4,
            }
        )
        assert notifications == 2
        assert monitor.data["metrics"]["app_cpu_percent"] == 5.0
    finally:
        remove()

    # Server process_info: stopped->stopped is suppressed; stopped->running publishes immediately.
    server = MinecraftBedrockCoordinator(hass, server_api(api), "test", 30)
    server.async_set_updated_data(await server._async_update_data())
    server_notifications = 0

    def on_server_update():
        nonlocal server_notifications
        server_notifications += 1

    remove_server = server.async_add_listener(on_server_update)
    try:
        server.update_process_info(
            {"epoch": "one", "revision": 2, "process_info": None}
        )
        assert server_notifications == 0

        server.update_process_info(
            {
                "epoch": "one",
                "revision": 3,
                "process_info": {"pid": 99, "cpu_percent": 3.44, "memory_mb": 200.12},
            }
        )
        assert server_notifications == 1
        assert server.data["server_status"] == "RUNNING"
        assert server.data["process_info"]["cpu_percent"] == 3.4

        # Unchanged rounded values do not notify listeners.
        server.update_process_info(
            {
                "epoch": "one",
                "revision": 4,
                "process_info": {"pid": 99, "cpu_percent": 3.41, "memory_mb": 200.14},
            }
        )
        assert server_notifications == 1

        # Transition back to stopped notifies immediately regardless of throttle.
        server.update_process_info(
            {"epoch": "one", "revision": 5, "process_info": None}
        )
        assert server_notifications == 2
        assert server.data["server_status"] == "STOPPED"
    finally:
        remove_server()
