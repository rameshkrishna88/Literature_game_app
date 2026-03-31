# 🛠️ Technical Challenges & Resolutions

This document outlines the major technical hurdles encountered during the development of **Literature Live** and how they were resolved.

---

## 🏗️ 1. Real-Time State Synchronization

### **The Challenge**
Managing a shared game state across 6+ players where some information (card counts, scores) is **public**, but other information (actual card ranks/suits) is strictly **private** to the owner.

### **The Resolution**
- **State Filtering**: Implemented a "View Filter" in the `SessionManager` that serializes two different versions of the state:
  - `GAME_STATE` (Public): Broadcast to all players with `handSizes` but no card details.
  - `HAND_UPDATE` (Private): Sent via personalized WebSocket messages to each specific player containing their actual cards.
- **Race Condition Prevention**: Switched to `asyncio` for all backend handlers to ensure atomic updates to the in-memory game state during rapid-fire card inquiries.

---

## 🌐 2. WebRTC Mesh Networking

### **The Challenge**
Integrating Video/Audio without a central media server (SFU/MCU). Establishing Peer-to-Peer connections between 6 different players simultaneously can lead to "Glare" (both players trying to call each other at once) and high CPU usage.

### **The Resolution**
- **Deterministic Handshaking**: Implemented a "Lower-ID-Initiates" rule. A peer only initiates a connection if their `playerId` is lexicographically smaller than the target. This halved the number of signaling attempts and eliminated connection conflicts.
- **WebSocket Signaling**: Used the existing Game WebSocket as the signaling plane for WebRTC SDP/ICE exchange, reducing the need for a separate signaling server.

---

## 🎨 3. Circular UI Layout & Responsiveness

### **The Challenge**
The game board needs to display players in a circle, but the "Self" (You) must always be at the bottom center, regardless of join order. This required complex CSS/React math.

### **The Resolution**
- **Dynamic Array Rotation**: Developed a `getOrderedPlayers()` helper in `GameBoard.jsx` that rotates the player list so the local user's ID is always at index 0.
- **Trigonometric Positioning**: Used `sin` and `cos` transforms in React to calculate absolute `top` and `left` percentages for each player avatar based on the number of players in the session.

---

## 🐳 4. Deployment & Infrastructure

### **The Challenge**
Ensuring the frontend and backend work as a single unit in production (GCP Cloud Run) while maintaining a clean separation of concerns during development.

### **The Resolution**
- **Multi-Stage Dockerfile**: Engineered a Docker build that uses a Node.js stage for React compilation and a Python stage for the final runtime.
- **Statics Injection**: Configured FastAPI to serve the React `dist` folder as static files, allowing the entire app to run on a single port (8080) in the cloud.
- **PowerShell vs Bash**: Encountered Unicode/Emoji parsing issues in Windows PowerShell when running automation scripts. Resolved by creating ASCII-safe versions of cleanup scripts (`cleanup_gcp.ps1`).

---

## 🛡️ 5. Session Access Control

### **The Challenge**
Preventing unauthorized users from creating "Zombie" sessions or joining private games.

### **The Resolution**
- **PIN-Based Authorization**: Added a static PIN validation layer to the `CREATE_SESSION` event.
- **Explicit Existence Check**: Refactored the `JoinHandler` to strictly verify that a session ID exists in the `SessionManager` before allowing a socket connection, preventing orphan connections.

---

## 🃏 6. Card Model Constraints

### **The Challenge**
The game uses a non-standard 48-card deck (No 8s). Standard card libraries often assume 52 cards.

### **The Resolution**
- **Enum-Driven Models**: Created custom `Rank` and `Suit` enums in Pydantic. By explicitly omitting "8" from the `Rank` enum, the system naturally prevents invalid cards from being generated or processed by the inquiry logic.
- **Display Bug**: Resolved a critical UI bug where the rank "10" was truncated to "1" due to a string slicing fallback (`rank[0]`) in the CSS rendering logic.
