"""Live envelope routing, task outcomes, connection lifecycle and subscriptions."""

import asyncio
from unittest.mock import AsyncMock, Mock

import pytest
from homeassistant.core import callback

from custom_components.bedrock_server_manager.websocket import (
    MANAGER_EVENTS,
    SERVER_EVENTS,
    BsmWebSocketManager,
)


def manager(hass, api):
    return BsmWebSocketManager(
        hass, api, Mock(), Mock(), ["selected"], "http://bsm", Mock(), Mock()
    )


@pytest.mark.asyncio
async def test_selected_process_and_application_metrics(hass, api):
    ws = manager(hass, api)
    payload = {"status": "success", "epoch": "a", "revision": 1, "process_info": None}
    ws._handle_message(
        {
            "type": "resource_update",
            "topic": "resource-monitor:selected",
            "data": payload,
        }
    )
    ws.update_server_process_info_callback.assert_called_once()
    ws._handle_message(
        {"type": "resource_update", "topic": "resource-monitor:other", "data": payload}
    )
    assert ws.update_server_process_info_callback.call_count == 1
    sample = {
        "timestamp": 1,
        "asyncio_task_count": 4,
        "background_task_count": 1,
        "loop_lag_ms": 2,
        "epoch": "a",
        "revision": 1,
    }
    ws._handle_message(
        {"type": "resource_update", "topic": "application-metrics", "data": sample}
    )
    assert (
        ws.update_application_metrics_callback.call_args.args[0]["asyncio_task_count"]
        == 4
    )
    ws.coordinator_refresh_callback.assert_not_called()


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "event",
    sorted(SERVER_EVENTS | MANAGER_EVENTS),
)
async def test_mutation_stamp_comes_from_envelope(hass, api, event):
    ws = manager(hass, api)
    ws._handle_message(
        {
            "type": "event",
            "topic": f"event:{event}",
            "epoch": "a",
            "revision": 12,
            "data": {"server_name": "selected", "result": {"status": "success"}},
        }
    )
    topic, payload = ws.coordinator_refresh_callback.call_args.args
    assert topic == f"event:{event}"
    assert payload["epoch"] == "a" and payload["revision"] == 12
    ws.update_server_process_info_callback.assert_not_called()


@pytest.mark.asyncio
async def test_before_failed_and_ack_messages_do_not_refresh(hass, api):
    ws = manager(hass, api)
    for message in (
        {"type": "event", "topic": "event:before_server_start", "data": {}},
        {
            "type": "event",
            "topic": "event:after_server_start",
            "data": {"result": {"status": "error"}},
        },
        {"type": "ack", "topic": "event:after_server_start", "data": {}},
    ):
        ws._handle_message(message)
    ws.coordinator_refresh_callback.assert_not_called()


@pytest.mark.asyncio
async def test_tasks_expose_results_and_only_terminal_updates_refresh(hass, api):
    ws = manager(hass, api)
    events = []

    @callback
    def capture_task(event):
        events.append(event.data)

    hass.bus.async_listen("bedrock_server_manager_task_update", capture_task)
    for revision, status in (
        (1, "queued"),
        (2, "running"),
        (3, "completed"),
        (3, "completed"),
        (2, "running"),
    ):
        ws._handle_message(
            {
                "type": "task_update",
                "topic": "task:abc",
                "data": {
                    "id": "abc",
                    "status": status,
                    "message": "Done",
                    "epoch": "a",
                    "revision": revision,
                    "result": {"server_name": "selected", "outcome": "installed"},
                },
            }
        )
    await hass.async_block_till_done()
    assert [event["status"] for event in events] == ["queued", "running", "completed"]
    assert events[-1]["result"]["outcome"] == "installed"
    assert events[-1]["status"] == "completed"
    ws.coordinator_refresh_callback.assert_called_once()


@pytest.mark.asyncio
async def test_worker_subscribes_selected_topics_and_stops_cleanly(hass, api):
    ws = manager(hass, api)
    subscribed = asyncio.Event()
    client = Mock()
    client.subscribe = AsyncMock()
    client.__aenter__ = AsyncMock(return_value=client)
    client.__aexit__ = AsyncMock(return_value=None)

    async def listen():
        subscribed.set()
        await asyncio.Event().wait()
        yield {}

    client.listen = listen
    api.websocket_connect.return_value = client
    await ws.async_start()
    await ws.async_start()
    await asyncio.wait_for(subscribed.wait(), 1)
    topics = [call.args[0] for call in client.subscribe.call_args_list]
    assert "resource-monitor:selected" in topics
    assert "application-metrics" in topics
    assert "*" in topics
    api.websocket_connect.assert_awaited_once()
    await ws.async_stop()
    client.__aexit__.assert_awaited_once()
    assert not ws._is_connected
    assert ws._worker is None


