import React from 'react';
import { useGameStore } from '../store/gameStore';

const GameEndModal = ({ isOpen, onPlayAgain, onExit, onKillSession, isHost }) => {
    const { gameState, playerId, team } = useGameStore();

    if (!isOpen || !gameState || !gameState.finished) return null;

    const winningTeam = gameState.winningTeam;
    const myTeam = team;
    const didIWin = winningTeam === myTeam;

    return (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[200] p-4 animate-fade-in">
            <div className="glass bg-gray-900 p-8 md:p-12 rounded-3xl max-w-2xl w-full border border-white/20 shadow-2xl relative overflow-hidden">
                {/* ... celebration ... */}
                {didIWin && (
                    <div className="absolute top-0 left-0 w-full h-full opacity-20 pointer-events-none">
                        <div className="absolute top-10 left-10 w-32 h-32 bg-yellow-400 rounded-full blur-3xl animate-pulse"></div>
                        <div className="absolute bottom-10 right-10 w-40 h-40 bg-amber-400 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '0.5s' }}></div>
                    </div>
                )}

                {/* Header */}
                <div className="text-center mb-8 relative z-10">
                    <div className="text-6xl mb-4 animate-bounce">
                        {didIWin ? '🎉' : '😔'}
                    </div>
                    <h2 className={`text-4xl md:text-5xl font-bold mb-2 ${didIWin
                        ? 'bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600'
                        : 'text-gray-400'
                        }`}>
                        {didIWin ? 'VICTORY!' : 'DEFEAT'}
                    </h2>
                    <p className="text-xl text-gray-300">
                        Team {winningTeam} Wins!
                    </p>
                </div>

                {/* Final Scores */}
                <div className="flex justify-center gap-8 mb-8 relative z-10">
                    <div className={`text-center p-6 rounded-xl border-2 ${winningTeam === 'A'
                        ? 'border-blue-500 bg-blue-500/10 shadow-[0_0_30px_rgba(59,130,246,0.3)]'
                        : 'border-blue-500/30 bg-blue-500/5'
                        }`}>
                        <div className="text-sm text-blue-400 uppercase tracking-wider mb-2">Team A</div>
                        <div className="text-5xl font-bold text-white">{gameState.teamScores.A}</div>
                        {winningTeam === 'A' && <div className="text-xs text-yellow-400 mt-2 font-bold">WINNER</div>}
                    </div>

                    <div className={`text-center p-6 rounded-xl border-2 ${winningTeam === 'B'
                        ? 'border-green-500 bg-green-500/10 shadow-[0_0_30px_rgba(34,197,94,0.3)]'
                        : 'border-green-500/30 bg-green-500/5'
                        }`}>
                        <div className="text-sm text-green-400 uppercase tracking-wider mb-2">Team B</div>
                        <div className="text-5xl font-bold text-white">{gameState.teamScores.B}</div>
                        {winningTeam === 'B' && <div className="text-xs text-yellow-400 mt-2 font-bold">WINNER</div>}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-3 relative z-10 max-w-xs mx-auto">
                    {isHost ? (
                        <>
                            <button
                                onClick={onPlayAgain}
                                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 rounded-xl shadow-lg transition-all active:scale-95 uppercase tracking-widest text-xs"
                            >
                                🔄 RESTART GAME
                            </button>
                            <button
                                onClick={onKillSession}
                                className="w-full bg-red-600/20 border border-red-500 text-red-500 hover:bg-red-600/40 font-bold py-3 rounded-xl transition-all active:scale-95 uppercase tracking-widest text-xs"
                            >
                                💀 KILL SESSION (Evict All)
                            </button>
                        </>
                    ) : (
                        <div className="text-center text-gray-500 text-xs italic mb-4">
                            Waiting for host to restart or end session...
                        </div>
                    )}

                    <button
                        onClick={() => window.location.reload()}
                        className="w-full py-3 rounded-xl border border-white/10 hover:bg-white/10 transition-all text-xs font-bold text-gray-400 uppercase tracking-widest"
                    >
                        Exit to Lobby
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GameEndModal;
