"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { createYjsRoom } from "@/lib/yjs/provider";
import { loadSnapshot } from "@/lib/offline/store";
import { startOfflineSync } from "@/lib/offline/sync";
import { Canvas, Toolbar } from "@/components/whiteboard";
import type { RoomUser } from "@/lib/types";
import type { Tool } from "@/lib/canvas/events";
import type { YjsRoom } from "@/lib/yjs/provider";

const USER_COLORS = [
  "#e63946", "#2a9d8f", "#e9c46a", "#f4a261",
  "#264653", "#6a4c93", "#1982c4", "#ff595e",
];

function randomColor(): string {
  return USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)];
}

export default function RoomPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const roomId = params["roomId"] as string;
  const nameParam = searchParams.get("name") ?? "Anonymous";

  const roomRef = useRef<YjsRoom | null>(null);
  const [room, setRoom] = useState<YjsRoom | null>(null);
  const [tool, setTool] = useState<Tool>("pen");
  const [user] = useState<RoomUser>(() => ({
    id: crypto.randomUUID(),
    name: nameParam,
    color: randomColor(),
  }));

  useEffect(() => {
    const yjsRoom = createYjsRoom(roomId);
    roomRef.current = yjsRoom;

    loadSnapshot(roomId, yjsRoom.doc).then(() => {
      setRoom(yjsRoom);
    });

    const stopSync = startOfflineSync(roomId, yjsRoom.doc, yjsRoom.provider);

    return () => {
      stopSync();
      yjsRoom.provider.destroy();
      yjsRoom.doc.destroy();
    };
  }, [roomId]);

  function handleCopyLink() {
    navigator.clipboard.writeText(window.location.href);
  }

  if (room == null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-sm text-gray-400">Connecting…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white overflow-hidden">
      <header className="flex items-center justify-between px-4 py-2 border-b border-gray-200 shrink-0">
        <span className="text-sm font-medium text-gray-700">
          {nameParam}
        </span>
        <button
          onClick={handleCopyLink}
          className="text-xs text-gray-500 hover:text-gray-900 border border-gray-200 rounded-lg px-3 py-1.5 hover:border-gray-400 transition-colors"
        >
          Copy invite link
        </button>
      </header>
      <div className="relative flex-1 overflow-hidden">
        <Canvas
          strokes={room.strokes}
          awareness={room.awareness}
          user={user}
          tool={tool}
        />
        <Toolbar tool={tool} onToolChange={setTool} />
      </div>
    </div>
  );
}
