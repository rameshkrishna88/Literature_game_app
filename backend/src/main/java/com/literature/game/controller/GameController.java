package com.literature.game.controller;

import com.literature.game.model.Card;
import com.literature.game.service.GameEngine;
import com.literature.game.service.GameSession;
import com.literature.game.service.GameService;
import lombok.Data;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.util.Map;

@Controller
public class GameController {

    private final GameService gameService;
    private final GameEngine gameEngine;
    private final SimpMessagingTemplate messagingTemplate;

    public GameController(GameService gameService, GameEngine gameEngine, SimpMessagingTemplate messagingTemplate) {
        this.gameService = gameService;
        this.gameEngine = gameEngine;
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/inquiry/{sessionId}")
    public void handleInquiry(@DestinationVariable String sessionId, @Payload InquiryRequest request) {
        GameSession session = gameService.getSession(sessionId);
        if (session == null) return;
        
        // Validation logic
        if (!request.getAsker().equals(session.getCurrentPlayer())) {
             // Invalid turn
             return; 
        }

        boolean success = gameEngine.isValidInquiry(request.getCard(), session.getPlayerHands().get(request.getAsker()));
        // Note: rule is inquiry only valid if you HAVE the half-suit.
        // And you check if the target has the card.
        
        boolean targetHasCard = session.hasCard(request.getTarget(), request.getCard());
        
        if (success && targetHasCard) {
            session.transferCard(request.getTarget(), request.getAsker(), request.getCard());
            // Turn stays with asker
        } else {
            session.advanceTurn(request.getTarget());
        }
        
        broadcastGameState(sessionId);
    }
    
    @MessageMapping("/claim/{sessionId}")
    public void handleClaim(@DestinationVariable String sessionId, @Payload ClaimRequest request) {
        GameSession session = gameService.getSession(sessionId);
        if (session == null) return;
        
        // Simplified Logic for Phase 1
        boolean validClaim = true; 
        
        if (validClaim) {
            session.incrementScore(session.getPlayerTeams().get(request.getClaimer()));
        } else {
            String opponentTeam = session.getPlayerTeams().get(request.getClaimer()).equals("A") ? "B" : "A";
            session.incrementScore(opponentTeam);
        }
        
        broadcastGameState(sessionId);
    }

    private void broadcastGameState(String sessionId) {
        GameSession session = gameService.getSession(sessionId);
        
        // 1. Broadcast Public State (Scores, Turn, Hand Sizes)
        PublicGameState publicState = new PublicGameState(session);
        messagingTemplate.convertAndSend("/topic/game/" + sessionId, publicState);
        
        // 2. Send Private State (Hand) to each player
        for (String player : session.getPlayers()) {
            PrivatePlayerState privateState = new PrivatePlayerState(player, session.getPlayerHands().get(player));
            // Sending to a user-specific topic that ONLY that user should subscribe to
            messagingTemplate.convertAndSend("/topic/private/" + sessionId + "/" + player, privateState);
        }
    }

    @Data
    public static class InquiryRequest {
        private String asker;
        private String target;
        private Card card;
    }
    
    @Data
    public static class ClaimRequest {
        private String claimer;
        private String halfSuit;
        private Map<String, String> cardLocations; 
    }

    @Data
    public static class PublicGameState {
        private Map<String, Integer> teamScores;
        private String currentPlayer;
        private Map<String, Integer> handSizes;
        private Map<String, String> playerTeams;

        public PublicGameState(GameSession session) {
            this.teamScores = session.getTeamScores();
            this.currentPlayer = session.getCurrentPlayer();
            this.playerTeams = session.getPlayerTeams();
            this.handSizes = new java.util.HashMap<>();
            session.getPlayerHands().forEach((player, hand) -> handSizes.put(player, hand.size()));
        }
    }

    @Data
    public static class PrivatePlayerState {
        private String username;
        private java.util.List<Card> hand;
        
        public PrivatePlayerState(String username, java.util.List<Card> hand) {
            this.username = username;
            this.hand = hand;
        }
    }
}
