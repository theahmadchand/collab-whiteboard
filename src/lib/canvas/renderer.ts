import type { Stroke } from "@/lib/types";

function renderStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[]
): void {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const stroke of strokes) {
    drawStroke(ctx, stroke);
  }
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke): void {
  const { points, color, width } = stroke;
  if (points.length === 0) {
    return;
  }
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const point = points[i];
    ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
}

export { renderStrokes, drawStroke };
