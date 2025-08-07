// Call Manager module
import { CALL_DEBOUNCE_TIME, CALL_STATES } from './config.js';
import { playErrorBeep } from './audio.js';

export class CallManager {
  constructor(telnyxManager, callStateManager, websocketManager, apiClient) {
    this.telnyxManager = telnyxManager;
    this.callStateManager = callStateManager;
    this.websocketManager = websocketManager;
    this.apiClient = apiClient;
    this.callInProgress = false;
    this.activeCalls = new Set();
    this.isCallActive = false;
    this.lastDialedNumber = null;
    this.lastDialedTime = 0;
  }

  shouldInitiateCall(phoneNumber) {
    const now = Date.now();
    console.log('🚨 [CALL-MANAGER] shouldInitiateCall check for:', phoneNumber);
    
    if (this.lastDialedNumber === phoneNumber && (now - this.lastDialedTime) < CALL_DEBOUNCE_TIME) {
      console.log('🚨 [CALL-MANAGER] BLOCKED - Duplicate call within debounce window');
      return false;
    }
    
    this.lastDialedNumber = phoneNumber;
    this.lastDialedTime = now;
    console.log('🚨 [CALL-MANAGER] ALLOWED - Call can proceed');
    return true;
  }

  async startCall(phoneNumber, leadId = null) {
    console.log('📞 [CALL] Starting call to:', phoneNumber);
    
    const isValid = await this.apiClient.validateToken();
    if (!isValid) {
      console.log('❌ [AUTH] Invalid token');
      playErrorBeep();
      return { success: false, message: 'Session expired' };
    }
    
    if (this.callInProgress || this.activeCalls.has(phoneNumber)) {
      console.log('❌ [CALL] Call already in progress for:', phoneNumber);
      return { success: false, message: 'Call already in progress' };
    }
    
    try {
      this.callInProgress = true;
      this.activeCalls.add(phoneNumber);
      
      if (!phoneNumber || phoneNumber.trim() === '') {
        throw new Error('Phone number is required');
      }
      
      let cleanPhone = phoneNumber.replace(/\D/g, '');
      
      if (cleanPhone.length >= 10) {
        if (cleanPhone.length === 10) {
          cleanPhone = '+1' + cleanPhone;
        } else if (cleanPhone.length === 11 && cleanPhone.startsWith('1')) {
          cleanPhone = '+' + cleanPhone;
        } else if (cleanPhone.length >= 12) {
          cleanPhone = '+' + cleanPhone;
        } else {
          cleanPhone = '+1' + cleanPhone;
        }
      } else {
        throw new Error('Invalid phone number format');
      }
      
      this.callStateManager.handleCallFlowEvent('call_initiating', { phoneNumber: cleanPhone });
      
      if (!this.telnyxManager.client) {
        console.log('🔧 [WEBRTC] Initializing Telnyx WebRTC...');
        const webRTCSuccess = await this.telnyxManager.initialize();
        if (!webRTCSuccess) {
          throw new Error('Failed to initialize WebRTC');
        }
        console.log('✅ [WEBRTC] Initialized successfully');
      }
      
      console.log('📞 [TELNYX] Making call to:', cleanPhone);
      const telnyxResult = await this.telnyxManager.makeCall(cleanPhone);
      
      if (!telnyxResult.success) {
        throw new Error(telnyxResult.error || 'Failed to initiate call');
      }
      
      console.log('✅ [CALL] Call initiated with control ID:', telnyxResult.call.id);
      
      this.callStateManager.handleCallFlowEvent('dialing', { phoneNumber: cleanPhone });
      
      this.isCallActive = true;
      this.transformCallButtonToEndCall();
      
      if (this.websocketManager.ws && this.websocketManager.ws.readyState === WebSocket.OPEN) {
        this.websocketManager.send('call-start', {
          leadId: leadId,
          callId: telnyxResult.call.id,
          timestamp: new Date().toISOString()
        });
      }
      
      return { 
        success: true, 
        message: 'Call initiated successfully',
        callControlId: telnyxResult.call.id
      };
    } catch (error) {
      console.error('❌ [CALL] Error in startCall:', error);
      this.callStateManager.setState(CALL_STATES.DISCONNECTED, 'Call failed');
      throw new Error(error.message);
    } finally {
      setTimeout(() => {
        this.callInProgress = false;
        this.activeCalls.delete(phoneNumber);
      }, 2000);
    }
  }

  async endCall(lead) {
    try {
      console.log('🚨 [CALL-MANAGER] endCall called for lead:', lead?.name || lead?.id || 'unknown');
      
      this.callStateManager.setState(CALL_STATES.DISCONNECTING);
      
      if (this.telnyxManager.call) {
        console.log('📞 [TELNYX] Hanging up Telnyx WebRTC call');
        try {
          await this.telnyxManager.hangup();
          console.log('✅ [TELNYX] Call hung up successfully');
        } catch (error) {
          console.error('❌ [TELNYX] Error hanging up call:', error);
        }
      }
      
      this.isCallActive = false;
      this.callStateManager.setState(CALL_STATES.DISCONNECTED);
      this.transformCallButtonToCall();
      
      if (this.websocketManager.ws && this.websocketManager.ws.readyState === WebSocket.OPEN) {
        this.websocketManager.send('call-end', {
          leadId: lead?.id,
          callId: this.telnyxManager.currentCallControlId,
          timestamp: new Date().toISOString(),
          duration: this.callStateManager.getCallDuration()
        });
      }
      
      console.log('✅ [CALL-MANAGER] Call ended successfully');
      
      return { 
        success: true, 
        message: 'Call ended successfully' 
      };
    } catch (error) {
      console.error('❌ [CALL-MANAGER] Error in endCall:', error);
      this.isCallActive = false;
      this.callStateManager.setState(CALL_STATES.DISCONNECTED);
      this.transformCallButtonToCall();
      throw error;
    }
  }

  transformCallButtonToEndCall() {
    const callBtn = document.getElementById('callBtn');
    if (!callBtn) return;
    
    callBtn.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"></path>
        <line x1="23" y1="1" x2="1" y2="23"></line>
      </svg>
    `;
    
    callBtn.classList.add('end-call');
    callBtn.classList.remove('call-btn');
    callBtn.disabled = false;
  }

  transformCallButtonToCall() {
    const callBtn = document.getElementById('callBtn');
    if (!callBtn) return;
    
    callBtn.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
      </svg>
    `;
    
    callBtn.classList.remove('end-call');
    callBtn.classList.add('call-btn');
    callBtn.classList.remove('calling');
  }
}