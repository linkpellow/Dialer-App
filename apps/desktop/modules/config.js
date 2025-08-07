// Configuration module
export const TELNYX_CONFIG = {
  username: process.env.TELNYX_WEBRTC_USERNAME || 'gencredm3r4XzsA2Y5FER23YuG48TapjHrU0GXpO03PD3caol',
  password: process.env.TELNYX_WEBRTC_PASSWORD || '2df7077b9bc94c02a2d8854fe1f222c6',
  apiKey: process.env.TELNYX_API_KEY || 'YOUR_TELNYX_API_KEY_HERE',
  connectionId: process.env.TELNYX_CONNECTION_ID || '2754657271202973347'
};

export const CALL_STATES = {
  IDLE: 'IDLE',
  DIALING: 'DIALING',
  RINGING: 'RINGING',
  ACTIVE: 'ACTIVE',
  ON_HOLD: 'ON_HOLD',
  DISCONNECTING: 'DISCONNECTING',
  DISCONNECTED: 'DISCONNECTED'
};

export const CALL_STATE_LABELS = {
  [CALL_STATES.IDLE]: 'Ready',
  [CALL_STATES.DIALING]: 'Calling…',
  [CALL_STATES.RINGING]: 'Ringing…',
  [CALL_STATES.ACTIVE]: 'Connected',
  [CALL_STATES.ON_HOLD]: 'On Hold',
  [CALL_STATES.DISCONNECTING]: 'Ending call…',
  [CALL_STATES.DISCONNECTED]: 'Call ended'
};

export const CALL_FLOW_EVENT_MAP = {
  'call_initiating': 'ui-buttons.wav',
  'dialing': 'call-initiated.wav',
  'ringing': 'call-inbound.wav',
  'answered': 'call-answered.wav',
  'call_ending': 'call-hangup.wav',
  'call_ended': null
};

export const CALL_DEBOUNCE_TIME = 3000;
export const DEFAULT_FROM_NUMBER = '+1234567890';