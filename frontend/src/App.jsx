import React, { useEffect, useState, useRef } from 'react';
import { useGameStore } from './store/gameStore';
import GameBoard from './components/GameBoard';
import Hand from './components/Hand';
import InquiryModal from './components/InquiryModal';
import ClaimModal from './components/ClaimModal';
import Lobby from './components/Lobby';
import VideoGrid from './components/VideoGrid';
import Toast from './components/Toast';
import GameEndModal from './components/GameEndModal';
import TutorialOverlay from './components/TutorialOverlay';
import { useWebRTC } from './hooks/useWebRTC';
import { useGameSocket } from './hooks/useGameSocket';
import Chat from './components/Chat';

function App() {
  const {
    playerId, playerName, team, hostId,
    setPlayerId, setPlayerName, setTeam,
    isConnected, hasJoined, setHasJoined,
    gameState, hand, lastAction
  } = useGameStore();

  // Local State
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [isInquiryModalOpen, setIsInquiryModalOpen] = useState(false);
  const [isGameEndModalOpen, setIsGameEndModalOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [sessionId, setSessionId] = useState('lobby');
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [hostPin, setHostPin] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [toasts, setToasts] = useState([]);

  // Toast Helpers
  const addToast = (msg, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, msg, type }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Watch for Actions to trigger Toasts
  useEffect(() => {
    if (lastAction) {
      if (lastAction.type === 'session_ended') {
        alert(lastAction.message);
        window.location.reload();
      } else if (lastAction.type === 'game_finished') {
        setIsGameEndModalOpen(true);
        addToast(lastAction.message, 'success');
      } else {
        // Generic action (claim, inquiry)
        addToast(lastAction.message, lastAction.success ? 'success' : 'info');
      }
    }
  }, [lastAction]);

  // Connect Handler (Lobby)
  const handleJoin = async (config) => {
    // 1. Tell backend to set session cookie
    try {
      await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
    } catch (e) {
      console.error("Failed to set session cookie", e);
    }

    setPlayerName(config.name);
    setPlayerId(config.email);
    setSessionId(config.room);
    setIsCreatingSession(config.isCreating || false);
    setHostPin(config.pin || '');
    setMaxPlayers(config.maxPlayers || 6);
    setHasJoined(true);
  };

  // Auto-rejoin on mount
  useEffect(() => {
    const checkRejoin = async () => {
      try {
        const res = await fetch('/api/rejoin');
        if (res.ok) {
          const config = await res.json();
          if (config && config.room) {
            // Automatically rejoin
            handleJoin(config);
            addToast("Rejoining session...", "info");
          }
        }
      } catch (e) {
        console.error("Rejoin check failed", e);
      }
    };
    checkRejoin();
  }, []);

  // WebRTC Hook
  const { localStream, peers, handleSignal, connectToPeer } = useWebRTC('lobby', playerId);

  // Game Socket Hook
  const { ws, sendInquiry, sendClaim, startGame, restartGame, killSession, changeRole, sendChat } = useGameSocket(
    sessionId, playerId, playerName, team, hasJoined, isCreatingSession, hostPin, handleSignal, maxPlayers
  );

  // Auto-connect peers
  useEffect(() => {
    if (gameState && ws.current && hasJoined) {
      const allParticipants = { ...gameState.playerNames, ...gameState.spectatorNames };
      Object.keys(allParticipants).forEach(pid => {
        if (pid !== playerId && !peers[pid]) {
          // Simple Mesh: Connect if myId < targetId to avoid glare
          if (playerId < pid) {
            connectToPeer(pid, ws.current);
          }
        }
      });
    }
  }, [gameState, hasJoined, playerId, peers, connectToPeer]);

  // Handlers
  const handleCardClick = (card) => {
    // console.log("Card clicked:", card);
  };

  const handleInquiry = (inquiryData) => {
    sendInquiry(inquiryData.target, inquiryData.card);
  };

  const handleClaim = (claimData, halfSuit) => {
    sendClaim(claimData, halfSuit);
    setIsClaimModalOpen(false);
  };

  const handleKillSession = () => {
    if (confirm("Are you sure you want to KILL this session?")) {
      killSession();
    }
  };

  if (!hasJoined) {
    return <Lobby onJoin={handleJoin} />;
  }

  const isHost = gameState?.hostId === playerId;
  const isSpectator = !!gameState?.spectatorNames?.[playerId];
  const isMyTurn = gameState?.currentPlayer === playerId;

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col font-sans selection:bg-rose-500 selection:text-white">
      {/* Toast Container */}
      <div className="fixed top-20 right-4 z-50 flex flex-col items-end pointer-events-none">
        <div className="pointer-events-auto">
          {toasts.map(toast => (
            <Toast
              key={toast.id}
              message={toast.msg}
              type={toast.type}
              onClose={() => removeToast(toast.id)}
            />
          ))}
        </div>
      </div>

      <VideoGrid
        localStream={localStream}
        peers={peers}
        players={{ ...gameState?.playerNames, ...gameState?.spectatorNames }}
      />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 glass px-4 py-3 md:px-6 flex justify-between items-center transition-all">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center font-bold text-lg">L</div>
          <h1 className="hidden md:block text-xl font-bold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
            LITERATURE <span className="text-purple-400">LIVE</span>
          </h1>
        </div>

        <div className="flex items-center space-x-3 md:space-x-6">
          <button
            onClick={() => setIsTutorialOpen(true)}
            className="bg-blue-600/20 border border-blue-500 text-blue-400 hover:bg-blue-600/40 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
          >
            ❓ HELP
          </button>
          <button
            onClick={async () => {
              if (confirm("Exit game? This will clear your session.")) {
                try {
                  await fetch('/api/logout', { method: 'POST' });
                } catch (e) { console.error("Logout failed", e); }
                window.location.reload();
              }
            }}
            className="bg-gray-600/20 border border-white/20 text-gray-400 hover:bg-white/10 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
          >
            EXIT GAME
          </button>
          {isHost && (
            <button
              onClick={handleKillSession}
              className="bg-red-600/20 border border-red-500 text-red-400 hover:bg-red-600/40 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
            >
              KILL SESSION
            </button>
          )}
          <div className="hidden md:flex flex-col items-end">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${team === 'A' ? 'bg-blue-400' : 'bg-green-400'}`}></span>
              <span className="text-xs text-gray-400 uppercase tracking-widest">{team === 'A' ? 'Team A' : 'Team B'}</span>
            </div>
            <span className="font-bold text-sm tracking-wide text-brand-accent">{playerName} <span className="text-xs text-gray-500">({hand.length} Cards)</span></span>
            <span className="text-[10px] text-gray-600">{playerId}</span>
          </div>

          <div className="flex items-center space-x-2 bg-black/20 px-3 py-1.5 rounded-full border border-white/10">
            <div className={`w-2 h-2 rounded-full animate-pulse ${isConnected ? 'bg-green-500 shadow-[0_0_10px_theme(colors.green.500)]' : 'bg-red-500'}`}></div>
            <span className="text-xs font-bold uppercase">{isConnected ? 'Online' : 'Offline'}</span>
          </div>
        </div>
      </header>

      {/* Action Bar - Fixed below header, buttons centered */}
      <div className="fixed top-20 left-0 right-0 z-[45] px-6 pointer-events-none">
        <div className="relative flex items-center justify-center">
          {/* Actions Center */}
          {!isSpectator && (
            <div className="flex space-x-3 pointer-events-auto">
              <button
                onClick={() => setIsInquiryModalOpen(true)}
                disabled={!gameState?.started || gameState?.currentPlayer !== playerId}
                className="bg-blue-600 hover:bg-blue-500 text-white h-10 px-4 rounded-xl flex items-center space-x-2 shadow-lg disabled:opacity-40 disabled:grayscale transition-all hover:scale-105 active:scale-95 border border-white/10 font-bold text-xs uppercase tracking-wider"
              >
                <span>💬 ASK CARD</span>
              </button>
              <button
                onClick={() => setIsClaimModalOpen(true)}
                disabled={!gameState?.started}
                className="bg-yellow-600 hover:bg-yellow-500 text-white h-10 px-4 rounded-xl flex items-center space-x-2 shadow-lg disabled:opacity-40 disabled:grayscale transition-all hover:scale-105 active:scale-95 border border-white/10 font-bold text-xs uppercase tracking-wider"
              >
                <span>🏆 CLAIM SET</span>
              </button>
            </div>
          )}

          {/* Last Action - Top Right (Visible on all screens, adjusted for mobile) */}
          <div className="absolute right-0 top-12 md:top-auto bg-black/40 backdrop-blur-md border border-white/10 rounded-xl p-2 min-w-[150px] pointer-events-auto shadow-xl">
            <div className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mb-1 text-center border-b border-white/5 pb-1">Control Log</div>
            {lastAction ? (
              <div className="flex flex-col items-center">
                <span className={`text-xs font-bold leading-tight ${lastAction.success ? 'text-green-400' : 'text-blue-400'}`}>
                  {lastAction.message}
                </span>
                <span className="text-[8px] text-gray-600 mt-0.5">{new Date(lastAction.timestamp).toLocaleTimeString()}</span>
              </div>
            ) : (
              <div className="text-[10px] text-gray-600 italic text-center">Waiting for actions...</div>
            )}
          </div>
        </div>
      </div>

      <main className="flex-1 relative flex flex-col pt-20 overflow-hidden">
        <div className="flex-1 flex items-center justify-center p-4">
          <GameBoard onStartGame={startGame} onChangeRole={changeRole} />
        </div>

        {/* Bottom Hand Area - HIDDEN FOR SPECTATORS */}
        {!isSpectator && (
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-black via-black/90 to-transparent pt-16 pb-2">
            <Hand onCardClick={handleCardClick} />
          </div>
        )}
      </main>

      {/* Modals */}
      <InquiryModal
        isOpen={isInquiryModalOpen}
        onClose={() => setIsInquiryModalOpen(false)}
        onInquiry={handleInquiry}
      />

      <ClaimModal
        isOpen={isClaimModalOpen}
        onClose={() => setIsClaimModalOpen(false)}
        onClaim={handleClaim}
      />

      {isGameEndModalOpen && (
        <GameEndModal
          isOpen={isGameEndModalOpen}
          onClose={() => setIsGameEndModalOpen(false)}
          gameState={gameState}
          onPlayAgain={restartGame}
          onKillSession={handleKillSession}
          isHost={isHost}
        />
      )}

      {isTutorialOpen && (
        <TutorialOverlay onClose={() => setIsTutorialOpen(false)} />
      )}

      <Chat onSendMessage={sendChat} />
    </div>
  );
}

export default App;
