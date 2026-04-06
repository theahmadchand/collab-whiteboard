"use client";

import type { Tool } from "@/lib/canvas/events";

type ToolbarProps = {
  tool: Tool;
  onToolChange: (tool: Tool) => void;
};

const TOOLS: { value: Tool; label: string }[] = [
  { value: "pen", label: "Pen" },
  { value: "eraser", label: "Eraser" },
  { value: "select", label: "Select" },
];

export default function Toolbar(props: ToolbarProps) {
  const { tool, onToolChange } = props;

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-1 bg-white border border-gray-200 rounded-xl shadow-sm p-1">
      {TOOLS.map((t) => (
        <button
          key={t.value}
          onClick={() => onToolChange(t.value)}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tool === t.value
              ? "bg-gray-900 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
