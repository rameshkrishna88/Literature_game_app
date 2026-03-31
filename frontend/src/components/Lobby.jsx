import React, { useState } from 'react';

const Lobby = ({ onJoin }) => {
    const [view, setView] = useState('selection'); // 'selection', 'host', 'guest'
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [room, setRoom] = useState('');
    const [pin, setPin] = useState('');
    const [maxPlayers, setMaxPlayers] = useState(6);
    const [generatedPin, setGeneratedPin] = useState('');
    const [generatedRoom, setGeneratedRoom] = useState('');
    const [hostSecretInput, setHostSecretInput] = useState('');
    const [isHostAuthorized, setIsHostAuthorized] = useState(false);

    const generateId = (length) => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    };

    const handleHostSetup = () => {
        const newRoom = 'GAME-' + generateId(4);
        const newPin = generateId(4);
        setGeneratedRoom(newRoom);
        setGeneratedPin(newPin);
        setRoom(newRoom);
        setPin(newPin);
        setIsHostAuthorized(true);
    };

    const handleAuthSubmit = (e) => {
        e.preventDefault();
        if (hostSecretInput === '8888') {
            handleHostSetup();
        } else {
            alert('Invalid Host Secret PIN');
            setHostSecretInput('');
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (name.trim() && email.trim() && room.trim() && pin.trim()) {
            onJoin({
                name,
                email,
                room: room.toUpperCase(),
                pin,
                isCreating: view === 'host',
                maxPlayers: view === 'host' ? maxPlayers : undefined
            });
        }
    };

    const CardButton = ({ title, description, icon, onClick, colorClass }) => (
        <button
            onClick={onClick}
            className={`flex flex-col items-center justify-center p-8 rounded-3xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all group active:scale-95 text-center ${colorClass}`}
        >
            <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">{icon}</div>
            <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
            <p className="text-sm text-gray-400">{description}</p>
        </button>
    );

    return (
        <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 p-4">
            <div className="glass p-8 md:p-12 rounded-3xl w-full max-w-2xl relative overflow-hidden shadow-2xl animate-fade-in border border-white/10">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>

                <div className="mb-12 text-center">
                    <h1 className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500 tracking-tighter mb-2">
                        LITERATURE <span className="text-blue-500">LIVE</span>
                    </h1>
                    <p className="text-gray-400 font-medium tracking-widest text-xs uppercase">Strategic Team Card Gaming</p>
                </div>

                {view === 'selection' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                        <CardButton
                            title="Host a Game"
                            description="Start a new session and invite your friends."
                            icon="👑"
                            onClick={() => setView('host')}
                            colorClass="hover:border-blue-500/50"
                        />
                        <CardButton
                            title="Join a Game"
                            description="Enter a Room ID and PIN to join an existing session."
                            icon="🎮"
                            onClick={() => setView('guest')}
                            colorClass="hover:border-purple-500/50"
                        />
                    </div>
                )}

                {view === 'host' && !isHostAuthorized && (
                    <div className="max-w-md mx-auto animate-fade-in">
                        <div className="flex items-center justify-between mb-8">
                            <button
                                type="button"
                                onClick={() => setView('selection')}
                                className="text-xs text-blue-400 hover:text-blue-300 font-bold uppercase tracking-widest flex items-center gap-2"
                            >
                                <span>←</span> Exit setup
                            </button>
                            <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">
                                Verification Required
                            </span>
                        </div>

                        <form onSubmit={handleAuthSubmit} className="space-y-6">
                            <div className="text-center mb-6">
                                <div className="inline-block p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 mb-4">
                                    <span className="text-3xl">🛡️</span>
                                </div>
                                <h2 className="text-xl font-bold text-white mb-2">Host Authentication</h2>
                                <p className="text-gray-400 text-sm">Enter the master PIN to create a session</p>
                            </div>

                            <div>
                                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Master PIN</label>
                                <input
                                    type="password"
                                    value={hostSecretInput}
                                    onChange={(e) => setHostSecretInput(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 text-white text-center font-black tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                                    placeholder="••••"
                                    required
                                    autoFocus
                                />
                            </div>

                            <button
                                type="submit"
                                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-500/20 transition-all text-xs uppercase tracking-[0.2em]"
                            >
                                Verify & Continue
                            </button>
                        </form>
                    </div>
                )}

                {((view === 'host' && isHostAuthorized) || view === 'guest') && (
                    <form onSubmit={handleSubmit} className="space-y-6 animate-slide-up max-w-md mx-auto">
                        <div className="flex items-center justify-between mb-4">
                            <button
                                type="button"
                                onClick={() => {
                                    setView('selection');
                                    setIsHostAuthorized(false);
                                    setHostSecretInput('');
                                }}
                                className="text-xs text-blue-400 hover:text-blue-300 font-bold uppercase tracking-widest flex items-center gap-2"
                            >
                                <span>←</span> Back to selection
                            </button>
                            <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">
                                {view === 'host' ? 'Hosting' : 'Joining'} Mode
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                            <div>
                                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Your Name</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                                    placeholder="Enter your name"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Email Address</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-light"
                                    placeholder="player@example.com"
                                    required
                                />
                            </div>
                        </div>

                        {view === 'host' ? (
                            <div className="space-y-6 pt-4 border-t border-white/5">
                                <div>
                                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3 ml-1">Select Game Size</label>
                                    <div className="grid grid-cols-2 gap-3">
                                        {[6, 8].map(size => (
                                            <button
                                                key={size}
                                                type="button"
                                                onClick={() => setMaxPlayers(size)}
                                                className={`py-3 rounded-2xl font-bold border transition-all ${maxPlayers === size ? 'bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-900/40' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'}`}
                                            >
                                                {size} Players
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 text-center">
                                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2">Room Credentials</p>
                                    <div className="flex justify-center items-center gap-6">
                                        <div>
                                            <p className="text-2xl font-black text-white tracking-tighter">{generatedRoom}</p>
                                            <p className="text-[8px] text-blue-400/60 font-bold uppercase tracking-widest">Room ID</p>
                                        </div>
                                        <div className="w-px h-8 bg-blue-500/20"></div>
                                        <div>
                                            <p className="text-2xl font-black text-white tracking-[0.2em]">{generatedPin}</p>
                                            <p className="text-[8px] text-blue-400/60 font-bold uppercase tracking-widest">Host PIN</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4 pt-4 border-t border-white/5">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Room ID</label>
                                        <input
                                            type="text"
                                            value={room}
                                            onChange={(e) => setRoom(e.target.value.toUpperCase())}
                                            className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-3 text-white font-black tracking-tight focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                                            placeholder="GAME-XXXX"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Entry PIN</label>
                                        <input
                                            type="text"
                                            value={pin}
                                            onChange={(e) => setPin(e.target.value.toUpperCase())}
                                            className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-3 text-white font-black tracking-[0.2em] focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                                            placeholder="XXXX"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black py-4 rounded-2xl shadow-xl shadow-blue-500/20 hover:scale-[1.02] active:scale-95 transition-all text-xs uppercase tracking-[0.2em]"
                        >
                            {view === 'host' ? 'Create Session & Enter' : 'Join Game Arena'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default Lobby;
