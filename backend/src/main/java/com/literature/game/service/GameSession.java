package com.literature.game.service;

import com.literature.game.model.Card;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Getter
public class GameSession {
    private final String id;
    private final ConcurrentMap<String, List<Card>> playerHands = new ConcurrentHashMap<>();
    private final ConcurrentMap<String, Integer> teamScores = new ConcurrentHashMap<>(); // "A" -> 0, "B" -> 0
    private final List<String> players = new ArrayList<>(); // Order of play
    @Setter private int currentTurnIndex = 0;
    
    // Team assignments: indices 0,2,4 -> Team A; 1,3,5 -> Team B (for 6 players)
    // Map player username to Team ID ("A" or "B")
    private final ConcurrentMap<String, String> playerTeams = new ConcurrentHashMap<>();

    public GameSession(String id) {
        this.id = id;
        teamScores.put("A", 0);
        teamScores.put("B", 0);
    }

    public void addPlayer(String username) {
        players.add(username);
        // Simple alternating team assignment
        String team = (players.size() % 2 != 0) ? "A" : "B";
        playerTeams.put(username, team);
    }

    public void dealCards(List<Card> deck) {
        int handSize = deck.size() / players.size();
        for (int i = 0; i < players.size(); i++) {
            List<Card> hand = new ArrayList<>(deck.subList(i * handSize, (i + 1) * handSize));
            playerHands.put(players.get(i), hand);
        }
    }
    
    public boolean hasCard(String player, Card card) {
        return playerHands.getOrDefault(player, Collections.emptyList()).contains(card);
    }
    
    public void transferCard(String fromPlayer, String toPlayer, Card card) {
        List<Card> fromHand = playerHands.get(fromPlayer);
        List<Card> toHand = playerHands.get(toPlayer);
        
        if (fromHand != null && fromHand.remove(card)) {
            toHand.add(card);
        }
    }
    
    public String getCurrentPlayer() {
        if (players.isEmpty()) return null;
        return players.get(currentTurnIndex);
    }
    
    public void advanceTurn(String nextPlayer) {
        int idx = players.indexOf(nextPlayer);
        if (idx != -1) {
            currentTurnIndex = idx;
        }
    }
    
    public void removeCards(String player, List<Card> cards) {
        List<Card> hand = playerHands.get(player);
        if (hand != null) {
            hand.removeAll(cards);
        }
    }
    
    public void incrementScore(String team) {
        teamScores.merge(team, 1, Integer::sum);
    }
}
