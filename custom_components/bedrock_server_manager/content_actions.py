"Typed SDK content actions for HA services."

import logging
from typing import Optional

from bsm_api_client import BedrockServerManagerApi
from bsm_api_client.models import (
    AddonInstallPayload,
    FileNamePayload,
    PruneDownloadsPayload,
    SnapshotCreatePayload,
)
from homeassistant.exceptions import HomeAssistantError

from .action_common import _base_api_call_handler

_LOGGER = logging.getLogger(__name__)


async def _async_handle_prune_downloads(
    api: BedrockServerManagerApi, directory: str, keep: Optional[int], manager_id: str
):
    payload = PruneDownloadsPayload(directory=directory, keep=keep)
    return await _base_api_call_handler(
        api.application.async_prune_downloads(payload), "Prune downloads", manager_id
    )


async def _async_handle_trigger_backup(
    api: BedrockServerManagerApi,
    server: str,
    mode: str | None,
    components: list[str] | None,
    stop_start_server: bool | None = None,
):
    payload_kwargs: dict[str, object] = {"mode": mode, "components": components}
    if stop_start_server is not None:
        payload_kwargs["stop_start_server"] = stop_start_server
    payload = SnapshotCreatePayload(**payload_kwargs)
    return await _base_api_call_handler(
        api.content.async_trigger_server_backup(server, payload),
        "Trigger backup",
        server,
    )


async def _async_handle_restore_backup(
    api: BedrockServerManagerApi, server: str, restore_type: str, backup_file: str
):
    raise HomeAssistantError(
        "restore_backup is no longer supported by this BSM backend. "
        "Use plan_snapshot_restore and restore_server_snapshot instead."
    )


async def _async_handle_install_world(
    api: BedrockServerManagerApi, server: str, filename: str
):
    payload = FileNamePayload(filename=filename)
    return await _base_api_call_handler(
        api.content.async_install_server_world(server, payload), "Install world", server
    )


async def _async_handle_install_addon(
    api: BedrockServerManagerApi,
    server: str,
    filename: str,
    stop_start_server: bool | None = None,
    restart_only_on_success: bool | None = None,
):
    payload_kwargs: dict[str, object] = {"files": [filename]}
    if stop_start_server is not None:
        payload_kwargs["stop_start_server"] = stop_start_server
    if restart_only_on_success is not None:
        payload_kwargs["restart_only_on_success"] = restart_only_on_success
    payload = AddonInstallPayload.model_validate(payload_kwargs)
    return await _base_api_call_handler(
        api.content.async_install_server_addon(server, payload), "Install addon", server
    )
