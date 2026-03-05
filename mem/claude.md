# OpenMemory — Universal AI Memory Layer

## Project Overview

OpenMemory is an open-source, self-hosted universal memory server that allows ANY AI tool to read and write shared memory. It solves the problem of isolated memory across AI tools — when you tell Claude about your project, ChatGPT, Gemini, Copilot, OpenClaw, and any other LLM or coding agent can access that same context.

### The Problem

Every AI tool (ChatGPT, Claude, Gemini, Copilot, OpenClaw) has its own isolated memory. Nothing is shared. You tell one AI about your project, switch to another — it knows nothing. Your coding agent learns your preferences, but your other tools have no clue.

### The Solution

One memory graph that syncs across ALL your AI tools. You own your data. Privacy-first. MCP protocol compatible — any AI can plug in.

---

## Tech Stack

- **Runtime:** Node.js
- **Distribution:** Installable npm package (`npx` / `npm install -g`)
- **Protocol:** MCP (Model Context Protocol)
- **Storage:** SQLite with FTS5 (Full-Text Search)
- **Cross-device accessible**

---

## Architecture

```
┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│   Claude     │  │  ChatGPT    │  │   Gemini    │  │  Copilot    │
│  (MCP Client)│  │ (MCP Client)│  │ (MCP Client)│  │ (MCP Client)│
└──────┬───────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘
       │                 │                │                 │
       └─────────────────┼────────────────┼─────────────────┘
                         │                │
                  ┌──────▼────────────────▼──────┐
                  │     OpenMemory MCP Server     │
                  │      (Node.js + MCP SDK)      │
                  └──────────────┬────────────────┘
                                 │
                  ┌──────────────▼────────────────┐
                  │     SQLite + FTS5 Database     │
                  │    (Local / Cross-device)      │
                  └───────────────────────────────┘
```

---

## Package Structure

```
openmemory/
├── package.json
├── tsconfig.json
├── README.md
├── LICENSE
├── src/
│   ├── index.ts              # Entry point — starts MCP server
│   ├── server.ts             # MCP server setup and tool registration
│   ├── db/
│   │   ├── connection.ts     # SQLite connection and initialization
│   │   ├── schema.ts         # Database schema and FTS5 table setup
│   │   └── migrations.ts     # Schema versioning and migrations
│   ├── tools/
│   │   ├── save-memory.ts    # Save memory tool handler
│   │   ├── delete-memory.ts  # Delete memory tool handler
│   │   ├── list-memories.ts  # List all memories tool handler
│   │   ├── search-memory.ts  # Search by content text tool handler
│   │   └── search-by-date.ts # Search by date range tool handler
│   ├── types/
│   │   └── memory.ts         # TypeScript interfaces and types
│   └── utils/
│       ├── config.ts         # Configuration management
│       └── logger.ts         # Logging utility
├── tests/
│   ├── tools/
│   │   ├── save-memory.test.ts
│   │   ├── delete-memory.test.ts
│   │   ├── list-memories.test.ts
│   │   └── search-memory.test.ts
│   └── db/
│       └── connection.test.ts
└── data/
    └── openmemory.db         # SQLite database file (auto-created)
```

---

## Database Schema

### SQLite Tables

```sql
-- Main memories table
CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY,                -- UUID
  content TEXT NOT NULL,              -- The actual memory content
  source TEXT NOT NULL,               -- Which LLM/agent saved it (e.g., "claude", "chatgpt", "copilot")
  tags TEXT DEFAULT '',               -- Comma-separated tags for categorization
  metadata TEXT DEFAULT '{}',         -- JSON string for additional metadata
  created_at DATETIME DEFAULT (datetime('now')),
  updated_at DATETIME DEFAULT (datetime('now'))
);

-- FTS5 virtual table for full-text search
CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(
  content,
  source,
  tags,
  content=memories,
  content_rowid=rowid
);

-- Triggers to keep FTS5 in sync
CREATE TRIGGER memories_ai AFTER INSERT ON memories BEGIN
  INSERT INTO memories_fts(rowid, content, source, tags)
  VALUES (new.rowid, new.content, new.source, new.tags);
END;

CREATE TRIGGER memories_ad AFTER DELETE ON memories BEGIN
  INSERT INTO memories_fts(memories_fts, rowid, content, source, tags)
  VALUES ('delete', old.rowid, old.content, old.source, old.tags);
END;

CREATE TRIGGER memories_au AFTER UPDATE ON memories BEGIN
  INSERT INTO memories_fts(memories_fts, rowid, content, source, tags)
  VALUES ('delete', old.rowid, old.content, old.source, old.tags);
  INSERT INTO memories_fts(rowid, content, source, tags)
  VALUES (new.rowid, new.content, new.source, new.tags);
END;
```

---

## MCP Tools Specification

### 1. `save_memory`

Save a new memory entry.

**Input Schema:**
```json
{
  "type": "object",
  "properties": {
    "content": {
      "type": "string",
      "description": "The memory content to save"
    },
    "source": {
      "type": "string",
      "description": "The LLM or agent saving this memory (e.g., claude, chatgpt, copilot, cursor)"
    },
    "tags": {
      "type": "string",
      "description": "Optional comma-separated tags (e.g., 'project, preference, fact')"
    },
    "metadata": {
      "type": "string",
      "description": "Optional JSON string for additional metadata"
    }
  },
  "required": ["content", "source"]
}
```

**Behavior:**
- Generates a UUID for the memory
- Stores content, source, tags, and metadata in SQLite
- Automatically indexes in FTS5 for search
- Returns the saved memory object with its ID

---

### 2. `delete_memory`

Delete a memory by its ID.

**Input Schema:**
```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "string",
      "description": "The UUID of the memory to delete"
    }
  },
  "required": ["id"]
}
```

