import { Awareness } from "y-protocols/awareness";
import type { CursorPosition, Point, RoomUser } from "@/lib/types";

let lastCursorUpdate = 0;
const CURSOR_THROTTLE_MS = 1000 / 30;

function setLocalCursor(
  awareness: Awareness,
  position: Point,
  user: RoomUser
): void {
  const now = Date.now();
  if (now - lastCursorUpdate < CURSOR_THROTTLE_MS) {
    return
  }
  lastCursorUpdate = now;

  awareness.setLocalState({
    cursor: { x: position.x, y: position.y },
    user: { id: user.id, name: user.name, color: user.color },
  });
}

function getRemoteCursors(awareness: Awareness): CursorPosition[] {
  const states = awareness.getStates();
  const localClientId = awareness.clientID;
  const seen = new Map<string, CursorPosition>();

  states.forEach((state, clientId) => {
    if (clientId === localClientId) {
      return;
    }
    const cursor = state["cursor"] as { x: number; y: number } | undefined;
    const user = state["user"] as
      | { id: string; name: string; color: string }
      | undefined;
    if (cursor == null || user == null) {
      return;
    }
    seen.set(user.id, {
      x: cursor.x,
      y: cursor.y,
      userId: user.id,
      color: user.color,
      name: user.name,
    });
  });

  return Array.from(seen.values());
}

export { setLocalCursor, getRemoteCursors };
