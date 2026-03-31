import { create } from 'zustand';
import { sortCards } from '../utils/cardUtils';

export const useGameStore = create((set) => ({
    playerId: null,
    hostId: null,
    playerName: null,
    team: null,
    isConnected: false,
    hasJoined: false,

    gameState: null,
    hand: [],
    lastAction: null,
    chatMessages: [],

    setPlayerId: (id) => set({ playerId: id }),
    setHostId: (id) => set({ hostId: id }),
    setPlayerName: (name) => set({ playerName: name }),
    setTeam: (team) => set({ team: team }),
    setIsConnected: (status) => set({ isConnected: status }),
    setHasJoined: (status) => set({ hasJoined: status }),

    setGameState: (state) => set({ gameState: state }),
    setHand: (hand) => set({ hand: sortCards(hand) }),
    setLastAction: (action) => set({ lastAction: action }),
    addChatMessage: (msg) => set((state) => ({
        chatMessages: [...state.chatMessages, { ...msg, id: Date.now() + Math.random() }].slice(-50)
    })),
    resetGame: () => set({ gameState: null, hand: [], lastAction: null, chatMessages: [] }),
}));
