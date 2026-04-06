import type YPartyKitProvider from "y-partykit/provider";
import { saveSnapshot } from "@/lib/offline/store";
import type * as Y from "yjs";

const SNAPSHOT_INTERVAL_MS = 5000;

function startOfflineSync(
  roomId: string,
  doc: Y.Doc,
  provider: YPartyKitProvider
): () => void {
  const interval = setInterval(() => {
    saveSnapshot(roomId, doc);
  }, SNAPSHOT_INTERVAL_MS);

  function handleSync(connected: boolean) {
    if (connected) {
      saveSnapshot(roomId, doc);
    }
  }

  provider.on("sync", handleSync);

  return () => {
    clearInterval(interval);
    provider.off("sync", handleSync);
  };
}

export { startOfflineSync };
