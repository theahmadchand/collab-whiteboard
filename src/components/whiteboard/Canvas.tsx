"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type * as Y from "yjs";
import { Awareness } from "y-protocols/awareness";
import type { Stroke, RoomUser, CursorPosition, SnappedShape, Result } from "@/lib/types";
import { renderStrokes } from "@/lib/canvas/renderer";
import { startStroke, continueStroke } from "@/lib/canvas/events";
import type { Tool, ActiveStroke } from "@/lib/canvas/events";
import { setLocalCursor, getRemoteCursors } from "@/lib/yjs/awareness";
import Cursors from "./Cursors";

type CanvasProps = {
  strokes: Y.Array<Stroke>;
  awareness: Awareness;
  user: RoomUser;
  tool: Tool;
};

export default function Canvas(props: CanvasProps) {
  const { strokes, awareness, user, tool } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeStrokeRef = useRef<ActiveStroke | null>(null);
  const lastTapRef = useRef<number>(0);
  const [remoteCursors, setRemoteCursors] = useState<CursorPosition[]>([]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas == null) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (ctx == null) {
      return;
    }
    renderStrokes(ctx, strokes.toArray());
  }, [strokes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas == null) {
      return;
    }

    function resizeCanvas() {
      if (canvas == null) {
        return;
      }
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      redraw();
    }

    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
    resizeCanvas();

    return () => observer.disconnect();
  }, [redraw]);

  useEffect(() => {
    strokes.observe(redraw);
    return () => strokes.unobserve(redraw);
  }, [strokes, redraw]);

  useEffect(() => {
    function handleAwarenessChange() {
      setRemoteCursors(getRemoteCursors(awareness));
    }
    awareness.on("change", handleAwarenessChange);
    return () => awareness.off("change", handleAwarenessChange);
  }, [awareness]);

  async function snapLastStroke(strokeId: string) {
    const all = strokes.toArray();
    const idx = all.findIndex((s) => s.id === strokeId);
    if (idx === -1) {
      return;
    }
    const stroke = all[idx];
    const res = await fetch("/api/snap-shape", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: stroke.points }),
    });
    if (!res.ok) {
      return;
    }
    let result: Result<SnappedShape>;
    try {
      result = (await res.json()) as Result<SnappedShape>;
    } catch {
      return;
    }
    if (!result.ok) {
      return;
    }
    const snapped: Stroke = { ...stroke, points: result.data.points };
    strokes.delete(idx, 1);
    strokes.insert(idx, [snapped]);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (canvas == null) {
      return;
    }
    const now = Date.now();
    const isDoubleTap = now - lastTapRef.current < 300;
    lastTapRef.current = now;

    if (isDoubleTap && activeStrokeRef.current == null) {
      const all = strokes.toArray();
      const last = all[all.length - 1];
      if (last != null && last.userId === user.id) {
        snapLastStroke(last.id);
      }
      return;
    }

    canvas.setPointerCapture(e.pointerId);
    const active = startStroke(e.nativeEvent, canvas, strokes, user, tool);
    activeStrokeRef.current = active;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (canvas == null) {
      return;
    }
    setLocalCursor(awareness, { x: e.clientX, y: e.clientY }, user);

    if (activeStrokeRef.current == null) {
      return;
    }
    const updated = continueStroke(
      e.nativeEvent,
      canvas,
      strokes,
      activeStrokeRef.current
    );
    activeStrokeRef.current = updated;
  }

  function handlePointerUp() {
    activeStrokeRef.current = null;
  }

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="w-full h-full touch-none"
        style={{ cursor: tool === "eraser" ? "cell" : tool === "select" ? "default" : "crosshair" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
      <Cursors cursors={remoteCursors} />
    </div>
  );
}
