import * as Y from "yjs";
import YPartyKitProvider from "y-partykit/provider";
import { Awareness } from "y-protocols/awareness";
import type { Stroke } from "@/lib/types";

type YjsRoom = {
  doc: Y.Doc;
  provider: YPartyKitProvider;
  strokes: Y.Array<Stroke>;
  awareness: Awareness;
};

function createYjsRoom(roomId: string): YjsRoom {
  const doc = new Y.Doc();
  const host = process.env.NEXT_PUBLIC_PARTYKIT_HOST ?? "localhost:1999";
  const provider = new YPartyKitProvider(host, roomId, doc);
  const strokes = doc.getArray<Stroke>("strokes");
  const awareness = provider.awareness;

  return { doc, provider, strokes, awareness };
}

export { createYjsRoom };
export type { YjsRoom };
