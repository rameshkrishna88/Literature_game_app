import asyncio
import websockets
import json
import random
import sys
import logging
from typing import List, Dict, Optional

# Constants
BASE_URI = "ws://localhost:8000/ws"
LOW_RANKS = ["2", "3", "4", "5", "6", "7"]
HIGH_RANKS = ["9", "10", "J", "Q", "K", "A"]

# Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

class BotClient:
    def __init__(self, session_id: str, index: int):
        self.session_id = session_id
        self.index = index
        self.name = f"Bot{index}"
        self.player_id = f"bot{index}@simulation.com"
        self.team = "A" if index % 2 == 0 else "B" # A: 2, 4. B: 1, 3, 5
        self.uri = f"{BASE_URI}/{session_id}/{self.player_id}"
        self.websocket = None
        self.hand: List[str] = []
        self.game_state: Dict = {}
        self.logger = logging.getLogger(self.name)
        self.opponents: List[str] = []

    async def connect(self):
        self.logger.info(f"Connecting to {self.uri} (Team {self.team})")
        try:
            async with websockets.connect(self.uri) as websocket:
                self.websocket = websocket
                await self.join_game()
                await self.listen()
        except Exception as e:
            self.logger.error(f"Connection failed: {e}")

    async def join_game(self):
        msg = {
            "type": "JOIN",
            "payload": {
                "name": self.name,
                "team": self.team
            }
        }
        await self.send(msg)

    async def send(self, message: dict):
        if self.websocket:
            await self.websocket.send(json.dumps(message))

    async def listen(self):
        async for message in self.websocket:
            try:
                data = json.loads(message)
                await self.handle_message(data)
            except Exception as e:
                self.logger.error(f"Error handling message: {e}")

    async def handle_message(self, data: dict):
        msg_type = data.get("type")
        payload = data.get("payload", {})

        if msg_type == "GAME_STATE":
            self.game_state = payload
            self.opponents = [pid for pid in payload.get("playerNames", {}).keys() 
                              if payload.get("playerTeams", {}).get(pid) != self.team]
            
            # Check for turn
            current_player = payload.get("currentPlayer")
            started = payload.get("started")

            if started and current_player == self.player_id:
                self.logger.info("It's my turn!")
                await asyncio.sleep(random.uniform(2, 4)) # Think time
                await self.play_turn()

        elif msg_type == "HAND_UPDATE":
            raw_hand = payload.get("hand", [])
            self.hand = [f"{c['rank']} of {c['suit']}" for c in raw_hand]
            self.logger.info(f"Hand updated: {len(self.hand)} cards")

    async def play_turn(self):
        if not self.hand:
            self.logger.warning("Turn skipped (No cards)")
            return

        # Simple Logic: Pick a random card from hand, ask for a missing card in that half-suit
        my_card = random.choice(self.hand)
        rank, suit = my_card.split(" of ")
        
        is_low = rank in LOW_RANKS
        target_ranks = LOW_RANKS if is_low else HIGH_RANKS
        
        # Find missing ranks in this half-suit
        my_ranks_in_suit = [c.split(" of ")[0] for c in self.hand if c.endswith(suit) and (c.split(" of ")[0] in target_ranks)]
        missing_ranks = [r for r in target_ranks if r not in my_ranks_in_suit]
        
        if not missing_ranks:
            self.logger.info("I have all cards in this half-suit! (Claim logic pending)")
            # Fallback: Just ask for something random from missing to keep game moving or avoid stuck
            # But wait, if I have all, I should claim. Bot doesn't know how to claim yet.
            return

        target_rank = random.choice(missing_ranks)
        
        if not self.opponents:
            self.logger.warning("No opponents found!")
            return

        target_id = random.choice(self.opponents)
        
        self.logger.info(f"Asking {target_id} for {target_rank} of {suit}")
        await self.send({
            "type": "INQUIRY",
            "payload": {
                "asker": self.player_id,
                "target": target_id,
                "card": {"rank": target_rank, "suit": suit}
            }
        })

async def main():
    if len(sys.argv) < 2:
        session_id = "GAME-E2E"
    else:
        session_id = sys.argv[1]

    bots = [BotClient(session_id, i) for i in range(1, 6)]
    
    await asyncio.gather(*(bot.connect() for bot in bots))

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
