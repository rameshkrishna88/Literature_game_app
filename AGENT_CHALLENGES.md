# 🤖 Agent-Human Collaboration Challenges

This document outlines the specific challenges and "meta-hurdles" encountered while building **Literature Live** using an AI Agent (Antigravity). These insights are valuable for understanding the current limits and best practices of Agent-centric development.

---

## 🧠 1. Context & State Management

### **The Challenge**
As the codebase grew, maintaining a mapping of every WebSocket event, backend handler, and frontend component became complex. Agents occasionally lose track of small utility logic (like how a rank is mapped) when switching between deep backend logic and styling.

### **The Resolution**
- **Living Documentation**: We used `Agent.MD` and `WIKI.md` as "external brains" to store the core game rules. This ensured the Agent didn't accidentally include "8s" in a new feature or forget the team alternation logic.
- **Granular Tasking**: Breaking requests into specific "force kill" or "move buttons" tasks prevented the Agent from being overwhelmed by the total project state.

---

## 🛠️ 2. Environment-Specific Paradoxes

### **The Challenge**
Agents often default to "universal" code, but execution environments (Windows PowerShell vs. Linux Bash) have incompatible quirks. For example, using modern Emojis in terminal outputs caused the PowerShell parser to crash with a `TerminatorExpectedAtEndOfString` error.

### **The Resolution**
- **Fallback Logic**: The Agent had to rewrite its own automation scripts to favor ASCII labels (`[CLEANUP]`) over Emojis (`🧹`) when it realized the local environment was Windows-based.
- **Proactive Verification**: The Agent learned to check the process list after a `taskkill` rather than just assuming the command succeeded, as Windows PIDs can be stubborn.

---

## ⚡ 3. The "Instruction Gap" in Complex Logic

### **The Challenge**
Translating a game like Literature—which has subtle "gotchas" like "you must have a card of the same half-suit to ask"—requires 100% precision. A minor oversight in the `is_valid_inquiry` logic could break the entire strategic balance.

### **The Resolution**
- **Test-Driven Refinement**: When the Agent implemented the backend, it also created `simulation_bot.py`. This allowed the Agent to "self-correct" by running simulated games and seeing where the logic failed before a human ever saw the UI.
- **Iterative UI Polishing**: Visual issues (like the "1" instead of "10" on a card) are hard for an LLM to "see" without being told. The human partner's role in spotting these "UI Hallucinations" was critical to the final polish.

---

## 🔌 4. Async & Execution Persistence

### **The Challenge**
The Agent runs in discrete turns. Long-running processes (like `uvicorn` or `npm run dev`) sometimes become "zombies" if the Agent's shell session gets refreshed or if it tries to restart services without clearing existing PIDs.

### **The Resolution**
- **PowerShell Window Decoupling**: We used `Start-Process powershell -NoExit` to launch services in separate windows. This kept the backend/frontend alive even when the Agent finished its current turn, preventing the "Is the backend running?" uncertainty.
- **Strict Process Hygiene**: Implementing a "Force Kill" command that targets PIDs across the entire process tree (`/T` flag in Windows) became a standard protocol.

---

## 🤝 5. Shared Mental Model

### **The Challenge**
Ensuring the human and the Agent share the same "vision" for the UI layout (e.g., "Top Center" vs "Sticky Header").

### **The Resolution**
- **Component Outlining**: Before writing code, the Agent would `view_file` the entire structure to "orient" itself to the current layout.
- **Incremental Refinement**: Instead of rewriting the entire `App.jsx`, we used targeted `replace_file_content` to move specific pieces, minimizing the risk of breaking unrelated layout logic.
