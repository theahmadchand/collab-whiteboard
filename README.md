# Collab Whiteboard

A real-time collaborative whiteboard where multiple users draw together simultaneously in the browser. Every stroke appears on every connected screen within milliseconds. Users see each other's live cursors. The app works offline and silently re-syncs when the connection is restored. As a bonus feature, double-tapping any freehand stroke sends it to Claude AI, which snaps it to clean geometry.

---

## Table of Contents

- [What It Does](#what-it-does)
- [Architecture](#architecture)
- [Package Reference](#package-reference)
- [File Reference](#file-reference)
- [Environment Variables](#environment-variables)
- [Running Locally](#running-locally)

---

## What It Does

1. Open the app at `/`. Enter your name.
2. Click **Create room** — a UUID room is generated and you land at `/room/<uuid>?name=yourname`.
3. Share the URL with others. Anyone who opens it joins the same room instantly.
4. Draw freely with pen, eraser, or select tool. Everyone sees strokes in real time. Everyone's cursor is visible with their name.
5. Double-tap/click after finishing a freehand stroke — it is sent to Claude AI and snapped to the nearest clean shape (rectangle, circle, triangle, or line).
6. Close the tab, go offline, come back — your strokes are still there, loaded from IndexedDB.

---

## Architecture

The architecture has three distinct layers running in parallel:

```
Browser                         Edge / Server
─────────────────────────────   ──────────────────────────────
React UI
  ├─ Canvas (HTML5 Canvas API)
  ├─ Toolbar
  └─ Cursors overlay
                                PartyKit WebSocket server
Yjs CRDT document ◄───────────► (y-partykit onConnect)
  ├─ Y.Array<Stroke>
  └─ Awareness (cursor presence)

IndexedDB (idb)                 Next.js API Route
  └─ snapshot every 5s          └─ /api/snap-shape
                                     └─ Anthropic Claude
```

### Yjs is the single source of truth

React state holds almost nothing meaningful. The canvas does not re-render from `useState`. Instead:

- All strokes live in a `Y.Array<Stroke>` inside a `Y.Doc`.
- The canvas subscribes to `strokes.observe(redraw)` — whenever Yjs mutates the array (locally or from a remote peer), the canvas redraws.
- PartyKit automatically syncs the `Y.Doc` across all connected clients over WebSocket.
- Because Yjs uses CRDTs (Conflict-free Replicated Data Types), two users drawing simultaneously never conflict — both sets of strokes merge deterministically without any server arbitration logic.

### Cursor presence (ephemeral)

Cursors use Yjs Awareness, which is a separate channel from the document itself. Awareness state is ephemeral — it is never persisted. Each client broadcasts its cursor `{x, y}` and user metadata `{id, name, color}` at up to 30 fps. When a client disconnects, their cursor disappears automatically.

### Offline support

When the WebSocket is down, strokes still write to the local `Y.Doc` normally. IndexedDB snapshots the full Yjs state every 5 seconds. On reload while offline, the snapshot is loaded first so nothing is lost. When the connection comes back, Yjs merges the local and server states automatically using CRDT merge — no custom conflict resolution is needed.

### AI shape snapping

On double-tap, the last stroke's `Point[]` array is POSTed to `/api/snap-shape`. The route sends the points to Claude with a prompt asking it to identify the intended shape and return clean geometry as JSON. The original freehand stroke in `Y.Array` is replaced with the snapped version, which syncs to all peers immediately.

---

## Package Reference

### Runtime dependencies

| Package | Purpose |
|---|---|
| `next@16` | React framework. Provides the App Router, API routes, SSR, and the build pipeline. The whole app is structured around its file-based routing. |
| `react@19` / `react-dom@19` | UI rendering. Used for component wrappers, tool selection state, and cursor overlay state. Actual drawing goes through the Canvas API, not React. |
| `yjs` | The CRDT engine. Provides `Y.Doc`, `Y.Array`, and merge algorithms. Every stroke is stored in a `Y.Array<Stroke>`. Simultaneous edits from multiple clients are reconciled without conflicts. |
| `y-partykit` | Connects a Yjs document to a PartyKit WebSocket server. Acts as the network transport layer for Yjs sync. Also exposes the `Awareness` instance used for cursor presence. |
| `y-protocols` | Low-level Yjs protocol types. Provides the `Awareness` class that `y-partykit` builds on. Used for type annotations in `awareness.ts` and `provider.ts`. |
| `partykit` | The WebSocket server runtime. Runs `src/party/server.ts` as a persistent edge process that brokers Yjs sync messages between all clients in a room. |
| `@anthropic-ai/sdk` | Official Anthropic SDK. Used in `/api/snap-shape` to call Claude with stroke points and receive a snapped shape back as JSON. |
| `idb` | Thin Promise-based wrapper around the browser IndexedDB API. Used in `offline/store.ts` to save and load Yjs document snapshots. |
| `next-pwa` | Adds a Service Worker to the Next.js app for PWA and offline support. Intercepts network requests and serves cached assets when offline. |
| `tailwindcss@4` | Utility-first CSS. Used for layout and cosmetic styling only. No component libraries are used anywhere. |

---

## File Reference

### Application routes — `src/app/`

#### `src/app/layout.tsx`
The root HTML shell. Sets up the Geist font family, global CSS, and the `<body>` wrapper. Wraps every page in the app.

#### `src/app/globals.css`
Global CSS reset and Tailwind base layer imports.

#### `src/app/page.tsx`
The landing page at `/`. Two flows:
- **Create room** — generates a UUID with `crypto.randomUUID()`, navigates to `/room/<uuid>?name=<name>`.
- **Join room** — parses a pasted URL or raw room ID, navigates to `/room/<id>?name=<name>`.

The user's name is passed as a `?name=` query parameter to the room.

#### `src/app/room/[roomId]/page.tsx`
The main whiteboard room at `/room/<uuid>`. This is a client component that:
- Reads `roomId` from the dynamic URL segment and `name` from the query string.
- Assigns the user a random color and a UUID on first render (stable across re-renders via `useState` initializer).
- Calls `createYjsRoom` to initialize the Yjs document and WebSocket provider.
- Loads any offline IndexedDB snapshot before showing the canvas.
- Starts the 5-second offline sync interval.
- Renders `Canvas`, `Toolbar`, and a header with a "Copy invite link" button.
- Destroys the provider and doc on unmount to clean up WebSocket connections.

#### `src/app/api/snap-shape/route.ts`
The AI snap API endpoint (`POST /api/snap-shape`).
- Receives `{ points: Point[] }` in the request body.
- Builds a prompt describing the stroke geometry and sends it to `claude-haiku-4-5`.
- Parses the JSON shape response from Claude.
- Returns `Result<SnappedShape>` — either `{ ok: true, data: SnappedShape }` or `{ ok: false, error: string }`.

---

### Components — `src/components/whiteboard/`

#### `src/components/whiteboard/Canvas.tsx`
The core drawing component. Owns the `<canvas>` element and all interaction logic:
- Resizes the canvas to match its CSS layout size using `ResizeObserver`.
- Subscribes to `strokes.observe(redraw)` — redraws whenever Yjs data changes locally or from a remote peer.
- Listens to Awareness `change` events to update the displayed remote cursors.
- `pointerdown` → calls `startStroke`, pushes a new stroke to `Y.Array`.
- `pointermove` → calls `continueStroke`, replaces the active stroke in `Y.Array` with updated points. Also broadcasts cursor position via `setLocalCursor`.
- `pointerup` / `pointerleave` → clears the active stroke ref.
- Double-tap (two pointerdowns within 300ms) → calls `snapLastStroke`, which POSTs to `/api/snap-shape` and replaces the stroke in `Y.Array`.
- Renders `<Cursors>` as an absolute overlay on top of the canvas.

#### `src/components/whiteboard/Toolbar.tsx`
A floating pill toolbar at the top center of the canvas. Shows three buttons: **Pen**, **Eraser**, **Select**. Stateless — receives the active `Tool` and an `onToolChange` callback from the room page.

#### `src/components/whiteboard/Cursors.tsx`
A `pointer-events: none` overlay that renders a small SVG cursor and name label for each remote user. Positioned absolutely over the canvas. Receives a `CursorPosition[]` array from `Canvas.tsx`.

#### `src/components/whiteboard/index.ts`
Barrel export. Re-exports `Canvas`, `Toolbar`, and `Cursors` so the room page can import from a single path.

---

### Canvas library — `src/lib/canvas/`

#### `src/lib/canvas/renderer.ts`
Pure drawing functions with no side effects outside the canvas context.
- `renderStrokes(ctx, strokes)` — clears the canvas, then iterates and draws every stroke.
- `drawStroke(ctx, stroke)` — draws a single stroke as a polyline using `beginPath` / `lineTo` / `stroke` with rounded caps and joins.

#### `src/lib/canvas/events.ts`
Converts pointer events into Yjs mutations.
- `startStroke` — creates a new `Stroke` object with tool-appropriate color (white for eraser) and width, pushes it into the `Y.Array`.
- `continueStroke` — finds the active stroke by ID in the array, replaces it with a copy containing the new point appended.
- `getCanvasPoint` — converts a `MouseEvent` or `TouchEvent` into a canvas-relative `Point`, accounting for CSS scaling.
- Exports the `Tool` (`"pen" | "eraser" | "select"`) and `ActiveStroke` types.

#### `src/lib/canvas/geometry.ts`
Pure geometric utility functions:
- `getBoundingBox(points)` — returns `{ x, y, width, height }` of the min/max extents.
- `getCentroid(points)` — returns the average `{x, y}` of all points.
- `getPathLength(points)` — returns the total Euclidean length of the polyline.

---

### Yjs layer — `src/lib/yjs/`

#### `src/lib/yjs/provider.ts`
Creates the Yjs room. Instantiates a `Y.Doc`, creates a `YPartyKitProvider` connected to the configured PartyKit host, retrieves the shared `strokes` array and `awareness` object, and returns them together as a `YjsRoom`. The `NEXT_PUBLIC_PARTYKIT_HOST` env var controls the server address (defaults to `localhost:1999`).

Exports:
- `createYjsRoom(roomId)` → `YjsRoom`
- `YjsRoom` type: `{ doc, provider, strokes, awareness }`

#### `src/lib/yjs/awareness.ts`
Two functions wrapping Yjs Awareness:
- `setLocalCursor(awareness, position, user)` — throttled to 30 fps, broadcasts the local user's cursor position and identity (`id`, `name`, `color`) to all peers.
- `getRemoteCursors(awareness)` — reads all remote awareness states, deduplicates by `userId` using a `Map` (handles the edge case where a user has multiple awareness entries after a reconnect), and returns a `CursorPosition[]`.

---

### Offline layer — `src/lib/offline/`

#### `src/lib/offline/store.ts`
IndexedDB interface via `idb`.
- `saveSnapshot(roomId, doc)` — encodes the full Yjs document state as a `Uint8Array` with `Y.encodeStateAsUpdate` and writes it to IndexedDB under the room ID key.
- `loadSnapshot(roomId, doc)` — reads the snapshot from IndexedDB and applies it to the doc with `Y.applyUpdate`. Returns `true` if a snapshot was found, `false` otherwise.

#### `src/lib/offline/sync.ts`
`startOfflineSync(roomId, doc, provider)` wires two things:
1. A `setInterval` that calls `saveSnapshot` every 5 seconds.
2. A listener on the provider's `sync` event that saves a snapshot whenever a WebSocket connection is (re-)established.

Returns a cleanup function that clears the interval and removes the event listener. Called on mount in the room page and cleaned up on unmount.

---

### Shared types — `src/lib/types.ts`

All shared TypeScript types. No interfaces — only `type` aliases.

| Type | Shape | Purpose |
|---|---|---|
| `Point` | `{ x: number; y: number }` | A 2D coordinate |
| `Stroke` | `{ id, points, color, width, userId, timestamp }` | A complete drawn stroke stored in Yjs |
| `SnappedShape` | `{ type, points }` | The AI snap result — shape type plus clean geometry |
| `CursorPosition` | `{ x, y, userId, color, name }` | A remote user's cursor position for rendering |
| `RoomUser` | `{ id, name, color }` | The local user's identity |
| `Result<T>` | `{ ok: true; data: T } \| { ok: false; error: string }` | Typed discriminated union for fallible operations |

---

### PartyKit server — `src/party/`

#### `src/party/server.ts`
The WebSocket server that runs on PartyKit's edge infrastructure. Extremely minimal — it delegates all Yjs sync logic to `y-partykit`'s `onConnect` helper. The `persist: { mode: "snapshot" }` option tells PartyKit to persist the Yjs document server-side so late joiners receive full history. `onMessage` and `onClose` are no-ops because `y-partykit` handles those internally.

---

### Config files

#### `next.config.ts`
- `output: "standalone"` — produces a self-contained build for Docker or serverless deployment.
- Passes `NEXT_PUBLIC_PARTYKIT_HOST` through to the browser bundle.

#### `partykit.json`
Tells the PartyKit CLI where to find the server entry point (`src/party/server.ts`) and sets the Workers compatibility date.

#### `tsconfig.json`
TypeScript strict mode enabled. Sets up the `@/*` path alias pointing to `src/`. Uses `bundler` module resolution as required by Next.js 13+.

---

## Environment Variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_PARTYKIT_HOST` | No | `localhost:1999` | Address of the PartyKit WebSocket server. Set to your deployed PartyKit URL in production. |
| `ANTHROPIC_API_KEY` | Yes (for AI snap) | — | Anthropic API key. Used by `/api/snap-shape` to call Claude. Without it, double-tap snap silently fails. |

---

## Running Locally

```bash
# Install dependencies
pnpm install

# Start the Next.js dev server (port 3000)
pnpm dev

# In a separate terminal, start the PartyKit server (port 1999)
pnpm partykit dev
```

Open `http://localhost:3000`. Create a room in one tab, open the same URL in another tab — both canvases will sync in real time.
