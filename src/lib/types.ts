type Point = { x: number; y: number };

type Stroke = {
  id: string;
  points: Point[];
  color: string;
  width: number;
  userId: string;
  timestamp: number;
};

type SnappedShape = {
  type: "rectangle" | "circle" | "triangle" | "line" | "freehand";
  points: Point[];
};

type CursorPosition = {
  x: number;
  y: number;
  userId: string;
  color: string;
  name: string;
};

type RoomUser = {
  id: string;
  name: string;
  color: string;
};

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type { Point, Stroke, SnappedShape, CursorPosition, RoomUser, Result };
