"use client";

import type { CursorPosition } from "@/lib/types";

type CursorsProps = {
  cursors: CursorPosition[];
};

export default function Cursors(props: CursorsProps) {
  const { cursors } = props;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {cursors.map((cursor) => (
        <div
          key={cursor.userId}
          className="absolute flex items-start gap-1"
          style={{ left: cursor.x, top: cursor.y }}
        >
          <svg width="12" height="16" viewBox="0 0 12 16" fill="none">
            <path
              d="M0 0L0 13L3.5 9.5L6 14L7.5 13.5L5 8.5L9.5 8.5L0 0Z"
              fill={cursor.color}
            />
          </svg>
          <span
            className="text-xs text-white px-1.5 py-0.5 rounded whitespace-nowrap"
            style={{ backgroundColor: cursor.color }}
          >
            {cursor.name}
          </span>
        </div>
      ))}
    </div>
  );
}
