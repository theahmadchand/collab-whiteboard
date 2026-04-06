# Collab Whiteboard

Real-time collaborative whiteboard. Multiple users draw together live,
cursors sync in real time, works offline and syncs when reconnected,
AI snaps rough shapes to clean geometry.

## Stack

- Next.js 16 (App Router, TypeScript strict)
- Yjs — CRDT engine for conflict-free real-time sync
- PartyKit — WebSocket server (handles Yjs document sync)
- Canvas API — raw HTML5 canvas, no drawing library
- idb — IndexedDB wrapper for offline persistence
- next-pwa — Service Worker for offline support
- Anthropic SDK — AI shape snapping via Claude
- Tailwind CSS — styling only, no component libraries
- Vercel — deployment

## Project structure

src/
app/
page.tsx — landing: create or join a room
room/[roomId]/page.tsx — the whiteboard room
api/
snap-shape/route.ts — POST: sends stroke to Claude, returns snapped shape
components/
whiteboard/
Canvas.tsx — main canvas component
Toolbar.tsx — tool selector (pen, shapes, eraser, select)
Cursors.tsx — renders remote user cursors as overlays
index.ts — barrel export
lib/
yjs/
provider.ts — PartyKit Yjs WebSocket provider setup
awareness.ts — cursor presence via Yjs awareness
canvas/
renderer.ts — draws strokes from Yjs shared data onto canvas
events.ts — mouse/touch event handlers → stroke data
geometry.ts — shape snapping helpers (bbox, centroid, etc.)
offline/
store.ts — IndexedDB read/write via idb
sync.ts — replay offline queue when connection restored
types.ts — all shared types (no interfaces, only types)

## Coding rules — NEVER violate these

- TypeScript strict mode. Never use `any`. Never use `interface`, only `type`.
- No inline comments in code.
- Destructure inside the function body, never in the function signature.
- Prefer early returns over nested if/else.
- Handle null and undefined explicitly — no optional chaining shortcuts that hide errors.
- React: function components only. One component per file. Barrel exports via index.ts.
- Prefer immutability — never mutate arrays or objects in place.
- Use typed result patterns for functions that can fail: type Result<T> = { ok: true; data: T } | { ok: false; error: string }

## Key architecture decisions

1. Yjs is the source of truth for all strokes — not React state.
   Canvas renders from Yjs Y.Array, not from useState.
2. PartyKit syncs the Yjs document between all peers in a room.
3. Offline: when WebSocket disconnects, strokes still write to Yjs (local).
   idb snapshots Yjs state every 5s. On reconnect, Yjs merges CRDTs automatically.
4. Cursors use Yjs Awareness (ephemeral, not persisted) — position throttled to 30fps.
5. AI snap: on double-click after drawing a stroke, POST the points array to
   /api/snap-shape. Claude returns a snapped shape type + clean points.
   Replace the freehand stroke in Yjs with the snapped version.
6. Each room gets a UUID. Share the URL to invite collaborators.
