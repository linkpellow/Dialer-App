// Call state management module
import { CALL_STATES, CALL_STATE_LABELS, CALL_FLOW_EVENT_MAP } from './config.js';
import { playSFX, playCallBeep, playHangupBeep } from './audio.js';

export class CallStateManager {
  constructor() {
    this.currentState = CALL_STATES.IDLE;
    this.callStartTime = null;
    this.callTimer = null;
    this.handlers = new Map();
  }

  on(event, handler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event).push(handler);
  }

  emit(event, data) {
    const handlers = this.handlers.get(event) || [];
    handlers.forEach(handler => handler(data));
  }

  setState(newState, additionalInfo = '') {
    const previousState = this.currentState;
    
    if (previousState === newState) {
      console.log(`📞 [CALL STATE] Skipping redundant transition: ${previousState} → ${newState}`);
      return;
    }
    
    this.currentState = newState;
    console.log(`📞 [CALL STATE] ${previousState} → ${newState} ${additionalInfo ? `(${additionalInfo})` : ''}`);
    
    this.updateDisplay();
    this.handleStateActions(newState);
    this.emit('stateChanged', { from: previousState, to: newState, info: additionalInfo });
  }

  updateDisplay() {
    const callStatus = document.getElementById('callStatus');
    if (!callStatus) return;
    
    const label = CALL_STATE_LABELS[this.currentState];
    callStatus.textContent = label;
    callStatus.className = 'call-status';
    
    switch (this.currentState) {
      case CALL_STATES.IDLE:
        callStatus.classList.add('idle');
        break;
      case CALL_STATES.DIALING:
        callStatus.classList.add('calling');
        break;
      case CALL_STATES.RINGING:
        callStatus.classList.add('ringing');
        break;
      case CALL_STATES.ACTIVE:
        callStatus.classList.add('connected');
        break;
      case CALL_STATES.ON_HOLD:
        callStatus.classList.add('on-hold');
        break;
      case CALL_STATES.DISCONNECTING:
        callStatus.classList.add('disconnecting');
        break;
      case CALL_STATES.DISCONNECTED:
        callStatus.classList.add('disconnected');
        break;
    }
  }

  handleStateActions(newState) {
    switch (newState) {
      case CALL_STATES.DIALING:
        playCallBeep();
        this.callStartTime = Date.now();
        break;
      case CALL_STATES.ACTIVE:
        this.startCallTimer();
        this.emit('callActive');
        break;
      case CALL_STATES.DISCONNECTING:
        playHangupBeep();
        break;
      case CALL_STATES.DISCONNECTED:
        this.stopCallTimer();
        this.callStartTime = null;
        this.emit('callEnded');
        break;
      case CALL_STATES.IDLE:
        this.emit('callIdle');
        break;
    }
  }

  startCallTimer() {
    if (this.callTimer) {
      clearInterval(this.callTimer);
    }
    
    this.callTimer = setInterval(() => {
      if (this.callStartTime && this.currentState === CALL_STATES.ACTIVE) {
        const elapsed = Date.now() - this.callStartTime;
        const minutes = Math.floor(elapsed / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        const callStatus = document.getElementById('callStatus');
        if (callStatus) {
          callStatus.textContent = `Connected ${timeString}`;
        }
      }
    }, 1000);
  }

  stopCallTimer() {
    if (this.callTimer) {
      clearInterval(this.callTimer);
      this.callTimer = null;
    }
  }

  getCallDuration() {
    if (!this.callStartTime) return 0;
    return Date.now() - this.callStartTime;
  }

  handleCallFlowEvent(eventType, data = {}) {
    console.log(`📞 [CALL FLOW] Event: ${eventType}`, data);
    
    const audioFile = CALL_FLOW_EVENT_MAP[eventType];
    if (audioFile) {
      console.log(`🔊 [CALL FLOW] Playing audio: ${audioFile}`);
      playSFX(audioFile);
    }
    
    switch (eventType) {
      case 'call_initiating':
        console.log('📞 [CALL FLOW] Call initiating...');
        break;
      case 'dialing':
        this.setState(CALL_STATES.DIALING, data.phoneNumber || '');
        break;
      case 'ringing':
        this.setState(CALL_STATES.RINGING);
        break;
      case 'answered':
        this.setState(CALL_STATES.ACTIVE);
        break;
      case 'call_ending':
        this.setState(CALL_STATES.DISCONNECTING);
        break;
      case 'call_ended':
        this.setState(CALL_STATES.DISCONNECTED);
        break;
    }
  }

  initialize() {
    console.log('📞 [CALL STATE] Initializing call state management system');
    this.updateDisplay();
    
    const callStatus = document.getElementById('callStatus');
    if (callStatus) {
      callStatus.textContent = 'Welcome to Crokodialer';
      callStatus.className = 'call-status idle';
      setTimeout(() => {
        this.setState(CALL_STATES.IDLE);
      }, 2000);
    }
    
    console.log('✅ [CALL STATE] Call state management system initialized');
  }
}