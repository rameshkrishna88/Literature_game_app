package com.literature.game.service;

import com.literature.game.model.Card;
import com.literature.game.model.Rank;
import com.literature.game.model.Suit;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
public class GameEngine {

    public List<Card> createDeck() {
        List<Card> deck = new ArrayList<>();
        for (Suit suit : Suit.values()) {
            for (Rank rank : Rank.values()) {
                deck.add(new Card(rank, suit));
            }
        }
        return deck;
    }

    public List<Card> shuffle(List<Card> deck) {
        List<Card> shuffled = new ArrayList<>(deck);
        Collections.shuffle(shuffled);
        return shuffled;
    }

    // Returns a unique identifier for the half-suit, e.g., "HEARTS_LOW" or "SPADES_HIGH"
    public String getHalfSuit(Card card) {
        String level = card.rank().isLow() ? "LOW" : "HIGH";
        return card.suit() + "_" + level;
    }

    public List<Card> getCardsInHalfSuit(String halfSuitId) {
        String[] parts = halfSuitId.split("_");
        Suit suit = Suit.valueOf(parts[0]);
        boolean isLow = parts[1].equals("LOW");

        List<Card> cards = new ArrayList<>();
        for (Rank rank : Rank.values()) {
            if (rank.isLow() == isLow) {
                cards.add(new Card(rank, suit));
            }
        }
        return cards;
    }
    
    public boolean isValidInquiry(Card askedCard, List<Card> inquirerHand) {
        // Player must have at least one card of the same half-suit
        String targetHalfSuit = getHalfSuit(askedCard);
        for (Card card : inquirerHand) {
            if (getHalfSuit(card).equals(targetHalfSuit)) {
                return true;
            }
        }
        return false;
    }
}