@pytest.mark.asyncio
async def test_deleted_server_is_unsubscribed_and_removed_from_reconnect(hass, api):
    ws = manager(hass, api)
    ws.ws_client = Mock(unsubscribe=AsyncMock())
    ws._is_connected = True
    await ws.async_remove_server("selected")
    ws.ws_client.unsubscribe.assert_awaited_once_with("resource-monitor:selected")
    assert not ws.server_names


@pytest.mark.asyncio
async def test_custom_and_before_events_are_available_to_automations(hass, api):
    ws = manager(hass, api)
    events = []

    @callback
    def capture(event):
        events.append(event.data)

    hass.bus.async_listen("bedrock_server_manager_event", capture)
    for kind, topic in (
        ("event", "event:before_properties_change"),
        ("ws_event", "ws_event:plugin_notice"),
        ("broadcast", "plugin:custom"),
    ):
        ws._handle_message(
            {"type": kind, "topic": topic, "data": {"message": "Notice"}}
        )
    await hass.async_block_till_done()
    assert len(events) == 3
    assert all(event["manager_url"] == "http://bsm" for event in events)
    ws.coordinator_refresh_callback.assert_not_called()


@pytest.mark.asyncio
async def test_future_mutation_events_refresh_with_envelope_revision(hass, api):
    ws = manager(hass, api)
    ws._handle_message(
        {
            "type": "event",
            "topic": "event:after_plugin_resource_change",
            "epoch": "a",
            "revision": 9,
            "data": {"server_name": "selected", "result": {"status": "success"}},
        }
    )
    topic, payload = ws.coordinator_refresh_callback.call_args.args
    assert topic == "event:after_plugin_resource_change"
    assert payload["revision"] == 9


@pytest.mark.asyncio
async def test_invalid_snapshot_does_not_prevent_following_events(hass, api):
    ws = manager(hass, api)
    ws._handle_message(
        {"type": "task_update", "topic": "task:bad", "data": {"status": []}}
    )
    ws._handle_message(
        {
            "type": "resource_update",
            "topic": "application-metrics",
            "data": {"cpu": "invalid"},
        }
    )
    ws._handle_message(
        {
            "type": "event",
            "topic": "event:after_properties_change",
            "data": {"server_name": "selected"},
        }
    )
    ws.coordinator_refresh_callback.assert_called_once()


@pytest.mark.asyncio
async def test_partial_mutations_refresh_applied_work(hass, api):
    ws = manager(hass, api)
    ws._handle_message(
        {
            "type": "event",
            "topic": "event:after_permission_change",
            "epoch": "a",
            "revision": 12,
            "data": {
                "server_name": "selected",
                "result": {"status": "partial", "updated": 1},
            },
        }
    )
    ws.coordinator_refresh_callback.assert_called_once()


@pytest.mark.asyncio
async def test_event_correlation_metadata_reaches_ha_automations(hass, api):
    ws = manager(hass, api)
    received = []

    @callback
    def capture(event):
        received.append(event.data)

    remove = hass.bus.async_listen("bedrock_server_manager_event", capture)
    try:
        ws._handle_message(
            {
                "type": "event",
                "topic": "event:after_server_start",
                "event_id": "event-1",
                "correlation_id": "operation-1",
                "epoch": "a",
                "revision": 1,
                "data": {"server_name": "selected", "result": {"status": "success"}},
            }
        )
        await hass.async_block_till_done()
    finally:
        remove()
    assert received[0]["event_id"] == "event-1"
    assert received[0]["correlation_id"] == "operation-1"
    ws.coordinator_refresh_callback.assert_called_once()


@pytest.mark.asyncio
async def test_worker_skips_unused_telemetry_topics_when_providers_empty(hass, api):
    ws = BsmWebSocketManager(
        hass,
        api,
        Mock(),
        Mock(),
        ["selected"],
        "http://bsm",
        Mock(),
        Mock(),
        monitored_servers_provider=lambda: set(),
        monitor_application_metrics_provider=lambda: False,
    )
    subscribed = asyncio.Event()
    client = Mock()
    client.subscribe = AsyncMock()
    client.__aenter__ = AsyncMock(return_value=client)
    client.__aexit__ = AsyncMock(return_value=None)

    async def listen():
        subscribed.set()
        await asyncio.Event().wait()
        yield {}

    client.listen = listen
    api.websocket_connect.return_value = client
    await ws.async_start()
    await asyncio.wait_for(subscribed.wait(), 1)
    topics = [call.args[0] for call in client.subscribe.call_args_list]
    assert topics == ["*"]
    await ws.async_stop()
