// WebSocket communication module
import config from '../config.js';

export class WebSocketManager {
  constructor() {
    this.ws = null;
    this.token = null;
    this.reconnectInterval = null;
    this.messageQueue = [];
    this.handlers = new Map();
  }

  setToken(token) {
    this.token = token;
  }

  connect() {
    try {
      if (!this.token) {
        console.warn('⚠️ [WEBSOCKET] Cannot connect: no auth token set');
        return false;
      }
      console.log('🔧 [WEBSOCKET] Connecting to WebSocket server...');
      
      const wsUrl = config.api.wsUrl + '/ws';
      this.ws = new WebSocket(`${wsUrl}?token=${this.token}`);
      
      this.ws.addEventListener('open', () => {
        console.log('✅ [WEBSOCKET] Connected to server');
        if (this.reconnectInterval) {
          clearInterval(this.reconnectInterval);
          this.reconnectInterval = null;
        }
        this.sendQueuedMessages();
      });
      
      this.ws.addEventListener('message', (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log('📨 [WEBSOCKET] Raw message received:', message);
          
          if (message.event) {
            this.handleEvent(message.event, message);
          } else if (message.type) {
            this.handleEvent(message.type, message);
          }
        } catch (error) {
          console.error('❌ [WEBSOCKET] Error parsing message:', error);
        }
      });
      
      this.ws.addEventListener('close', () => {
        console.log('❌ [WEBSOCKET] Disconnected from server');
        this.scheduleReconnect();
      });
      
      this.ws.addEventListener('error', (error) => {
        console.error('❌ [WEBSOCKET] WebSocket error:', error);
      });
      
      console.log('✅ [WEBSOCKET] WebSocket connection established');
      return true;
    } catch (error) {
      console.error('❌ [WEBSOCKET] Failed to connect to server:', error);
      return false;
    }
  }

  scheduleReconnect() {
    if (!this.reconnectInterval) {
      this.reconnectInterval = setInterval(() => {
        console.log('🔄 [WEBSOCKET] Attempting to reconnect...');
        this.connect();
      }, 5000);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }
  }

  send(event, data) {
    const message = { event, data };
    
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('⚠️ [WEBSOCKET] Cannot send message - WebSocket not connected, queuing message');
      this.messageQueue.push(message);
    }
  }

  sendQueuedMessages() {
    if (this.messageQueue.length > 0 && this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log(`📤 [WEBSOCKET] Sending ${this.messageQueue.length} queued messages`);
      this.messageQueue.forEach(message => {
        this.ws.send(JSON.stringify(message));
      });
      this.messageQueue = [];
    }
  }

  on(event, handler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event).push(handler);
  }

  handleEvent(event, data) {
    const handlers = this.handlers.get(event) || [];
    handlers.forEach(handler => handler(data));
  }
}