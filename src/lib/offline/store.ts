import { openDB } from "idb";
import * as Y from "yjs";

const DB_NAME = "collab-whiteboard";
const STORE_NAME = "snapshots";
const DB_VERSION = 1;

async function openStore() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    },
  });
}

async function saveSnapshot(roomId: string, doc: Y.Doc): Promise<void> {
  const db = await openStore();
  const snapshot = Y.encodeStateAsUpdate(doc);
  await db.put(STORE_NAME, snapshot, roomId);
}

async function loadSnapshot(
  roomId: string,
  doc: Y.Doc
): Promise<boolean> {
  const db = await openStore();
  const snapshot = await db.get(STORE_NAME, roomId);
  if (snapshot == null) {
    return false;
  }
  Y.applyUpdate(doc, snapshot);
  return true;
}

export { saveSnapshot, loadSnapshot };
