package com.literature.game.service;

import com.literature.game.model.Card;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@Service
public class GameService {
    private final ConcurrentMap<String, GameSession> sessions = new ConcurrentHashMap<>();
    private final GameEngine gameEngine;

    public GameService(GameEngine gameEngine) {
        this.gameEngine = gameEngine;
    }

    public GameSession createSession(String sessionId) {
        GameSession session = new GameSession(sessionId);
        sessions.put(sessionId, session);
        return session;
    }

    public GameSession getSession(String sessionId) {
        return sessions.get(sessionId);
    }

    public void startGame(String sessionId) {
        GameSession session = sessions.get(sessionId);
        if (session != null && !session.getPlayers().isEmpty()) {
            List<Card> deck = gameEngine.createDeck();
            deck = gameEngine.shuffle(deck);
            session.dealCards(deck);
        }
    }
}
