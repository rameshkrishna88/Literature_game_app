from typing import Dict, Any
from .base_handler import BaseHandler, logger

class ChatHandler(BaseHandler):
    @staticmethod
    async def handle(message: Dict[str, Any], session: Any, player_id: str, manager: Any):
        payload = message.get("payload", {})
        text = payload.get("text", "").strip()
        sender_name = payload.get("senderName", "Unknown")

        if not text:
            return

        chat_message = {
            "type": "CHAT",
            "payload": {
                "senderId": player_id,
                "senderName": sender_name,
                "text": text,
                "timestamp": payload.get("timestamp")
            }
        }

        logger.info(f"[Chat] {sender_name} ({player_id}): {text}")
        await manager.connection_manager.broadcast(session.id, chat_message)
