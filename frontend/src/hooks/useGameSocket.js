import { useEffect, useRef, useCallback } from 'react';
import { useGameStore } from '../store/gameStore';

export const useGameSocket = (sessionId, playerId, playerName, team, hasJoined, isCreatingSession, hostPin, handleSignal, maxPlayers) => {
    const {
        setGameState, setHand, setIsConnected,
        setLastAction, setHostId, addChatMessage
    } = useGameStore();

    const ws = useRef(null);
    const isCreatingRef = useRef(isCreatingSession);

    // Update ref if prop changes (though usually set once)
    useEffect(() => {
        isCreatingRef.current = isCreatingSession;
    }, [isCreatingSession]);

    // Toast helper placeholder - App.jsx usually handles toasts. 
    // We can expose an event listener or callback? 
    // Ideally store handles toasts? Or we pass addToast callback?
    // Let's assume we dispatch actions to store, and store/App handles UI.
    // But existing App.jsx uses local state for toasts.
    // For now, let's just log and handle state. Toasts might need refactoring later, 
    // or we can pass addToast to this hook.
    // But `useGameSocket` signature will grow.
    // Let's use a Custom Event or Store for notifications?
    // I'll stick to State updates. For Toasts, I'll update `lastAction` effectively.
    // The App.jsx observes `lastAction` for toasts? 
    // Existing App.jsx: `if (message.type === "CLAIM_RESULT") { addToast(...) }`
    // I will return the latest message?
    // Or just let App.jsx handle the specific UI side effects?
    // Wait, the goal is to Move Logic OUT of App.jsx.
    // Use `useEffect` in App.jsx to watch `lastAction`?
    // `lastAction` is in store.
    // I will update `lastAction` in store. App.jsx can `useEffect(() => { if (lastAction) addToast... }, [lastAction])`.

    // Connect logic
    useEffect(() => {
        if (!hasJoined || !playerId) return;

        let heartbeatInterval = null;
        let reconnectTimeout = null;
        let retryCount = 0;
        const MAX_RETRY_DELAY = 30000;

        const connect = () => {
            // Use relative URL to leverage Vite proxy
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const host = window.location.host;
            const socket = new WebSocket(`${protocol}//${host}/ws/${encodeURIComponent(sessionId)}/${encodeURIComponent(playerId)}`);

            socket.onopen = () => {
                console.log(`[GameSocket] Connected to ${sessionId} as ${playerId}`);
                setIsConnected(true);
                retryCount = 0; // Reset on success

                // Start Heartbeat (Keep connection alive)
                heartbeatInterval = setInterval(() => {
                    if (socket.readyState === WebSocket.OPEN) {
                        socket.send(JSON.stringify({ type: "PING" }));
                    }
                }, 30000);

                if (isCreatingRef.current) {
                    console.log('[GameSocket] Sending CREATE_SESSION');
                    socket.send(JSON.stringify({
                        type: "CREATE_SESSION",
                        payload: {
                            name: playerName,
                            pin: hostPin,
                            max_players: maxPlayers
                        }
                    }));
                    isCreatingRef.current = false;
                } else {
                    console.log('[GameSocket] Sending JOIN');
                    socket.send(JSON.stringify({
                        type: "JOIN",
                        payload: {
                            name: playerName,
                            pin: hostPin
                        }
                    }));
                }
            };

            socket.onerror = (error) => {
                console.error('[GameSocket] WebSocket Error:', error);
            };

            socket.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);
                    const { type, payload } = message;

                    if (type === "PONG") return; // Ignore heartbeats

                    switch (type) {
                        case "GAME_STATE":
                            setGameState(payload);
                            if (payload.hostId) setHostId(payload.hostId);
                            break;
                        case "HAND_UPDATE":
                            setHand(payload.hand);
                            break;
                        case "SESSION_CREATED":
                            console.log("Session Created", payload);
                            break;
                        case "CLAIM_RESULT":
                            const { claimer, success, scoringTeam, halfSuit } = payload;
                            const claimMsg = `Claim by ${claimer} on ${halfSuit} was ${success ? "SUCCESSFUL" : "FAILED"}. Point to Team ${scoringTeam}.`;
                            setLastAction({
                                type: 'claim',
                                claimer, success, scoringTeam, halfSuit,
                                message: claimMsg,
                                timestamp: Date.now()
                            });
                            break;
                        case "ACTION_LOG":
                            const { askerName, targetName, message: logMsg, success: logSuccess } = payload;
                            const fullMsg = `${askerName} ${logMsg}`;
                            setLastAction({
                                type: 'inquiry',
                                askerName, targetName, success: logSuccess,
                                message: fullMsg,
                                timestamp: Date.now()
                            });
                            break;
                        case "GAME_FINISHED":
                            setLastAction({
                                type: 'game_finished',
                                winningTeam: payload.winningTeam,
                                message: `🎉 Game Over! Team ${payload.winningTeam} wins!`,
                                timestamp: Date.now()
                            });
                            break;
                        case "SIGNAL":
                            if (handleSignal) handleSignal(payload, socket);
                            break;
                        case "SESSION_ENDED":
                            setLastAction({
                                type: 'session_ended',
                                message: "Session ended by host.",
                                timestamp: Date.now()
                            });
                            break;
                        case "CHAT":
                            addChatMessage(payload);
                            break;
                        case "ERROR":
                            console.error("[GameSocket] Server Error:", payload.message);
                            // Avoid intrusive alerts for "Session is full" or general protocol errors
                            // Only alert if it's something the user MUST know immediately and hasn't been handled.
                            // However, JoinHandler now handles the full case by making spectator, 
                            // so we shouldn't even get that specific error anymore.
                            if (payload.message && !payload.message.toLowerCase().includes("full")) {
                                alert(payload.message);
                            }
                            break;
                        default:
                            break;
                    }
                } catch (e) {
                    console.error("Error parsing message", e);
                }
            };

            socket.onclose = (event) => {
                console.log(`[GameSocket] Disconnected. Code: ${event.code}, Reason: ${event.reason}`);
                setIsConnected(false);
                clearInterval(heartbeatInterval);

                // Auto-reconnect if not closed normally
                if (event.code !== 1000 && event.code !== 1001) {
                    const delay = Math.min(1000 * Math.pow(2, retryCount), MAX_RETRY_DELAY);
                    console.log(`[GameSocket] Attempting reconnect in ${delay}ms...`);
                    reconnectTimeout = setTimeout(() => {
                        retryCount++;
                        connect();
                    }, delay);
                }
            };

            ws.current = socket;
        };

        connect();

        return () => {
            if (ws.current) ws.current.close(1000, "Component unmounting");
            clearInterval(heartbeatInterval);
            clearTimeout(reconnectTimeout);
        };
    }, [hasJoined, playerId, playerName, team, sessionId, hostPin, setIsConnected, setGameState, setHand, setLastAction, setHostId, handleSignal]);

    // Wrapper functions
    const sendInquiry = useCallback((target, card) => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                type: "INQUIRY",
                payload: { asker: playerId, target, card }
            }));
        }
    }, [playerId]);

    const sendClaim = useCallback((cardMapping, halfSuit) => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                type: "CLAIM",
                payload: { claimer: playerId, half_suit: halfSuit, card_locations: cardMapping }
            }));
        }
    }, [playerId]);

    const join = (room, name, pin, isCreating = false, maxPlayers = 6) => {
        if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
            console.error("WebSocket not connected");
            return;
        }

        const type = isCreating ? "CREATE_SESSION" : "JOIN";
        const payload = {
            name,
            pin,
            max_players: maxPlayers
        };

        console.log(`Sending ${type} request for room ${room}...`);
        ws.current.send(JSON.stringify({
            type,
            payload
        }));
    };

    const startGame = useCallback(() => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({ type: "START_GAME", payload: {} }));
        }
    }, []);

    const restartGame = useCallback(() => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({ type: "RESTART_GAME", payload: {} }));
        }
    }, []);

    const changeRole = useCallback((targetId, role) => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                type: "CHANGE_ROLE",
                payload: { targetId, role }
            }));
        }
    }, []);

    const killSession = useCallback(() => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({ type: "KILL_SESSION", payload: {} }));
        }
    }, []);

    const sendChat = useCallback((text) => {
        if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({
                type: "CHAT",
                payload: {
                    senderName: playerName,
                    text,
                    timestamp: Date.now()
                }
            }));
        }
    }, [playerName]);

    return { ws, sendInquiry, sendClaim, startGame, restartGame, killSession, changeRole, sendChat };
};
