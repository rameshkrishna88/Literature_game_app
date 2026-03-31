# 🚫 MANDATORY ENGINEERING GUARDRAILS: Literature Live

**Author**: Senior Gaming Engineer (Mentor Mode)
**Status**: ACTIVE & IMMUTABLE
**Strictness**: Ruthless. Do not deviate. Do not "hallucinate" features.

---

## 🛑 1. THE "NO-EIGHTS" RULE (Deck Integrity)
The game uses a **48-card deck**. 
- **FAIL CONDITION**: Never permit the generation, handling, or display of any card with Rank `8`.
- **SYSTEM GUARD**: Any new code touching the deck MUST use the `Rank` enum from `backend/models.py`. 
- **ENFORCEMENT**: If you see an `8` anywhere, the system is compromised. Nuke it.

## ⚖️ 2. TURN & INQUIRY RESTRAINTS
- **HALF-SUIT REQUIREMENT**: A player **CANNOT** ask for a card unless they already hold at least one card in that specific half-suit. 
  - *Agent Check*: Before modifying inquiry logic, verify you are checking the `GameEngine.get_half_suit_id()`. 
- **DUPLICATION CHECK**: A player **CANNOT** ask for a card they already possess.
- **PASSIVE TURN FLOW**: Turn passing is NOT a choice. 
  - Success = Keep turn. 
  - Failure = Turn passes to the *Target*. 
  - Do NOT "hallucinate" a manual turn-end button.

## 🕵️ 3. ZERO-LEAK PRINCIPLE (Data Privacy)
The single biggest risk is leaking opponent info through WebSockets.
- **BROADCAST vs. PERSONAL**: 
  - `BROADCAST` messages MUST ONLY contain `handSizes` (integers) and public metadata.
  - `HAND_UPDATE` messages MUST be private and filtered by `playerId`.
- **DEBUGGING**: Never log raw hands to console/logs in a way that is visible to other players.
- **HALLUCINATION TRAP**: Do not add "spectator mode" or "peek at cards" features unless explicitly architected with a permission layer.

## 📡 4. WEBRTC MESH STABILITY
- **NO CENTRAL SERVER**: This is a peer-to-peer mesh.
- **GLARE PREVENTION**: Only the player with the **lexicographically smaller ID** (`idA < idB`) initiates the connection.
- **SIGNALING**: Use the existing WebSocket. Do not attempt to spawn new signaling servers.

## 🏗️ 5. ARCHITECTURAL SANITY (No Hacks)
- **FORCE-KILL PROTOCOL**: Never attempt to "hot-reload" the backend/frontend without ensuring the previous PIDs are dead. Use `taskkill /F /T` on Windows.
- **SHELL COMPATIBILITY**: No emojis or non-standard UTF-8 characters in `.ps1` or `.sh` automation scripts. They break parsers. Use ASCII labels.
- **STATE PERSISTENCE**: The current engine is in-memory. If scaling is required, you MUST transition to Redis. Do not "hallucinate" file-based state persistence.

## 🧪 6. THE "MENTOR" VALIDATION
- **CODE MODIFICATION**: Before changing any core logic, you MUST run `view_file` on `backend/game_engine.py` and `backend/models.py`. Do not assume you remember the logic.
- **TESTING**: Any change to scoring or turn-flow MUST be verified by running `py backend/simulation_bot.py`. If the bot can't finish a game, your code is broken.

---

### **EXECUTION NOTE TO FUTURE AGENTS**:
If you violate these guardrails, you are not being "helpful"; you are introducing technical debt and breaking the core game theory. Follow the specs or don't touch the code.
