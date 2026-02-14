import WebSocket, { WebSocketServer } from "ws";
import { ClientEventSchema, type ClientEvent } from "../types/events.js";

export type WsClient = { ws: WebSocket; playerId: string; sessionSubs: Set<string>; roomSubs: Set<string> };

export class WsHub {
  private wss: WebSocketServer;
  private clients = new Set<WsClient>();
  private onClientEvent?: (playerId: string, ev: ClientEvent) => void;
  private onRawMessage?: (playerId: string, msg: any) => void;

  constructor(server: any, onClientEvent?: (playerId: string, ev: ClientEvent) => void) {
    this.wss = new WebSocketServer({ server });
    this.onClientEvent = onClientEvent;
    this.wss.on("connection", (ws) => this.onConn(ws));
  }

  /** Register a handler for raw messages that don't match PrintR ClientEvent schema */
  setRawMessageHandler(handler: (playerId: string, msg: any) => void) {
    this.onRawMessage = handler;
  }

  private onConn(ws: WebSocket) {
    const url = new URL(ws.url ?? "", "http://localhost");
    const playerId = url.searchParams.get("playerId") ?? "00000000-0000-0000-0000-000000000000";
    const client: WsClient = { ws, playerId, sessionSubs: new Set(), roomSubs: new Set() };
    this.clients.add(client);

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        // Try PrintR schema first
        const parsed = ClientEventSchema.safeParse(msg);
        if (parsed.success) {
          this.onClientEvent?.(playerId, parsed.data);
        } else {
          // Forward to raw handler for Seeker Tiles / Lucky 8 events
          this.onRawMessage?.(playerId, msg);
        }
      } catch {}
    });

    ws.on("close", () => { this.clients.delete(client); });
  }

  broadcastToSession(sessionId: string, event: any) {
    const payload = JSON.stringify(event);
    for (const c of this.clients) if (c.sessionSubs.has(sessionId)) c.ws.send(payload);
  }

  broadcastToRoom(roomId: string, event: any) {
    const payload = JSON.stringify(event);
    for (const c of this.clients) if (c.roomSubs.has(roomId)) c.ws.send(payload);
  }

  sendToPlayer(playerId: string, event: any) {
    const payload = JSON.stringify(event);
    for (const c of this.clients) if (c.playerId === playerId) c.ws.send(payload);
  }

  subscribe(playerId: string, sessionId: string) {
    for (const c of this.clients) if (c.playerId === playerId) c.sessionSubs.add(sessionId);
  }

  subscribeToRoom(playerId: string, roomId: string) {
    for (const c of this.clients) if (c.playerId === playerId) c.roomSubs.add(roomId);
  }

  getClients() { return this.clients; }
}
