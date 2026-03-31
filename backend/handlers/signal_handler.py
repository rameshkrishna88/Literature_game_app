from typing import Dict, Any
from .base_handler import BaseHandler

class SignalHandler(BaseHandler):
    @staticmethod
    async def handle(message: Dict[str, Any], session: Any, player_id: str, manager: Any): 
        payload = message.get("payload", {})
        target_id = payload.get("target")
        signal_data = payload.get("signal")
        
        if target_id:
             await manager.connection_manager.send_personal_message({
                 "type": "SIGNAL",
                 "payload": {
                     "sender": player_id,
                     "signal": signal_data
                 }
             }, target_id)
