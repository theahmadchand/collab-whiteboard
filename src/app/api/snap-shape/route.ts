import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import type { Point, SnappedShape, Result } from "@/lib/types";

const client = new Anthropic();

type SnapRequest = {
  points: Point[];
};

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as SnapRequest;
  const { points } = body;

  if (points == null || points.length === 0) {
    const result: Result<SnappedShape> = {
      ok: false,
      error: "No points provided",
    };
    return NextResponse.json(result, { status: 400 });
  }

  const pointsStr = points
    .map((p) => `(${Math.round(p.x)},${Math.round(p.y)})`)
    .join(", ");

  const message = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are a shape recognition assistant. Given freehand stroke points, identify the intended shape and return clean geometry.

Points: ${pointsStr}

Respond with JSON only, no explanation:
{
  "type": "rectangle" | "circle" | "triangle" | "line" | "freehand",
  "points": [[x,y], ...]
}

For rectangle: 4 corner points in order.
For circle: center point + one edge point (2 points total).
For triangle: 3 vertex points.
For line: start and end points (2 points).
For freehand: return the original points simplified.`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== "text") {
    const result: Result<SnappedShape> = {
      ok: false,
      error: "Unexpected response from AI",
    };
    return NextResponse.json(result, { status: 500 });
  }

  try {
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (jsonMatch == null) {
      throw new Error("No JSON found");
    }
    const parsed = JSON.parse(jsonMatch[0]) as {
      type: SnappedShape["type"];
      points: [number, number][];
    };
    const snapped: SnappedShape = {
      type: parsed.type,
      points: parsed.points.map(([x, y]) => ({ x, y })),
    };
    const result: Result<SnappedShape> = { ok: true, data: snapped };
    return NextResponse.json(result);
  } catch {
    const result: Result<SnappedShape> = {
      ok: false,
      error: "Failed to parse AI response",
    };
    return NextResponse.json(result, { status: 500 });
  }
}
