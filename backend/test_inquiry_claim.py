from fastapi.testclient import TestClient
from main import app
import pytest

client = TestClient(app)

def test_full_game_flow():
    # 1. Join 6 players
    players = []
    for i in range(6):
        pid = f"P{i}"
        team = "A" if i < 3 else "B"
        players.append({"id": pid, "team": team, "name": f"Player {i}"})
    
    # We need to simulate websockets. TestClient.websocket_connect
    # Note: TestClient context manager is recommended.
    
    with client.websocket_connect("/ws/test_session/P0") as ws0, \
         client.websocket_connect("/ws/test_session/P1") as ws1, \
         client.websocket_connect("/ws/test_session/P2") as ws2, \
         client.websocket_connect("/ws/test_session/P3") as ws3, \
         client.websocket_connect("/ws/test_session/P4") as ws4, \
         client.websocket_connect("/ws/test_session/P5") as ws5:
         
        sockets = [ws0, ws1, ws2, ws3, ws4, ws5]
        
        # JOIN
        for i, ws in enumerate(sockets):
            ws.send_json({
                "type": "JOIN",
                "payload": {"name": players[i]["name"], "team": players[i]["team"]}
            })
            # Consume broadcast
            # Each join triggers broadcast to all connected.
            # We can just ignore messages until we are ready.
            
        # START GAME
        ws0.send_json({"type": "START_GAME", "payload": {}})
        
        # Consume messages until we get HAND_UPDATE
        # Verify everyone has 8 cards (48 / 6)
        
        hands = {}
        
        # We need to read from each socket until we get HAND_UPDATE
        # This is tricky in a single threaded test with blocking reads.
        # But TestClient might buffer.
        
        # Let's just check P0's hand for now.
        start_confirmed = False
        while True:
            data = ws0.receive_json()
            if data.get("type") == "GAME_STATE" and data["payload"].get("started"):
                start_confirmed = True
            
            if data.get("type") == "HAND_UPDATE":
                h = data["payload"]["hand"]
                if len(h) > 0:
                    hands["P0"] = h
                    break
        
        assert len(hands["P0"]) == 8
        print("P0 Hand:", hands["P0"])
        
        # INQUIRY TEST
        # P0 asks P3 (Opponent) for a card.
        # Need to find a valid card to ask for.
        # Flow: P0 needs to ask for a card in a half-suit they HAVE, but card they DON'T have.
        
        my_card = hands["P0"][0]
        # Determine half suit
        suit = my_card["suit"]
        rank = my_card["rank"]
        # In a real test we'd calculate a valid card to ask.
        # For simplicity, let's just send an INQUIRY and see if it is processed (even if invalid logic returns turn change).
        
        # We can test strict validity if we knew the deck. 
        # Since deck is shuffled, it's hard to deterministically test "Success" without mocking deck.
        # But we can test "Invalid Inquiry" easily (ask for a card I don't have half-suit of).
        
        # P0 asks for "2 of HEARTS" (assuming they don't have it, or check).
        # And let's assume P0 has NO Hearts.
        # This is hard with random shuffle.
        
        # CLAIM TEST
        # Try to submit a dummy claim.
        ws0.send_json({
            "type": "CLAIM",
            "payload": {
                "claimer": "P0",
                "half_suit": "SPADES_LOW",
                "card_locations": {} # Empty handling
            }
        })
        
        # Check for claim result
        while True:
            data = ws0.receive_json()
            if data.get("type") == "CLAIM_RESULT":
                assert data["payload"]["success"] == False # Empty locations should fail
                break

if __name__ == "__main__":
    test_full_game_flow()
