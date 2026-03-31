from typing import Dict, Any
from .base_handler import BaseHandler, logger
from ..models import InquiryRequest
from ..game_engine import GameEngine

class InquiryHandler(BaseHandler):
    @staticmethod
    async def handle(message: Dict[str, Any], session: Any, player_id: str, manager: Any): 
        # manager is SessionManager
        if not session.started: return

        try:
            req = InquiryRequest(**message["payload"])
            logger.info(f"Processing INQUIRY from {req.asker} to {req.target} for {req.card}")
            
            if session.get_current_player() == req.asker:
                asker_hand = session.player_hands[req.asker]
                target_hand = session.player_hands[req.target]
                
                valid_rule = GameEngine.is_valid_inquiry(asker_hand, target_hand, req.card)
                has_card = session.has_card(req.target, req.card)
                
                action_result = {
                    "type": "ACTION_LOG",
                    "payload": {
                        "asker": req.asker,
                        "askerName": session.player_names[req.asker],
                        "target": req.target,
                        "targetName": session.player_names[req.target],
                        "card": str(req.card),
                        "success": False,
                        "message": ""
                    }
                }

                if valid_rule and has_card:
                    session.transfer_card(req.target, req.asker, req.card)
                    action_result["payload"]["success"] = True
                    action_result["payload"]["message"] = f"took {req.card} from {session.player_names[req.target]}"
                else:
                    session.advance_turn_to(req.target)
                    action_result["payload"]["success"] = False
                    action_result["payload"]["message"] = f"asked {session.player_names[req.target]} for {req.card} and missed"
                
                await manager.connection_manager.broadcast(session.id, action_result)
                await manager.broadcast_state(session.id)
                
        except Exception as e:
            logger.error(f"Error handling INQUIRY: {e}")
            import traceback
            traceback.print_exc()
