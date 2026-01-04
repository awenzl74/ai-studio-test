
import { SyncMessage, MessageType } from '../types';

class MultiplayerService {
  private socket: WebSocket | null = null;
  private listeners: ((msg: SyncMessage) => void)[] = [];
  private serverUrl: string = 'ws://localhost:8080';
  private reconnectInterval: number = 3000;

  constructor() {
    this.connect();
  }

  private connect() {
    console.log('Verbinde zum WebSocket-Server...');
    this.socket = new WebSocket(this.serverUrl);

    this.socket.onopen = () => {
      console.log('Verbunden mit dem Welten-Server!');
    };

    this.socket.onmessage = (event) => {
      try {
        // Blob oder Text Handling
        if (event.data instanceof Blob) {
            event.data.text().then(text => {
                const msg: SyncMessage = JSON.parse(text);
                this.listeners.forEach(cb => cb(msg));
            });
        } else {
            const msg: SyncMessage = JSON.parse(event.data);
            this.listeners.forEach(cb => cb(msg));
        }
      } catch (e) {
        console.error('Fehler beim Verarbeiten der Server-Nachricht:', e);
      }
    };

    this.socket.onclose = () => {
      console.warn('Verbindung zum Server verloren. Versuche Reconnect...');
      setTimeout(() => this.connect(), this.reconnectInterval);
    };

    this.socket.onerror = (err) => {
      console.error('WebSocket Fehler detektiert. Stelle sicher, dass server.js läuft.');
    };
  }

  subscribe(callback: (msg: SyncMessage) => void) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  publish(type: MessageType, senderId: string, payload: any) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      const msg: SyncMessage = { type, senderId, payload };
      this.socket.send(JSON.stringify(msg));
    } else {
      // Fallback: Wenn kein Server da ist, nutzen wir für den lokalen Tab-Test weiterhin den BroadcastChannel
      // Oder wir loggen einfach, dass die Nachricht nicht gesendet werden konnte.
      console.warn(`Nachricht vom Typ ${type} konnte nicht gesendet werden (Socket nicht offen).`);
    }
  }
}

export const multiplayerService = new MultiplayerService();