**Behavior:**
- Deletes the memory from SQLite (FTS5 auto-syncs via trigger)
- Returns confirmation or error if not found

---

### 3. `list_memories`

List all available memories with optional pagination.

**Input Schema:**
```json
{
  "type": "object",
  "properties": {
    "page": {
      "type": "number",
      "description": "Page number (default: 1)"
    },
    "limit": {
      "type": "number",
      "description": "Number of memories per page (default: 20, max: 100)"
    },
    "source": {
      "type": "string",
      "description": "Optional filter by source LLM/agent"
    }
  }
}
```

**Behavior:**
- Returns paginated list of all memories
- Optionally filter by source (which LLM saved it)
- Sorted by most recent first (created_at DESC)
- Returns total count for pagination

---

### 4. `search_memory`

Search memories by content text using FTS5 full-text search.

**Input Schema:**
```json
{
  "type": "object",
  "properties": {
    "query": {
      "type": "string",
      "description": "Text to search for in memory content"
    },
    "source": {
      "type": "string",
      "description": "Optional filter by source LLM/agent"
    },
    "limit": {
      "type": "number",
      "description": "Max results to return (default: 10)"
    }
  },
  "required": ["query"]
}
```

**Behavior:**
- Uses FTS5 MATCH for fast full-text search
- Supports FTS5 query syntax (AND, OR, NOT, phrase matching)
- Ranks results by relevance
- Optionally filter by source

---

### 5. `search_by_date`

Search memories within a date range.

**Input Schema:**
```json
{
  "type": "object",
  "properties": {
    "start_date": {
      "type": "string",
      "description": "Start date in ISO format (e.g., '2025-01-01')"
    },
    "end_date": {
      "type": "string",
      "description": "End date in ISO format (e.g., '2025-12-31')"
    },
    "source": {
      "type": "string",
      "description": "Optional filter by source LLM/agent"
    },
    "limit": {
      "type": "number",
      "description": "Max results to return (default: 20)"
    }
  },
  "required": ["start_date", "end_date"]
}
```

**Behavior:**
- Filters memories by created_at within the date range
- Optionally filter by source
- Sorted by most recent first

---

## NPM Package Setup

### package.json

```json
{
  "name": "openmemory-mcp",
  "version": "1.0.0",
  "description": "Universal AI Memory Layer — MCP server that shares memory across all your AI tools",
  "main": "dist/index.js",
  "bin": {
    "openmemory": "./dist/index.js"
  },
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "dev": "ts-node src/index.ts",
    "test": "jest"
  },
  "keywords": ["mcp", "ai", "memory", "llm", "claude", "chatgpt", "universal-memory"],
  "license": "MIT"
}
```

### Key Dependencies

- `@modelcontextprotocol/sdk` — MCP server SDK
- `better-sqlite3` — SQLite3 binding for Node.js (synchronous, fast)
- `uuid` — For generating memory IDs
- `typescript` — Type safety

---

## Installation & Usage

### Install globally

```bash
npm install -g openmemory-mcp
```

### Run the MCP server

```bash
openmemory
```

### Configure in Claude Desktop (or any MCP client)

Add to your MCP client config (e.g., `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "openmemory": {
      "command": "openmemory",
      "args": []
    }
  }
}
```

### Configure in other MCP-compatible tools

The same config pattern applies for any MCP-compatible LLM client or coding agent — just point it to the `openmemory` command.

---

## Cross-Device Access

The SQLite database file is stored locally at:

- **Default path:** `~/.openmemory/openmemory.db`
- **Custom path:** Set via `OPENMEMORY_DB_PATH` environment variable

For cross-device sync, users can place the database file in a synced folder:

```bash
# Example: Sync via Dropbox
export OPENMEMORY_DB_PATH="~/Dropbox/openmemory/openmemory.db"

# Example: Sync via iCloud
export OPENMEMORY_DB_PATH="~/Library/Mobile Documents/com~apple~CloudDocs/openmemory/openmemory.db"

# Example: Sync via Google Drive
export OPENMEMORY_DB_PATH="~/Google Drive/openmemory/openmemory.db"
```

---

## Privacy & Data Ownership

- All data stored locally on your machine
- No cloud services, no telemetry, no tracking
- You control what each AI tool can access
- SQLite database is a single file — easy to backup, move, or delete
- Open source — audit the code yourself

---

## Development Instructions

### Step-by-step build order:

1. **Initialize the project** — `npm init`, install dependencies, set up TypeScript config
2. **Set up SQLite** — Create `db/connection.ts` and `db/schema.ts` with tables and FTS5
3. **Define types** — Create `types/memory.ts` with TypeScript interfaces
4. **Build MCP server** — Create `server.ts` using `@modelcontextprotocol/sdk`
5. **Implement tools one by one:**
   - `save_memory` — Insert into SQLite + FTS5
   - `delete_memory` — Delete by UUID
   - `list_memories` — Paginated SELECT query
   - `search_memory` — FTS5 MATCH query
   - `search_by_date` — Date range WHERE clause
6. **Create entry point** — `index.ts` that initializes DB and starts MCP server
7. **Add bin config** — Make it runnable via `npx openmemory-mcp`
8. **Write tests** — Unit tests for each tool and DB operations
9. **Build and publish** — Compile TypeScript, publish to npm

### Key implementation notes:

- Use `better-sqlite3` (synchronous API, no callback hell)
- All tool handlers should be async-compatible for MCP SDK
- Use UUID v4 for memory IDs
- FTS5 triggers handle search index automatically
- Database auto-creates on first run if it doesn't exist
- Graceful error handling — never crash the MCP server
- All dates stored in ISO 8601 format in UTC