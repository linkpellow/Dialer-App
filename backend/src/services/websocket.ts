import { WebSocketServer, WebSocket } from 'ws';
import { verifyToken, TokenPayload } from '../utils/jwt';
import { WebhookEvents } from '../routes/webhooks';
import { Server } from 'http';

interface LeadData {
  name: string;
  phone: string;
  leadId: string;
  email?: string;
  state?: string;
  city?: string;
  zipcode?: string;
}

interface WebSocketMessage {
  type: string;
  data: any;
}

export class WebSocketService {
  private wss: WebSocketServer;
  private clients: Map<string, { ws: WebSocket; user: TokenPayload }> = new Map();

  constructor(server: Server) {
    // Create WebSocket server attached to the Express server on /ws path
    this.wss = new WebSocketServer({ 
      server, 
      path: '/ws',
      perMessageDeflate: false // Disable compression for better performance
    });

    this.setupWebSocketServer();
    this.setupWebhookIntegration();

    console.log('🚀 WebSocket server configured on /ws path');
  }

  private setupWebSocketServer() {
    this.wss.on('connection', (ws: WebSocket, request) => {
      console.log('🔌 [WEBSOCKET] Dialer client connected');

      // Extract token from query parameters or headers
      const url = new URL(request.url || '', `http://localhost`);
      const token = url.searchParams.get('token') || 
                   request.headers.authorization?.split(' ')[1];

      if (!token) {
        console.error('❌ [WEBSOCKET] No token provided');
        ws.close(1008, 'Authentication required');
        return;
      }

      try {
        const payload = verifyToken(token) as TokenPayload;
        const clientId = `${payload.email}-${Date.now()}`;
        
        this.clients.set(clientId, { ws, user: payload });
        console.log(`✅ [WEBSOCKET] Dialer client authenticated: ${payload.email}`);

        // Send welcome message
        ws.send(JSON.stringify({
          event: 'connected',
          data: { clientId, user: payload.email }
        }));

        ws.on('message', (message) => {
          try {
            const parsed = JSON.parse(message.toString()) as WebSocketMessage;
            console.log(`📨 [WEBSOCKET] Received message from ${clientId}:`, parsed);
            this.handleClientMessage(clientId, parsed);
          } catch (error) {
            console.error('❌ [WEBSOCKET] Error parsing message:', error);
          }
        });

        ws.on('close', () => {
          console.log(`🔌 [WEBSOCKET] Dialer client disconnected: ${payload.email}`);
          this.clients.delete(clientId);
        });

        ws.on('error', (error) => {
          console.error('❌ [WEBSOCKET] Dialer client error:', error);
          this.clients.delete(clientId);
        });

      } catch (error) {
        console.error('❌ [WEBSOCKET] Invalid token:', error);
        ws.close(1008, 'Invalid token');
      }
    });

    this.wss.on('error', (error) => {
      console.error('❌ [WEBSOCKET] Server error:', error);
    });
  }

  private handleClientMessage(clientId: string, message: WebSocketMessage) {
    console.log(`📨 [WEBSOCKET] Processing message from ${clientId}:`, message);

    switch (message.type) {
      case 'selectLead':
        this.handleSelectLead(clientId, message.data as LeadData);
        break;
      
      case 'initiateCall':
        // Broadcast initiateCall to all connected clients
        this.broadcastMessage({ type: 'initiateCall', data: message.data });
        break;

      case 'hangupCall':
        // Broadcast hangupCall to all connected clients
        this.broadcastMessage({ type: 'hangupCall', data: message.data });
        break;
      
      case 'ping':
        this.sendToClient(clientId, { event: 'pong', data: { timestamp: Date.now() } });
        break;
      
      case 'subscribe-call':
        this.sendToClient(clientId, { 
          event: 'subscribed', 
          data: { callId: message.data.callId } 
        });
        break;
      
      default:
        console.log(`📨 [WEBSOCKET] Unhandled event: ${message.type}`);
    }
  }

  private handleSelectLead(_clientId: string, leadData: LeadData): void {
    console.log(`📞 [WEBSOCKET] Received selectLead event: ${leadData.name} (${leadData.leadId})`);
    console.log(`📞 [WEBSOCKET] Full lead data received:`, JSON.stringify(leadData, null, 2));
    console.log(`📞 [WEBSOCKET] Lead name field value: "${leadData.name}"`);
    console.log(`📞 [WEBSOCKET] Lead name field type: ${typeof leadData.name}`);
    console.log(`📞 [WEBSOCKET] Lead name field length: ${leadData.name?.length}`);
    
    // Broadcast to all connected clients
    const messageToSend = {
      type: 'selectLead',
      data: leadData
    };
    
    console.log(`📤 [WEBSOCKET] Broadcasting message:`, JSON.stringify(messageToSend, null, 2));
    this.broadcastMessage(messageToSend);
    
    console.log(`📤 [WEBSOCKET] Broadcasted selectLead to ${this.clients.size} clients`);
  }

