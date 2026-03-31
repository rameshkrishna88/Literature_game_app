import random
from typing import List
from models import Card, Suit, Rank

class GameEngine:
    @staticmethod
    def create_deck() -> List[Card]:
        deck = []
        for suit in Suit:
            for rank in Rank:
                deck.append(Card(rank=rank, suit=suit))
        return deck

    @staticmethod
    def shuffle(deck: List[Card]) -> List[Card]:
        shuffled = deck.copy()
        random.shuffle(shuffled)
        return shuffled

    @staticmethod
    def get_half_suit_id(card: Card) -> str:
        level = "LOW" if card.rank.is_low() else "HIGH"
        return f"{card.suit.value}_{level}"

    @staticmethod
    def is_valid_inquiry(asker_hand: List[Card], target_hand: List[Card], asked_card: Card) -> bool:
        # 1. Asker must have at least one card of the asked half-suit
        asked_half_suit = GameEngine.get_half_suit_id(asked_card)
        if not any(GameEngine.get_half_suit_id(c) == asked_half_suit for c in asker_hand):
            return False # Rule violation: Asking for a set you don't have
        
        # 2. Asker cannot ask for a card they already have
        if any(c.rank == asked_card.rank and c.suit == asked_card.suit for c in asker_hand):
             return False
             
        return True

    @staticmethod
    def get_half_suit_cards(half_suit_id: str) -> List[Card]:
        suit_str, level = half_suit_id.split('_')
        suit = Suit(suit_str)
        cards = []
        for rank in Rank:
            if (level == "LOW" and rank.is_low()) or (level == "HIGH" and not rank.is_low()):
                cards.append(Card(rank=rank, suit=suit))
        return cards

    @staticmethod
    def validate_claim(claimer: str, half_suit_id: str, declared_locations: dict, 
                       player_hands: dict, player_teams: dict) -> bool:
        """
        declared_locations: { "Rank_Suit": "player_id" }
        Rules:
        1. Claimer must have at least one card of the half-suit? (Variant dependent, let's enforce NO for now to be safe, or YES. Standard is usually YES, but let's stick to just correctness of locations)
        Actually, standard rule: You must have at least 1, but technically if you know where they all are, it's fine.
        CRITICAL: The locations must be EXACT.
        2. All 6 cards of the half-suit must be accounted for.
        """
        target_cards = GameEngine.get_half_suit_cards(half_suit_id)
        
        # Check if all cards in the half-suit are covered
        for card in target_cards:
            card_str = str(card)
            if card_str not in declared_locations:
                return False # Missing a card in declaration
            
            declared_holder = declared_locations[card_str]
            
            # Verify actual holder
            actual_holder = None
            for pid, hand in player_hands.items():
                for c in hand:
                    if str(c) == card_str:
                        actual_holder = pid
                        break
                if actual_holder: break
            
            # If card is not in anyone's hand (already played?), then claim is invalid or handled elsewhere.
            # Assuming cards are in play.
            if actual_holder != declared_holder:
                return False

        # Also verify that the declared_holder is a TEAMMATE or SELF
        claimer_team = player_teams.get(claimer)
        for holder in declared_locations.values():
            if player_teams.get(holder) != claimer_team:
                return False # Cannot declare cards for opponent (usually you take them from opponent first)
                # Wait, standard rule: You claim by stating which TEAMMATE has which card.
                # You cannot claim if an opponent holds a card. You must ask for it first.
        
        return True
