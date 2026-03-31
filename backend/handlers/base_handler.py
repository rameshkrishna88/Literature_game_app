from typing import Dict, Any, TYPE_CHECKING
import logging

if TYPE_CHECKING:
    from ..game_state import GameSession
    from ..main import ConnectionManager

logger = logging.getLogger(__name__)

class BaseHandler:
    @staticmethod
    async def handle(
        message: Dict[str, Any], 
        session: 'GameSession', 
        player_id: str, 
        manager: 'ConnectionManager'
    ):
        raise NotImplementedError
