import express from 'express';
import { EventEmitter } from 'events';

// Create a global event emitter for internal app communication
export const WebhookEvents = new EventEmitter();

const router = express.Router();

// Middleware to parse raw body for signature verification
router.use(express.json({
  verify: (req: any, _res: any, buf: any) => {
    req.rawBody = buf;
  }
}));

// Telnyx webhook endpoint
router.post('/telnyx', (req: any, res: any) => {
  const event = req.body.data?.event_type;
  const payload = req.body.data?.payload;

  console.log(`[WEBHOOK] ${event}`, payload);

  if (!event || !payload) {
    console.error('[WEBHOOK] Invalid webhook payload');
    return res.sendStatus(400);
  }

  // Handle Telnyx events and emit call flow events

  // Emit events for internal app communication
  switch (event) {
    case 'call.initiated':
      console.log('📞 [WEBHOOK] Call initiated:', payload.call_control_id);
      WebhookEvents.emit('call-initiated', payload);
      WebhookEvents.emit('dialing', payload);
      break;
    case 'call.ringing':
      console.log('📞 [WEBHOOK] Call ringing:', payload.call_control_id);
      WebhookEvents.emit('ringing', payload);
      break;
    case 'call.answered':
      console.log('📞 [WEBHOOK] Call answered:', payload.call_control_id);
      WebhookEvents.emit('call-answered', payload);
      WebhookEvents.emit('answered', payload);
      break;
    case 'call.hangup':
      console.log('📞 [WEBHOOK] Call hangup:', payload.call_control_id);
      WebhookEvents.emit('call-hangup', payload);
      WebhookEvents.emit('call_ending', payload);
      setTimeout(() => {
        WebhookEvents.emit('call_ended', payload);
      }, 1000);
      break;
    case 'call.inbound':
      console.log('📞 [WEBHOOK] Inbound call:', payload.call_control_id);
      WebhookEvents.emit('call-inbound', payload);
      WebhookEvents.emit('ringing', payload);
      break;
    case 'call.failed':
      console.log('📞 [WEBHOOK] Call failed:', payload.call_control_id);
      WebhookEvents.emit('call_ended', { ...payload, error: 'Call failed' });
      break;
    default:
      console.log('📞 [WEBHOOK] Unknown event:', event);
      WebhookEvents.emit('error', { event, payload });
  }

  return res.sendStatus(200);
});

export default router;