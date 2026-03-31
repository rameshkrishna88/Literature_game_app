# 📚 Literature Live - Project Wiki

Welcome to the **Literature Live** project wiki. This document outlines the technical architecture, game rules, and operational procedures for this real-time multiplayer card game.

---

## 🎯 Project Overview
**Literature Live** is a modern, web-based implementation of the traditional card game "Literature" (also known as "Fish"). It combines strategic team-based gameplay with integrated Video/Audio communication to recreate the social experience of playing cards in person.

---

## 🎮 Game Logic (The Nitty Gritty)

### 1. The Deck
- **Size**: 48 cards.
- **Ranks**: `2, 3, 4, 5, 6, 7` (Low) and `9, 10, J, Q, K, A` (High).
- **Excluded**: All `8`s are removed from the deck.
- **Half-Suits**: The deck is divided into **8 half-suits** (4 suits × 2 halves).
  - *Example*: Hearts-Low (2-7), Hearts-High (9-A).

### 2. Players & Teams
- **Format**: 6 Players (usually).
- **Teams**: 2 Teams (Team A and Team B).
- **Seating**: Players alternate turns around the circle (A, B, A, B...).

### 3. Core Mechanics
#### 💬 Asking for Cards (Inquiry)
- On your turn, you can ask **any opponent** for a specific card.
- **Rule 1**: You must already have at least one card of the same half-suit.
- **Rule 2**: You cannot ask for a card you already hold.
- **Outcome**:
  - If they have it: You take the card and **keep your turn**.
  - If they don't: The turn **passes** to the person you asked.

#### 🏆 Claiming a Set
- At any time during your turn, you can "Claim" a half-suit.
- You must declare the **exact holder** (yourself or a teammate) for all 6 cards in that half-suit.
- **Rule**: If an opponent holds even one card of that set, you cannot claim it; you must successfully ask for it first.
- **Outcome**:
  - Correct: Your team gets +1 point.
  - Incorrect: The opposing team gets +1 point.

---

## 🛠️ Technical Stack

### Frontend
- **Framework**: [React](https://reactjs.org/) + [Vite](https://vitejs.dev/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand) (Centralized game state)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) (Glassmorphism & Dark Mode)
- **Real-time UI**: Dynamic circular board layout with micro-animations.

### Backend
- **Language**: [Python 3.11](https://www.python.org/)
- **Framework**: [FastAPI](https://fastapi.tiangolo.com/)
- **Server**: [Uvicorn](https://www.uvicorn.org/) (ASGI)
- **State Engine**: Custom `GameSession` manager handling turns, hands, and validation.

### Real-Time Communication
- **Game State**: [WebSockets](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API) for instant move updates and synchronization.
- **Voice/Video**: [WebRTC](https://webrtc.org/) (Mesh network) for low-latency peer-to-peer communication.

---

## 🚀 Deployment & Operations

### Dockerization
The project uses a **Multi-stage Dockerfile**:
1. Builds the React frontend using Node.
2. Copies the build into a Python slim image for the backend.
3. Serves the frontend as static files from the FastAPI app.

### Google Cloud Platform (GCP)
- **Service**: [Cloud Run](https://cloud.google.com/run) (Serverless container hosting).
- **Registry**: [Google Container Registry (GCR)](https://cloud.google.com/container-registry).
- **Automation**: Custom PowerShell/Bash scripts for deployment (`deploy_gcp.ps1`) and cleanup (`cleanup_gcp.ps1`).

---

## 💻 Development Guide

### Local Startup
1. **Backend**: 
   ```powershell
   py -m uvicorn backend.main:app --reload --port 8000
   ```
2. **Frontend**:
   ```powershell
   cd frontend
   npm run dev
   ```

### Simulation
To test the game with a full room (6 players), use the bot script:
```powershell
py backend/simulation_bot.py --session ROOM_ID
```

---

## 🛠️ Recent Improvements
- ✅ **PIN Protection**: Hosts can lock rooms with a PIN.
- ✅ **Dynamic UI**: Buttons for "Ask Card" and "Claim Set" are centered at the top for accessibility.
- ✅ **Bug Fixes**: Corrected display of "10" rank on cards.
- ✅ **Cleanup**: Robust scripts for deleting Cloud Run services and GCR images.
