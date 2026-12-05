"""WebSocket proxy: browser <-> EnatSafe backend <-> Gemini Live."""

from __future__ import annotations

import asyncio
import base64
import json
from typing import Any

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.ai.conversation import DeterministicAmharicConversationService
from app.ai.gemini_live import (
    build_live_connect_config,
    classify_live_error,
    gemini_live_status,
    get_gemini_api_key,
    get_gemini_live_language,
    get_gemini_live_model,
)

router = APIRouter(tags=["ai-live"])

_deterministic = DeterministicAmharicConversationService()

# Free-tier / Live API openings fail when multiple browser sessions race the
# Gemini handshake ("timed out during opening handshake"). Allow one active
# Live session per backend process.
_live_session_lock = asyncio.Lock()
_active_live_sessions = 0
_GEMINI_CONNECT_TIMEOUT_S = 45.0


async def _send_json(websocket: WebSocket, payload: dict[str, Any]) -> None:
    await websocket.send_text(json.dumps(payload, ensure_ascii=False))


async def _acquire_live_session_slot() -> bool:
    global _active_live_sessions
    async with _live_session_lock:
        if _active_live_sessions >= 1:
            return False
        _active_live_sessions += 1
        return True


async def _release_live_session_slot() -> None:
    global _active_live_sessions
    async with _live_session_lock:
        _active_live_sessions = max(0, _active_live_sessions - 1)


def reset_live_session_slots_for_tests() -> None:
    global _active_live_sessions
    _active_live_sessions = 0


