from typing import Dict, Any
from .base_handler import BaseHandler, logger
from ..models import ClaimRequest
from ..game_engine import GameEngine

class ClaimHandler(BaseHandler):
    @staticmethod
    async def handle(message: Dict[str, Any], session: Any, player_id: str, manager: Any):
        if not session.started: return
        
        req = ClaimRequest(**message["payload"])
        
        # Validate the claim
        valid = GameEngine.validate_claim(
            claimer=req.claimer,
            half_suit_id=req.half_suit,
            declared_locations=req.card_locations,
            player_hands=session.player_hands,
            player_teams=session.player_teams
        )
        
        team = session.player_teams[req.claimer]
        scoring_team = session.process_claim(
            success=valid,
            claimer_team=team,
            half_suit_id=req.half_suit,
            game_engine_class=GameEngine
        )
        
        if valid:
             session.advance_turn_to(req.claimer)
        else:
             session.advance_turn_rotate()
        
        await manager.connection_manager.broadcast(session.id, {
            "type": "CLAIM_RESULT",
            "payload": {
                "claimer": req.claimer,
                "success": valid,
                "scoringTeam": scoring_team,
                "halfSuit": req.half_suit
            }
        })
        
        winner = session.check_win_condition()
        if winner:
            await manager.connection_manager.broadcast(session.id, {
                "type": "GAME_FINISHED",
                "payload": {
                    "winningTeam": winner,
                    "finalScores": session.team_scores
                }
            })
            
        await manager.broadcast_state(session.id)
