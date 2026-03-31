Project: Literature-Live (48-Card Strategic Engine)
1. Project Overview
A real-time, team-based card game (6 or 8 players) built for high-concurrency state synchronization. The game uses a 48-card deck (standard 52, excluding all 8s), divided into 8 half-suits (Minor: 2-7, Major: 9-Ace).

Core Game Rules (Strict Enforcement)
Deck: 48 cards (2,3,4,5,6,7 and 9,10,J,Q,K,A of all suits).

Setup: 6 players (3v3) or 8 players (4v4). Cards dealt evenly (8 each for 6p, 6 each for 8p).

Inquiry Logic: A player can only ask for a card if they hold at least one card in that specific half-suit.

Turn Flow: Successful inquiry keeps the turn; failure passes it to the person asked.

Claiming: Must correctly identify the location of all 6 cards in a half-suit among teammates. Failure awards the set to the opponents.

2. Technical Stack
Backend: Python 3.10+, FastAPI, Uvicorn, Native WebSockets.

Frontend: React 18 (Vite), Tailwind CSS, Native WebSocket API.

Infrastructure: Docker (Multi-stage), Google Cloud Run (Serverless Containers).

State: In-memory Python Dictionaries (Redis-ready for horizontal scaling).

3. Mission Instructions for Antigravity Agent
Phase 1: Backend Scaffolding (Python)
Domain Models: Create Card (Pydantic), Suit (Enum), and Rank (Enum - exclude 8).

Half-Suit Engine: Implement logic to categorize cards into 8 immutable sets.

Game Controller: Implement WebSocket Endpoint for:

/inquiry: Validates moves and updates card positions.

/claim: Validates team-wide card positions; updates score.

Security: Implement a "View Filter" to ensure WebSocket payloads only send private card data to the owner, while sending public card counts to others.

Phase 2: Frontend Construction (React)
State Management: Use useReducer or Zustand to manage the local game state received via WebSockets.

UI Components:

GameBoard: Central area showing teammates and opponents.

Hand: Interactive card area for the player.

ClaimModal: A mapping interface to assign 6 cards to specific teammates.

Real-time: Integrate Native WebSocket client to handle game updates and notifications.

Phase 3: Containerization & Deployment
Dockerfile:

Stage 1: Build React assets (npm run build).

Stage 2: Serve React Static Files via FastAPI or separate Nginx.

Stage 3: Run with python:3.10-slim using Uvicorn.

Cloud Run Spec: Ensure --session-affinity is enabled to prevent WebSocket drops.

4. End-to-End Validation Protocol (Antigravity Browser)
To verify the build, run the following automated tests in the Antigravity environment:

Initialization Test: Spawn 6 agents. Verify each has exactly 8 cards.

Rule Enforcement Test: Attempt to ask for a card from a half-suit not held by the actor. Verify the backend returns a 400 Bad Request or a WebSocket error frame.

Win Condition Test: Simulate 5 successful claims for Team A. Verify the game state transitions to FINISHED and declares Team A the winner.

5. Deployment Commands (Terminal)
Bash

# Build and Push to GCP
gcloud builds submit --tag gcr.io/${GOOGLE_CLOUD_PROJECT}/literature-app .

# Deploy to Cloud Run
gcloud run deploy literature-app \
  --image gcr.io/${GOOGLE_CLOUD_PROJECT}/literature-app \
  --platform managed \
  --region us-central1 \
  --session-affinity \
  --allow-unauthenticated
Engineering Notes
Concurrency: Use asyncio locks per GameSession to prevent race conditions during simultaneous claims and inquiries.

Network: All WebSocket communication must be over TLS in production.

Scaling: If scaling beyond one instance, the In-memory State must be replaced with an external Redis Pub/Sub broker.