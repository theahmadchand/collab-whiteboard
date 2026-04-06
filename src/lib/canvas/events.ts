import type * as Y from "yjs";
import type { Point, Stroke, RoomUser } from "@/lib/types";

type Tool = "pen" | "eraser" | "select";

type ActiveStroke = {
  id: string;
  points: Point[];
};

function getCanvasPoint(
  e: MouseEvent | TouchEvent,
  canvas: HTMLCanvasElement
): Point {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  if (e instanceof MouseEvent) {
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }
  const touch = e.touches[0];
  return {
    x: (touch.clientX - rect.left) * scaleX,
    y: (touch.clientY - rect.top) * scaleY,
  };
}

function startStroke(
  e: MouseEvent | TouchEvent,
  canvas: HTMLCanvasElement,
  strokes: Y.Array<Stroke>,
  user: RoomUser,
  tool: Tool
): ActiveStroke | null {
  if (tool === "select") {
    return null;
  }
  const point = getCanvasPoint(e, canvas);
  const id = crypto.randomUUID();
  const color = tool === "eraser" ? "#ffffff" : user.color;
  const width = tool === "eraser" ? 20 : 3;
  const stroke: Stroke = {
    id,
    points: [point],
    color,
    width,
    userId: user.id,
    timestamp: Date.now(),
  };
  strokes.push([stroke]);
  return { id, points: [point] };
}

function continueStroke(
  e: MouseEvent | TouchEvent,
  canvas: HTMLCanvasElement,
  strokes: Y.Array<Stroke>,
  active: ActiveStroke
): ActiveStroke {
  const point = getCanvasPoint(e, canvas);
  const newPoints = [...active.points, point];
  const idx = strokes
    .toArray()
    .findIndex((s) => s.id === active.id);
  if (idx !== -1) {
    const existing = strokes.get(idx);
    const updated: Stroke = { ...existing, points: newPoints };
    strokes.delete(idx, 1);
    strokes.insert(idx, [updated]);
  }
  return { ...active, points: newPoints };
}

export { startStroke, continueStroke, getCanvasPoint };
export type { Tool, ActiveStroke };
