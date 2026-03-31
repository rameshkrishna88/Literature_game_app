import sys
import os

# Ensure backend directory is in python path for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import logging
import json

from .managers import session_manager
from .handlers import (
    JoinHandler, StartGameHandler, InquiryHandler, ClaimHandler, 
    CreateSessionHandler, KillSessionHandler, SignalHandler,
    RestartGameHandler, ChangeRoleHandler, ChatHandler
)
from fastapi import Response, Request

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Session API ---

@app.post("/api/login")
async def login(response: Response, data: dict):
    name = data.get("name")
    email = data.get("email")
    room = data.get("room")
    pin = data.get("pin")
    max_players = data.get("maxPlayers", 6)

    session_info = {
        "name": name,
        "email": email,
        "room": room,
        "pin": pin,
        "maxPlayers": max_players
    }
    
    # In a real app, use a secret key to sign this
    encoded_info = json.dumps(session_info)
    response.set_cookie(
        key="literature_session", 
        value=encoded_info,
        httponly=True,
        samesite="lax",
        max_age=3600 * 24 # 24 hours
    )
    return {"status": "ok"}

@app.get("/api/rejoin")
async def rejoin(request: Request):
    cookie = request.cookies.get("literature_session")
    if cookie:
        try:
            return json.loads(cookie)
        except:
            return None
    return None

@app.post("/api/logout")
async def logout(response: Response):
    response.delete_cookie("literature_session")
    return {"status": "ok"}

@app.websocket("/ws/{session_id}/{player_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str, player_id: str):
    await websocket.accept()
    await session_manager.connection_manager.connect(websocket, session_id, player_id)
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            msg_type = message.get("type")
            
            logger.info(f"Received {msg_type} from {player_id} in {session_id}")

            # Special case: Session creation requires PIN and doesn't require existing session
            if msg_type == "CREATE_SESSION":
                 # We will validate PIN inside CreateSessionHandler
                 # However, main.py ensures we always pass a session object for consistency
                 # We'll create it here if it doesn't exist, but the Handler will verify PIN
                 session = session_manager.create_session(session_id)
                 if not session:
                     await manager.connection_manager.send_personal_message({
                         "type": "ERROR",
                         "payload": {"message": "Server is full (max 5 concurrent sessions). Please try again later."}
                     }, player_id)
                     continue
                 await CreateSessionHandler.handle(message, session, player_id, session_manager)
                 continue

            session = session_manager.get_session(session_id)
            if not session:
                 logger.warning(f"Session {session_id} not found for {msg_type}")
                 await session_manager.connection_manager.send_personal_message({
                     "type": "ERROR",
                     "payload": {"message": f"Session {session_id} does not exist. Ask host to create it."}
                 }, player_id)
                 continue
            
            # Dispatch
            if msg_type == "JOIN":
                await JoinHandler.handle(message, session, player_id, session_manager)
            elif msg_type == "START_GAME":
                await StartGameHandler.handle(message, session, player_id, session_manager)
            elif msg_type == "INQUIRY":
                await InquiryHandler.handle(message, session, player_id, session_manager)
            elif msg_type == "CLAIM":
                await ClaimHandler.handle(message, session, player_id, session_manager)
            elif msg_type == "KILL_SESSION":
                await KillSessionHandler.handle(message, session, player_id, session_manager)
                break
            elif msg_type == "SIGNAL":
                await SignalHandler.handle(message, session, player_id, session_manager)
            elif msg_type == "RESTART_GAME":
                await RestartGameHandler.handle(message, session, player_id, session_manager)
            elif msg_type == "CHANGE_ROLE":
                await ChangeRoleHandler.handle(message, session, player_id, session_manager)
            elif msg_type == "CHAT":
                await ChatHandler.handle(message, session, player_id, session_manager)

    except WebSocketDisconnect:
        session_manager.connection_manager.disconnect(websocket, session_id, player_id)
    except Exception as e:
        logger.error(f"WebSocket Error: {e}")
        import traceback
        traceback.print_exc()

# Serve Frontend Static Files
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# Check if front-end dist exists
frontend_dist_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend", "dist")

if os.path.exists(frontend_dist_path):
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist_path, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        # Serve index.html for any route not matched by previous routes (SPA)
        # But ignore internal /ws routes
        if full_path.startswith("ws/"):
             return {"error": "Not found"}
        
        target_file = os.path.join(frontend_dist_path, full_path)
        if os.path.isfile(target_file):
            return FileResponse(target_file)
        
        return FileResponse(os.path.join(frontend_dist_path, "index.html"))
else:
    logger.warning(f"Frontend dist not found at {frontend_dist_path}. Static file serving disabled.")
