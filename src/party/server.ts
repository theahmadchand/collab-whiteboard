import type * as Party from "partykit/server";
import { onConnect } from "y-partykit";

export default class WhiteboardServer implements Party.Server {
  readonly room: Party.Room;

  constructor(room: Party.Room) {
    this.room = room;
  }

  async onConnect(conn: Party.Connection): Promise<void> {
    await onConnect(conn, this.room, {
      persist: { mode: "snapshot" },
    });
  }

  onMessage(_message: string | ArrayBuffer, _sender: Party.Connection): void {
    return;
  }

  onClose(_conn: Party.Connection): void {
    return;
  }
}
