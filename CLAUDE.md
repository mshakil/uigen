# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

UIGen is an AI-powered React component generator with live preview. Users describe components in natural language, Claude generates them via the Vercel AI SDK, and components render instantly in a browser preview using Babel standalone for runtime JSX compilation.

## Setup & Commands

```bash
npm run setup        # First-time: install deps, generate Prisma client, run migrations
npm run dev          # Start dev server (Turbopack)
npm run build        # Production build
npm run lint         # ESLint
npm run test         # Vitest unit/component tests
npm run db:reset     # Force-reset SQLite database (destructive)
```

`ANTHROPIC_API_KEY` in `.env` is optional — without it, the app falls back to a `MockLanguageModel` that returns static multi-step component creation flows.

## Architecture

### Request Flow (Component Generation)

1. User submits prompt → `POST /api/chat` (`src/app/api/chat/route.ts`)
2. Server reconstructs `VirtualFileSystem` from serialized project data
3. Vercel AI SDK streams Claude's response with two tools: `str_replace_editor` and `file_manager`
4. Claude calls `str_replace_editor` to create/edit files in the `VirtualFileSystem`
5. Serialized file state returns in the stream → `FileSystemContext` updates client-side
6. `PreviewFrame` re-renders `App.jsx` by compiling it with Babel standalone in the browser
7. On completion, project saved to DB (authenticated users only)

### Key Abstractions

**`VirtualFileSystem`** (`src/lib/file-system.ts`) — The core of the app. An in-memory Map-based file tree. No files are ever written to disk during generation. Supports create/read/update/delete/serialize operations. The serialized form (`FileNode[]`) is what gets stored in the DB and sent over the wire.

**`getLanguageModel()`** (`src/lib/provider.ts`) — Returns real `@ai-sdk/anthropic` Claude Haiku 4.5 when `ANTHROPIC_API_KEY` is set, otherwise returns `MockLanguageModel`. All callers go through this function.

**Contexts** (`src/lib/contexts/`) — Two client-side React contexts:
- `FileSystemContext`: holds the virtual FS state and selected file
- `ChatContext`: holds messages and manages the streaming AI conversation

**Server Actions** (`src/actions/`) — All auth (JWT via `jose`, passwords via `bcrypt`) and DB operations (Prisma + SQLite). Never called from API routes — only from client components and server components.

### AI Integration Details

- System prompt is in `src/lib/prompts/generation.tsx` with Anthropic ephemeral cache control to reduce token costs on repeated requests
- Max tokens: 10,000 per request; max duration: 120 seconds
- Tool definitions are in `src/lib/tools/str-replace.ts` and `src/lib/tools/file-manager.ts`

### Auth

JWT sessions (7-day, HttpOnly cookies) managed in `src/lib/auth.ts`. `middleware.ts` protects `/[projectId]` routes. Users can work anonymously; anonymous work is tracked in `localStorage` via `src/lib/anon-work-tracker.ts` and can be associated with an account on sign-up.

## Tech Stack Notes

- **Next.js 15 App Router** with React 19 — use server components and server actions by default
- **Tailwind CSS v4** — config is in `postcss.config.mjs` and `components.json` (shadcn/ui, neutral base, Lucide icons)
- **Prisma + SQLite** — schema in `prisma/schema.prisma`; after schema changes run `npm run db:reset`
- **Monaco Editor** (`@monaco-editor/react`) — used for the code view panel
- **`react-resizable-panels`** — powers the draggable split between chat and preview panels
- Path aliases: `@/*` → `src/*`

## Testing

Vitest config is in `vitest.config.mts`. Two projects are defined:
- `jsdom` — default environment for all component and context tests (`src/**`)
- `node` — used for tests that exercise server-only code (e.g. `src/lib/__tests__/auth.test.ts`)

To add a test file that requires the Node environment, add it to the `include` list of the `node` project and to the `exclude` list of the `jsdom` project in `vitest.config.mts`. Do not use per-file `// @vitest-environment` annotations.

## Code Style

- Do not add comments unless the code is genuinely complex or the intent is non-obvious.