@router.websocket("/api/ai/live")
async def gemini_live_socket(websocket: WebSocket) -> None:
    await websocket.accept()
    status = gemini_live_status()
    if not status.available:
        await _send_json(
            websocket,
            {
                "type": "error",
                "code": "unavailable",
                "message": status.reason,
                "model_id": status.model_id,
                "executes_emergency_action": False,
            },
        )
        await websocket.close(code=1008)
        return

    api_key = get_gemini_api_key()
    model_id = get_gemini_live_model()
    assert api_key is not None

    # First client message must acknowledge consent.
    try:
        raw = await asyncio.wait_for(websocket.receive_text(), timeout=30)
        start = json.loads(raw)
    except Exception:
        await _send_json(
            websocket,
            {
                "type": "error",
                "code": "invalid_start",
                "message": "Send a JSON start message with consent:true within 30 seconds.",
                "executes_emergency_action": False,
            },
        )
        await websocket.close(code=1008)
        return

    if start.get("type") != "start" or start.get("consent") is not True:
        await _send_json(
            websocket,
            {
                "type": "error",
                "code": "consent_required",
                "message": (
                    "Voice sessions send audio to Google Gemini. "
                    "Consent is required before starting."
                ),
                "executes_emergency_action": False,
            },
        )
        await websocket.close(code=1008)
        return

    if not await _acquire_live_session_slot():
        await _send_json(
            websocket,
            {
                "type": "error",
                "code": "session_busy",
                "message": (
                    "Another Derash Live session is already active. "
                    "Stop it first, then try again."
                ),
                "model_id": model_id,
                "executes_emergency_action": False,
            },
        )
        await websocket.close(code=1008)
        return

    try:
        from google import genai
        from google.genai import types
    except Exception as exc:
        await _release_live_session_slot()
        await _send_json(
            websocket,
            {
                "type": "error",
                "code": "sdk_missing",
                "message": f"google-genai is unavailable: {exc}",
                "executes_emergency_action": False,
            },
        )
        await websocket.close(code=1011)
        return

    client = genai.Client(api_key=api_key, http_options={"api_version": "v1beta"})
    config = build_live_connect_config(types)
    language_code = get_gemini_live_language()

    await _send_json(
        websocket,
        {
            "type": "status",
            "state": "connecting",
            "model_id": model_id,
            "language_code": language_code,
            "provider": "gemini_live",
            "disclosure": (
                "Audio is streamed to Google Gemini Live for this session and is not "
                "stored by EnatSafe."
            ),
            "executes_emergency_action": False,
        },
    )

    try:
        connect_cm = client.aio.live.connect(model=model_id, config=config)
        try:
            session = await asyncio.wait_for(
                connect_cm.__aenter__(),
                timeout=_GEMINI_CONNECT_TIMEOUT_S,
            )
        except TimeoutError:
            await _send_json(
                websocket,
                {
                    "type": "error",
                    "code": "gemini_handshake_timeout",
                    "message": (
                        "Timed out while opening the Gemini Live session. "
                        "Stop any other Live attempt and retry once."
                    ),
                    "model_id": model_id,
                    "executes_emergency_action": False,
                },
            )
            await websocket.close(code=1011)
            return
        except Exception as exc:
            code = classify_live_error(str(exc))
            await _send_json(
                websocket,
                {
                    "type": "error",
                    "code": code,
                    "message": str(exc),
                    "model_id": model_id,
                    "executes_emergency_action": False,
                },
            )
            await websocket.close(code=1011)
            return

        try:
            await _send_json(
                websocket,
                {
                    "type": "status",
                    "state": "connected",
                    "model_id": model_id,
                    "language_code": language_code,
                    "provider": "gemini_live",
                    "executes_emergency_action": False,
                },
            )
            # Short fixed Amharic greeting only — do not expand into safety lectures.
            await session.send_client_content(
                turns={
                    "role": "user",
                    "parts": [
                        {
                            "text": (
                                "Say exactly this Amharic greeting and nothing else: "
                                "ሰላም! እኔ ደራሽ ነኝ። በምን ልረዳህ እችላለሁ?"
                            )
                        }
                    ],
                },
                turn_complete=True,
            )

            async def pump_client_to_gemini() -> None:
                while True:
                    message = await websocket.receive()
                    if message.get("type") == "websocket.disconnect":
                        break
                    text = message.get("text")
                    if text is None:
                        continue
                    payload = json.loads(text)
                    msg_type = payload.get("type")
                    if msg_type == "stop":
                        return
                    if msg_type == "audio":
                        data_b64 = payload.get("data")
                        if not isinstance(data_b64, str) or not data_b64:
                            continue
                        pcm = base64.b64decode(data_b64)
                        mime_type = payload.get("mime_type")
                        if not isinstance(mime_type, str) or "audio/pcm" not in mime_type:
                            mime_type = "audio/pcm;rate=16000"
                        await session.send_realtime_input(
                            audio=types.Blob(
                                data=pcm,
                                mime_type=mime_type,
                            )
                        )
                    elif msg_type == "text":
                        user_text = str(payload.get("text") or "").strip()
                        if not user_text:
                            continue
                        await session.send_client_content(
                            turns={
                                "role": "user",
                                "parts": [{"text": user_text}],
                            },
                            turn_complete=True,
                        )
                        # Local deterministic hint only — never executes emergency.
                        hint = _deterministic.chat(user_text, [])
                        await _send_json(
                            websocket,
                            {
                                "type": "hint",
                                "intent": hint.intent,
                                "requires_confirmation": hint.requires_confirmation,
                                "executes_emergency_action": False,
                                "note": (
                                    "UI navigation hint only. Gemini did not change "
                                    "emergency state."
                                ),
                            },
                        )

            async def pump_gemini_to_client() -> None:
                async for response in session.receive():
                    server_content = getattr(response, "server_content", None)
                    if server_content is None:
                        continue
                    input_transcription = getattr(
                        server_content, "input_transcription", None
                    )
                    if input_transcription and getattr(input_transcription, "text", None):
                        user_text = input_transcription.text
                        await _send_json(
                            websocket,
                            {
                                "type": "transcript",
                                "role": "user",
                                "text": user_text,
                                "executes_emergency_action": False,
                            },
                        )
                        hint = _deterministic.chat(user_text, [])
                        await _send_json(
                            websocket,
                            {
                                "type": "hint",
                                "intent": hint.intent,
                                "requires_confirmation": hint.requires_confirmation,
                                "executes_emergency_action": False,
                                "note": (
                                    "UI navigation hint only. Gemini did not change "
                                    "emergency state."
                                ),
                            },
                        )
                    output_transcription = getattr(
                        server_content, "output_transcription", None
                    )
                    if output_transcription and getattr(output_transcription, "text", None):
                        await _send_json(
                            websocket,
                            {
                                "type": "transcript",
                                "role": "model",
                                "text": output_transcription.text,
                                "executes_emergency_action": False,
                            },
                        )
                    model_turn = getattr(server_content, "model_turn", None)
                    if model_turn and getattr(model_turn, "parts", None):
                        for part in model_turn.parts:
                            inline = getattr(part, "inline_data", None)
                            if inline and getattr(inline, "data", None):
                                await _send_json(
                                    websocket,
                                    {
                                        "type": "audio",
                                        "mime_type": getattr(
                                            inline,
                                            "mime_type",
                                            "audio/pcm;rate=24000",
                                        ),
                                        "data": base64.b64encode(inline.data).decode(
                                            "ascii"
                                        ),
                                        "executes_emergency_action": False,
                                    },
                                )
                    if getattr(server_content, "interrupted", False):
                        await _send_json(
                            websocket,
                            {
                                "type": "status",
                                "state": "interrupted",
                                "executes_emergency_action": False,
                            },
                        )
                    if getattr(server_content, "turn_complete", False):
                        await _send_json(
                            websocket,
                            {
                                "type": "status",
                                "state": "turn_complete",
                                "executes_emergency_action": False,
                            },
                        )

            await asyncio.gather(pump_client_to_gemini(), pump_gemini_to_client())
        finally:
            await connect_cm.__aexit__(None, None, None)
    except WebSocketDisconnect:
        return
    except Exception as exc:
        code = classify_live_error(str(exc))
        try:
            await _send_json(
                websocket,
                {
                    "type": "error",
                    "code": code,
                    "message": str(exc),
                    "model_id": model_id,
                    "executes_emergency_action": False,
                },
            )
        except Exception:
            pass
        try:
            await websocket.close(code=1011)
        except Exception:
            pass
    finally:
        await _release_live_session_slot()
