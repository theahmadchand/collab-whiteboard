"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [joinInput, setJoinInput] = useState("");

  function handleCreateRoom() {
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      return;
    }
    const roomId = crypto.randomUUID();
    router.push(`/room/${roomId}?name=${encodeURIComponent(trimmedName)}`);
  }

  function handleJoinRoom() {
    const trimmedInput = joinInput.trim();
    if (trimmedInput.length === 0) {
      return;
    }
    const trimmedName = name.trim();
    const nameParam =
      trimmedName.length > 0
        ? `?name=${encodeURIComponent(trimmedName)}`
        : "";

    try {
      const url = new URL(trimmedInput);
      const pathParts = url.pathname.split("/");
      const roomId = pathParts[pathParts.length - 1];
      if (roomId == null || roomId.length === 0) {
        return;
      }
      router.push(`/room/${roomId}${nameParam}`);
    } catch {
      router.push(`/room/${trimmedInput}${nameParam}`);
    }
  }

  function handleKeyDown(
    e: React.KeyboardEvent,
    action: () => void
  ) {
    if (e.key === "Enter") {
      action();
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10 w-full max-w-md">
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">
          Collab Whiteboard
        </h1>
        <p className="text-sm text-gray-500 mb-8">
          Draw together in real time.
        </p>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Your name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          onClick={handleCreateRoom}
          disabled={name.trim().length === 0}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed mb-6"
        >
          Create room
        </button>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs text-gray-400 bg-white px-2">
            or join an existing room
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Room URL or ID
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, handleJoinRoom)}
              placeholder="Paste room URL or ID"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleJoinRoom}
              disabled={joinInput.trim().length === 0}
              className="bg-gray-900 text-white py-2 px-4 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Join
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
