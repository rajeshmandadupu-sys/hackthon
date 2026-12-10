import { useEffect, useState } from "react";

const WS_BASE = import.meta.env.VITE_WS_URL || "ws://localhost:8000";

export interface TelemetryEvent {
  event: string;
  data: Record<string, unknown>;
}

export function useTelemetryWebSocket(onEvent?: (evt: TelemetryEvent) => void) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let pingTimer: number | undefined;
    let reconnectTimer: number | undefined;
    let closedByUser = false;

    const connect = () => {
      try {
        ws = new WebSocket(`${WS_BASE}/ws/telemetry`);
        ws.onopen = () => {
          setConnected(true);
          pingTimer = window.setInterval(() => {
            if (ws?.readyState === WebSocket.OPEN) {
              ws.send("ping");
            }
          }, 20000);
        };
        ws.onmessage = (msg) => {
          try {
            const parsed = JSON.parse(msg.data) as TelemetryEvent;
            if (parsed.event !== "pong" && onEvent) {
              onEvent(parsed);
            }
          } catch {
            // ignore malformed message
          }
        };
        ws.onclose = () => {
          setConnected(false);
          if (pingTimer) clearInterval(pingTimer);
          if (!closedByUser) {
            reconnectTimer = window.setTimeout(connect, 5000);
          }
        };
        ws.onerror = () => {
          ws?.close();
        };
      } catch {
        setConnected(false);
      }
    };

    connect();

    return () => {
      closedByUser = true;
      if (pingTimer) clearInterval(pingTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [onEvent]);

  return { connected };
}
