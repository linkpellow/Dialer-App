"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookEvents = void 0;
const express_1 = __importDefault(require("express"));
const events_1 = require("events");
// Create a global event emitter for internal app communication
exports.WebhookEvents = new events_1.EventEmitter();
const router = express_1.default.Router();
// Middleware to parse raw body for signature verification
router.use(express_1.default.json({
    verify: (req, _res, buf) => {
        req.rawBody = buf;
    }
}));
// Telnyx webhook endpoint
router.post('/telnyx', (req, res) => {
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
            exports.WebhookEvents.emit('call-initiated', payload);
            exports.WebhookEvents.emit('dialing', payload);
            break;
        case 'call.ringing':
            console.log('📞 [WEBHOOK] Call ringing:', payload.call_control_id);
            exports.WebhookEvents.emit('ringing', payload);
            break;
        case 'call.answered':
            console.log('📞 [WEBHOOK] Call answered:', payload.call_control_id);
            exports.WebhookEvents.emit('call-answered', payload);
            exports.WebhookEvents.emit('answered', payload);
            break;
        case 'call.hangup':
            console.log('📞 [WEBHOOK] Call hangup:', payload.call_control_id);
            exports.WebhookEvents.emit('call-hangup', payload);
            exports.WebhookEvents.emit('call_ending', payload);
            setTimeout(() => {
                exports.WebhookEvents.emit('call_ended', payload);
            }, 1000);
            break;
        case 'call.inbound':
            console.log('📞 [WEBHOOK] Inbound call:', payload.call_control_id);
            exports.WebhookEvents.emit('call-inbound', payload);
            exports.WebhookEvents.emit('ringing', payload);
            break;
        case 'call.failed':
            console.log('📞 [WEBHOOK] Call failed:', payload.call_control_id);
            exports.WebhookEvents.emit('call_ended', { ...payload, error: 'Call failed' });
            break;
        default:
            console.log('📞 [WEBHOOK] Unknown event:', event);
            exports.WebhookEvents.emit('error', { event, payload });
    }
    return res.sendStatus(200);
});
exports.default = router;