  private setupWebhookIntegration() {
    // Initialize SFX mapping
    const sfxMapping = {
      'call-initiated': 'call-initiated.wav',
      'call-answered': 'call-answered.wav',
      'call-hangup': 'call-hangup.wav',
      'call-inbound': 'call-inbound.wav',
      'error': 'error.wav',
      // Call Flow Events
      'call_initiating': 'buttons.wav',
      'dialing': 'call-initiated.wav',
      'ringing': 'call-inbound.wav',
      'answered': 'call-answered.wav',
      'call_ending': 'call-hangup.wav',
      'call_ended': null // No audio for ended state
    };

    // Listen for webhook events and broadcast to clients
    WebhookEvents.on('call-initiated', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['call-initiated']}`);
      this.broadcastToAll({
        event: 'call-initiated',
        data: payload,
        sfx: sfxMapping['call-initiated']
      });
    });

    WebhookEvents.on('call-answered', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['call-answered']}`);
      this.broadcastToAll({
        event: 'call-answered',
        data: payload,
        sfx: sfxMapping['call-answered']
      });
    });

    WebhookEvents.on('call-hangup', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['call-hangup']}`);
      this.broadcastToAll({
        event: 'call-hangup',
        data: payload,
        sfx: sfxMapping['call-hangup']
      });
    });

    WebhookEvents.on('call-inbound', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['call-inbound']}`);
      this.broadcastToAll({
        event: 'call-inbound',
        data: payload,
        sfx: sfxMapping['call-inbound']
      });
    });

    // Call Flow Events
    WebhookEvents.on('call_initiating', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['call_initiating']}`);
      this.broadcastToAll({
        event: 'call_initiating',
        data: payload,
        sfx: sfxMapping['call_initiating']
      });
    });

    WebhookEvents.on('dialing', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['dialing']}`);
      this.broadcastToAll({
        event: 'dialing',
        data: payload,
        sfx: sfxMapping['dialing']
      });
    });

    WebhookEvents.on('ringing', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['ringing']}`);
      this.broadcastToAll({
        event: 'ringing',
        data: payload,
        sfx: sfxMapping['ringing']
      });
    });

    WebhookEvents.on('answered', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['answered']}`);
      this.broadcastToAll({
        event: 'answered',
        data: payload,
        sfx: sfxMapping['answered']
      });
    });

    WebhookEvents.on('call_ending', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['call_ending']}`);
      this.broadcastToAll({
        event: 'call_ending',
        data: payload,
        sfx: sfxMapping['call_ending']
      });
    });

    WebhookEvents.on('call_ended', (payload) => {
      console.log(`🔊 [SFX] Call ended (no audio)`);
      this.broadcastToAll({
        event: 'call_ended',
        data: payload,
        sfx: null // No audio for ended state
      });
    });

    WebhookEvents.on('error', (payload) => {
      console.log(`🔊 [SFX] Playing: ${sfxMapping['error']}`);
      this.broadcastToAll({
        event: 'error',
        data: payload,
        sfx: sfxMapping['error']
      });
    });
  }

  private broadcastMessage(message: any) {
    const messageStr = JSON.stringify(message);
    let sentCount = 0;
    
    this.clients.forEach((client, clientId) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        try {
          client.ws.send(messageStr);
          sentCount++;
        } catch (error) {
          console.error(`❌ [WEBSOCKET] Error sending to client ${clientId}:`, error);
          this.clients.delete(clientId);
        }
      } else {
        // Remove disconnected clients
        console.log(`🧹 [WEBSOCKET] Removing disconnected client: ${clientId}`);
        this.clients.delete(clientId);
      }
    });
    
    console.log(`📤 [WEBSOCKET] Successfully sent message to ${sentCount} clients`);
  }

  private broadcastToAll(message: any) {
    this.broadcastMessage(message);
  }

  private sendToClient(clientId: string, message: any) {
    const client = this.clients.get(clientId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      try {
        client.ws.send(JSON.stringify(message));
      } catch (error) {
        console.error(`❌ [WEBSOCKET] Error sending to client ${clientId}:`, error);
        this.clients.delete(clientId);
      }
    }
  }

  public getConnectedClientsCount(): number {
    return this.clients.size;
  }

  public close() {
    this.wss.close();
  }
} 