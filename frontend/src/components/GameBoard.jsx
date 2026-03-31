import React from 'react';
import { useGameStore } from '../store/gameStore';

const GameBoard = ({ onStartGame, onChangeRole }) => {
    const { gameState, playerId, lastAction } = useGameStore();

    if (!gameState) return (
        <div className="flex flex-col items-center justify-center h-full space-y-4">
            <div className="text-2xl text-white font-light tracking-widest animate-pulse">Connecting to Game Server...</div>
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );

    const {
        teamScores, handSizes, playerTeams, playerNames = {},
        currentPlayer, currentPlayerName, started, hostId,
        spectatorNames = {}
    } = gameState;

    const allPlayers = Object.keys(playerNames);
    const spectators = Object.keys(spectatorNames);
    const playerCount = allPlayers.length;
    const isHost = playerId === hostId;
    const isSpectator = !!spectatorNames[playerId];

    // Helper to order players relative to "Me" at bottom
    const getOrderedPlayers = () => {
        const myIndex = allPlayers.indexOf(playerId);
        if (myIndex === -1) return allPlayers; // If spectator or not found
        // Rotate array so I am at index 0 (will be mapped to bottom)
        return [...allPlayers.slice(myIndex), ...allPlayers.slice(0, myIndex)];
    };

    const orderedPlayers = getOrderedPlayers();

    return (
        <div className="flex flex-col items-center w-full max-w-4xl mx-auto space-y-8">
            <div className="relative w-full max-w-[min(85vw,550px)] aspect-square flex items-center justify-center">

                {/* CENTRAL TABLE AREA */}
                <div className="absolute z-10 flex flex-col items-center justify-center p-4 md:p-8 rounded-full bg-black/40 backdrop-blur-md border border-white/5 shadow-2xl w-48 h-48 md:w-64 md:h-64">

                    {/* Scoreboard in Center */}
                    <div className="flex justify-between w-full mb-4 px-2">
                        <div className="text-center">
                            <div className="text-[10px] text-blue-400 uppercase tracking-wider">Team A</div>
                            <div className="text-3xl font-bold text-white">{teamScores['A']}</div>
                        </div>
                        <div className="h-10 w-px bg-white/10"></div>
                        <div className="text-center">
                            <div className="text-[10px] text-green-400 uppercase tracking-wider">Team B</div>
                            <div className="text-3xl font-bold text-white">{teamScores['B']}</div>
                        </div>
                    </div>

                    {/* State/Action */}
                    {!started ? (
                        <div className="text-center flex flex-col items-center animate-fade-in">
                            <div className="text-gray-300 text-sm mb-3">Waiting for players...</div>
                            <div className="text-xs text-gray-500 mb-2">({playerCount} active players)</div>
                            {isHost ? (
                                <button
                                    onClick={onStartGame}
                                    disabled={playerCount < 2}
                                    className={`font-bold py-2 px-6 rounded-full transition-all shadow-lg ${playerCount >= 2 ? 'bg-white text-black hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.2)]' : 'bg-gray-800 text-gray-500 cursor-not-allowed'}`}
                                >
                                    START GAME
                                </button>
                            ) : (
                                <div className="text-xs text-gray-400 italic font-medium tracking-tight">Waiting for host...</div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center">
                            <div className="text-[10px] text-gray-400 mb-1 font-black uppercase tracking-widest">TURN</div>
                            <div className="text-xl font-black text-yellow-400 animate-pulse tracking-tight">
                                {currentPlayerName === playerNames[playerId] ? "YOUR TURN" : (currentPlayerName || "Unknown")}
                            </div>
                        </div>
                    )}
                </div>

                {/* CIRCULAR PLAYERS */}
                {orderedPlayers.map((pid, index) => {
                    const isMe = pid === playerId;
                    const angleDeg = 90 + (360 / Math.max(1, playerCount)) * index;
                    const radius = 35;
                    const angleRad = (angleDeg * Math.PI) / 180;
                    const top = 50 + radius * Math.sin(angleRad);
                    const left = 50 + radius * Math.cos(angleRad);

                    const isTeamA = playerTeams[pid] === "A";
                    const isCurrent = currentPlayer === pid;
                    const isPlayerHost = pid === hostId;
                    const name = playerNames[pid] || pid;

                    return (
                        <div
                            key={pid}
                            className={`absolute flex flex-col items-center justify-center transition-all duration-500 ${isCurrent ? 'z-20 scale-110' : 'z-0'}`}
                            style={{
                                top: `${top}%`,
                                left: `${left}%`,
                                transform: 'translate(-50%, -50%)',
                            }}
                        >
                            {/* Avatar Ring */}
                            <div className={`
                                relative w-14 h-14 md:w-16 md:h-16 rounded-full 
                                flex items-center justify-center text-xl md:text-2xl font-black shadow-lg mb-2
                                bg-gray-800 text-white border-2 transition-all
                                ${isTeamA ? 'border-blue-500 shadow-blue-500/20' : 'border-green-500 shadow-green-500/20'}
                                ${isCurrent ? 'ring-4 ring-yellow-400 ring-offset-4 ring-offset-black' : ''}
                                ${isMe ? 'scale-105 border-white/50' : ''}
                             `}>
                                {name.substring(0, 1)}

                                {isPlayerHost && (
                                    <div className="absolute -top-3 -left-2 text-yellow-400 text-xl drop-shadow-lg" title="Host">👑</div>
                                )}

                                <div className="absolute -top-1 -right-1 bg-gray-700 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full border border-white/20">
                                    {handSizes[pid] || 0}
                                </div>

                                {/* Host Toggle Button */}
                                {isHost && !started && !isMe && (
                                    <button
                                        onClick={() => onChangeRole(pid, 'spectator')}
                                        className="absolute -bottom-2 right-0 bg-red-600 hover:bg-red-500 text-[8px] font-bold px-1.5 py-0.5 rounded border border-white/20 text-white active:scale-90"
                                        title="Make Spectator"
                                    >
                                        👁️
                                    </button>
                                )}
                            </div>

                            {/* Name Label */}
                            <div className="flex flex-col items-center">
                                <div className={`text-[8px] font-black uppercase tracking-[0.2em] mb-0.5 ${isTeamA ? 'text-blue-400' : 'text-green-400'}`}>
                                    TEAM {isTeamA ? 'A' : 'B'}
                                </div>
                                <div className={`
                                    px-3 py-1 rounded-lg max-w-[120px] truncate text-xs md:text-sm font-black text-center
                                    ${isTeamA ? 'bg-blue-600/20 text-blue-200 border-blue-500/30' : 'bg-green-600/20 text-green-200 border-green-500/30'}
                                     backdrop-blur-sm border shadow-xl
                                `}>
                                    {isMe ? "YOU" : name}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Spectators List */}
            {spectators.length > 0 && (
                <div className="w-full max-w-md bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm animate-fade-in">
                    <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <span className="text-base">👁️</span> Spectators ({spectators.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                        {spectators.map(spid => (
                            <div key={spid} className="flex items-center gap-2 bg-black/40 border border-white/5 rounded-full px-3 py-1.5">
                                <span className="text-xs font-bold text-gray-300">
                                    {spid === playerId ? "YOU (Watching)" : spectatorNames[spid]}
                                </span>
                                {isHost && !started && (
                                    <button
                                        onClick={() => onChangeRole(spid, 'player')}
                                        className="text-[10px] bg-blue-600 hover:bg-blue-500 text-white px-2 py-0.5 rounded-full active:scale-90 transition-all font-bold"
                                    >
                                        Join Game
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default GameBoard;
