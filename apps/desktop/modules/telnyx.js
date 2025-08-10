// Telnyx WebRTC module
import { TELNYX_CONFIG, CALL_STATES } from './config.js';
import { startAudioLevelMonitoring, stopAudioLevelMonitoring, updateCallQuality, getCallQualityFromStats } from './audio.js';

export class TelnyxManager {
  constructor(callStateManager) {
    this.client = null;
    this.call = null;
    this.peerConnection = null;
    this.localStream = null;
    this.currentCallControlId = null;
    this.callStatusPollingInterval = null;
    this.callStateManager = callStateManager;
  }

  async initialize() {
    try {
      console.log('🔧 [WEBRTC] Initializing Telnyx WebRTC SDK...');
      
      const { TelnyxRTC } = await import('@telnyx/webrtc');
      console.log('✅ [WEBRTC] TelnyxRTC imported successfully');
      
      console.log('🔧 [WEBRTC] Requesting microphone access...');
      this.localStream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: false 
      });
      console.log('✅ [WEBRTC] Local audio stream obtained');
      
      console.log('🔧 [WEBRTC] Creating TelnyxRTC instance...');
      this.client = new TelnyxRTC({
        login: TELNYX_CONFIG.username,
        password: TELNYX_CONFIG.password
      });
      
      this.setupEventListeners();
      
      console.log('🔧 [WEBRTC] Connecting to Telnyx WebRTC server...');
      await this.client.connect();
      console.log('✅ [WEBRTC] Connected to Telnyx WebRTC server');
      
      startAudioLevelMonitoring(this.localStream);
      this.startConnectionMonitoring();
      
      console.log('✅ [WEBRTC] Telnyx WebRTC initialized successfully');
      return true;
    } catch (error) {
      console.error('❌ [WEBRTC] Failed to initialize Telnyx WebRTC:', error);
      return false;
    }
  }

  setupEventListeners() {
    this.client.on('telnyx.ready', () => {
      console.log('✅ [WEBRTC] Telnyx SDK ready');
    });
    
    this.client.on('telnyx.socket.open', () => {
      console.log('✅ [WEBRTC] Telnyx WebSocket connected');
    });
    
    this.client.on('telnyx.socket.close', () => {
      console.log('❌ [WEBRTC] Telnyx WebSocket disconnected');
    });
    
    this.client.on('telnyx.socket.error', (error) => {
      console.error('❌ [WEBRTC] Telnyx WebSocket error:', error);
    });
    
    this.client.on('call.received', (call) => {
      console.log('📞 [WEBRTC] Incoming call received:', call);
      this.handleIncomingCall(call);
    });
    
    this.client.on('call.state', (call) => {
      console.log('📞 [WEBRTC] Call state changed:', call.state);
      this.handleCallStateChange(call);
    });
    
    this.client.on('call.ended', (call) => {
      console.log('📞 [WEBRTC] Call ended:', call);
      this.handleCallEnded(call);
    });
  }

  async makeCall(phoneNumber) {
    try {
      console.log('📞 [TELNYX] Making call to:', phoneNumber);

      if (!this.client) {
        console.log('🔧 [WEBRTC] Telnyx client not initialized, initializing...');
        const initialized = await this.initialize();
        if (!initialized) {
          throw new Error('Failed to initialize Telnyx WebRTC');
        }
      }

      if (!this.localStream) {
        console.log('🎤 [AUDIO] Getting microphone stream...');
        this.localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        });
        console.log('✅ [AUDIO] Microphone stream obtained');
      }

      // Place outbound call using TelnyxRTC so media flows through the Electron app
      console.log('📞 [TELNYX] Initiating WebRTC call via TelnyxRTC.newCall ...');
      this.call = this.client.newCall({
        destinationNumber: phoneNumber
      });

      // Attach event listeners for call lifecycle
      this.call.on('ringing', () => {
        console.log('📞 [TELNYX] Call ringing');
        this.callStateManager.setState(CALL_STATES.RINGING);
      });

      this.call.on('active', () => {
        console.log('✅ [TELNYX] Call active');
        this.callStateManager.setState(CALL_STATES.ACTIVE);
      });

      this.call.on('hangup', () => {
        console.log('📞 [TELNYX] Call hung up');
        this.cleanup();
      });

      this.call.on('error', (err) => {
        console.error('❌ [TELNYX] Call error:', err);
        this.callStateManager.setState(CALL_STATES.DISCONNECTED, 'Call failed');
      });

      // Connect local mic to the underlying peer connection once available
      // Some SDKs expose peerConnection; if not exposed, audio is handled internally by the SDK
      try {
        const pc = this.call.peerConnection || this.peerConnection;
        if (pc && this.localStream) {
          this.localStream.getTracks().forEach(track => pc.addTrack(track, this.localStream));
        }
      } catch {}

      // Capture remote audio if the SDK surfaces it via peer connection
      try {
        const pc = this.call.peerConnection || this.peerConnection;
        if (pc) {
          pc.ontrack = (event) => {
            console.log('🎤 [WEBRTC] Received remote audio track');
            const remoteStream = event.streams[0];
            const remoteAudio = document.createElement('audio');
            remoteAudio.srcObject = remoteStream;
            remoteAudio.autoplay = true;
            remoteAudio.volume = 1.0;
            document.body.appendChild(remoteAudio);
            console.log('✅ [AUDIO] Remote audio connected');
          };
        }
      } catch {}

      // The Telnyx WebRTC SDK manages signaling; return an object including an id if present
      this.currentCallControlId = this.call.id || this.call.call_control_id || null;

      return {
        success: true,
        call: {
          id: this.currentCallControlId || 'webrtc-call',
          controlId: this.currentCallControlId || 'webrtc-call',
          peerConnection: this.call.peerConnection || null,
          localStream: this.localStream
        }
      };
    } catch (error) {
      console.error('❌ [TELNYX] Failed to make call:', error);
      this.callStateManager.setState(CALL_STATES.DISCONNECTED, 'Call failed');
      return { success: false, error: error.message };
    }
  }

  setupPeerConnectionHandlers() {
    this.peerConnection.ontrack = (event) => {
      console.log('🎤 [WEBRTC] Received remote audio track');
      const remoteStream = event.streams[0];
      
      const remoteAudio = document.createElement('audio');
      remoteAudio.srcObject = remoteStream;
      remoteAudio.autoplay = true;
      remoteAudio.volume = 1.0;
      document.body.appendChild(remoteAudio);
      
      console.log('✅ [AUDIO] Remote audio connected');
    };
    
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log('🧊 [WEBRTC] ICE candidate:', event.candidate);
      }
    };
    
    this.peerConnection.onconnectionstatechange = () => {
      console.log('🔗 [WEBRTC] Connection state:', this.peerConnection.connectionState);
      
      switch (this.peerConnection.connectionState) {
        case 'connected':
          console.log('✅ [WEBRTC] Call connected');
          this.callStateManager.setState(CALL_STATES.ACTIVE);
          this.callStateManager.handleCallFlowEvent('answered');
          this.startCallQualityMonitoring();
          break;
        case 'disconnected':
        case 'failed':
          console.log('❌ [WEBRTC] Call disconnected');
          this.callStateManager.setState(CALL_STATES.DISCONNECTED);
          this.callStateManager.handleCallFlowEvent('call_ended');
          this.stopCallQualityMonitoring();
          break;
      }
    };
    
    this.peerConnection.onsignalingstatechange = () => {
      console.log('📡 [WEBRTC] Signaling state:', this.peerConnection.signalingState);
    };
  }

  async hangup() {
    try {
      console.log('📞 [TELNYX] Hanging up call');

      // Prefer SDK hangup when available
      if (this.call && typeof this.call.hangup === 'function') {
        await this.call.hangup();
        this.cleanup();
        return { success: true };
      }

      // REST fallback (if call_control_id was created server-side)
      const callControlId = this.call?.call_control_id || this.call?.id || this.currentCallControlId;
      if (!callControlId) {
        console.log('📞 [TELNYX] No call control ID found');
        this.callStateManager.setState(CALL_STATES.DISCONNECTED);
        return { success: true };
      }

      const response = await fetch(`https://api.telnyx.com/v2/calls/${callControlId}/actions/hangup`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${TELNYX_CONFIG.apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ [TELNYX] API hangup failed:', errorData);
      } else {
        const result = await response.json();
        console.log('✅ [TELNYX] Call hung up successfully via API:', result);
      }

      this.cleanup();
      return { success: true };
    } catch (error) {
      console.error('❌ [TELNYX] Failed to hangup call:', error);
      this.callStateManager.setState(CALL_STATES.DISCONNECTED, 'Failed to hangup');
      return { success: false, error: error.message };
    }
  }

  cleanup() {
    if (this.peerConnection) {
      console.log('🔗 [WEBRTC] Closing peer connection...');
      this.peerConnection.close();
      this.peerConnection = null;
    }
    
    if (this.localStream) {
      console.log('🎤 [AUDIO] Stopping local audio stream...');
      this.localStream.getTracks().forEach(track => {
        track.stop();
        console.log('🎤 [AUDIO] Stopped track:', track.kind);
      });
      this.localStream = null;
    }
    
    const remoteAudios = document.querySelectorAll('audio[srcObject]');
    remoteAudios.forEach(audio => {
      console.log('🎤 [AUDIO] Removing remote audio element');
      audio.remove();
    });
    
    this.callStateManager.setState(CALL_STATES.DISCONNECTED);
    this.callStateManager.handleCallFlowEvent('call_ending');
    
    this.currentCallControlId = null;
    this.stopCallStatusPolling();
    
    console.log('✅ [TELNYX] Call cleanup completed');
  }

  async startCallStatusPolling(callControlId) {
    console.log('📊 [POLLING] Starting call status polling for:', callControlId);
    
    if (this.callStatusPollingInterval) {
      clearInterval(this.callStatusPollingInterval);
    }
    
    this.callStatusPollingInterval = setInterval(async () => {
      try {
        const response = await fetch(`https://api.telnyx.com/v2/calls/${callControlId}`, {
          headers: {
            'Authorization': `Bearer ${TELNYX_CONFIG.apiKey}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.ok) {
          console.error('❌ [POLLING] Failed to get call status:', response.status);
          return;
        }
        
        const callData = await response.json();
        console.log('📊 [POLLING] Call status:', callData);
        
        if (callData.is_alive === false) {
          console.log('📊 [POLLING] Call ended, stopping polling');
          this.stopCallStatusPolling();
          this.callStateManager.handleCallFlowEvent('call_ended');
          this.callStateManager.setState(CALL_STATES.DISCONNECTED);
          return;
        }
        
        if (callData.call_duration) {
          console.log('📊 [POLLING] Call duration:', callData.call_duration, 'seconds');
        }
        
      } catch (error) {
        console.error('❌ [POLLING] Error polling call status:', error);
      }
    }, 2000);
  }

  stopCallStatusPolling() {
    if (this.callStatusPollingInterval) {
      clearInterval(this.callStatusPollingInterval);
      this.callStatusPollingInterval = null;
      console.log('📊 [POLLING] Stopped call status polling');
    }
  }

  startCallQualityMonitoring() {
    if (!this.peerConnection) return;
    
    const qualityInterval = setInterval(() => {
      if (this.peerConnection && this.peerConnection.connectionState === 'connected') {
        this.peerConnection.getStats().then(stats => {
          const quality = getCallQualityFromStats(stats);
          updateCallQuality(quality);
        }).catch(error => {
          console.error('❌ [AUDIO] Failed to get call stats:', error);
          updateCallQuality('good');
        });
      } else {
        clearInterval(qualityInterval);
      }
    }, 5000);
    
    window.callQualityInterval = qualityInterval;
    console.log('✅ [AUDIO] Call quality monitoring started');
  }

  stopCallQualityMonitoring() {
    if (window.callQualityInterval) {
      clearInterval(window.callQualityInterval);
      window.callQualityInterval = null;
      console.log('✅ [AUDIO] Call quality monitoring stopped');
    }
  }

  startConnectionMonitoring() {
    const WEBRTC_MONITOR_INTERVAL = 5 * 60 * 1000;
    
    setInterval(async () => {
      try {
        if (this.client && !this.client.isConnected()) {
          console.log('🔄 [WEBRTC] Connection lost, attempting reconnect...');
          await this.reconnect();
        }
      } catch (error) {
        console.error('❌ [WEBRTC] Connection monitoring failed:', error);
      }
    }, WEBRTC_MONITOR_INTERVAL);
    
    console.log('✅ [WEBRTC] Connection monitoring started (check every 5 minutes)');
  }

  async reconnect() {
    try {
      console.log('🔄 [WEBRTC] Reconnecting to Telnyx WebRTC...');
      
      if (this.client) {
        await this.client.disconnect();
        this.client = new TelnyxRTC({
          login: TELNYX_CONFIG.username,
          password: TELNYX_CONFIG.password
        });
        await this.client.connect();
        console.log('✅ [WEBRTC] Telnyx client reconnected successfully');
      }
    } catch (error) {
      console.error('❌ [WEBRTC] Failed to reconnect:', error);
      throw error;
    }
  }

  async handleIncomingCall(call) {
    console.log('📞 [TELNYX] Incoming call from:', call.from);
    this.call = call;
    this.callStateManager.setState(CALL_STATES.RINGING, `Incoming from ${call.from}`);
    playCallBeep();
    
    console.log('📞 [TELNYX] Auto-answering incoming call...');
    try {
      const answerResult = await this.answerCall(call);
      if (answerResult.success) {
        console.log('✅ [TELNYX] Incoming call answered successfully');
        this.callStateManager.setState(CALL_STATES.ACTIVE, `Connected to ${call.from}`);
      } else {
        console.error('❌ [TELNYX] Failed to answer incoming call:', answerResult.error);
        this.callStateManager.setState(CALL_STATES.DISCONNECTED, 'Failed to answer incoming call');
      }
    } catch (error) {
      console.error('❌ [TELNYX] Error answering incoming call:', error);
      this.callStateManager.setState(CALL_STATES.DISCONNECTED, 'Error answering call');
    }
  }

  async answerCall(call) {
    try {
      console.log('📞 [TELNYX] Answering call:', call);
      
      const callControlId = call.call_control_id || call.id || this.currentCallControlId;
      
      if (!callControlId) {
        throw new Error('No call control ID found for call');
      }
      
      console.log('📞 [TELNYX] Answering call with control ID:', callControlId);
      
      if (!this.localStream) {
        console.log('🎤 [AUDIO] Getting microphone stream for incoming call...');
        this.localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        });
        console.log('✅ [AUDIO] Microphone stream obtained');
      }
      
      if (!this.peerConnection) {
        console.log('🔗 [WEBRTC] Setting up peer connection for incoming call...');
        this.peerConnection = new RTCPeerConnection({
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' }
          ]
        });
        
        this.localStream.getTracks().forEach(track => {
          console.log('🎤 [WEBRTC] Adding audio track to peer connection');
          this.peerConnection.addTrack(track, this.localStream);
        });
        
        this.setupPeerConnectionHandlers();
      }
      
      const response = await fetch(`https://api.telnyx.com/v2/calls/${callControlId}/actions/answer`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${TELNYX_CONFIG.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          preferred_codecs: 'OPUS,PCMU,PCMA,G722'
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Telnyx API error: ${response.status} - ${JSON.stringify(errorData)}`);
      }
      
      const result = await response.json();
      console.log('✅ [TELNYX] Call answered successfully via API:', result);
      
      this.callStateManager.setState(CALL_STATES.ACTIVE);
      this.callStateManager.handleCallFlowEvent('answered');
      
      return { success: true, data: result };
    } catch (error) {
      console.error('❌ [TELNYX] Failed to answer call:', error);
      this.callStateManager.setState(CALL_STATES.DISCONNECTED, 'Failed to answer');
      return { success: false, error: error.message };
    }
  }

  handleCallStateChange(call) {
    console.log('📞 [TELNYX] Call state changed to:', call.state);
    
    switch (call.state) {
      case 'new':
        this.callStateManager.setState(CALL_STATES.DIALING);
        break;
      case 'ringing':
        this.callStateManager.setState(CALL_STATES.RINGING);
        break;
      case 'answered':
        this.callStateManager.setState(CALL_STATES.ACTIVE);
        break;
      case 'ended':
        this.callStateManager.setState(CALL_STATES.DISCONNECTED);
        break;
      case 'failed':
        this.callStateManager.setState(CALL_STATES.DISCONNECTED, 'Call failed');
        break;
    }
  }

  handleCallEnded(call) {
    console.log('📞 [TELNYX] Call ended:', call);
    this.call = null;
    this.callStateManager.setState(CALL_STATES.DISCONNECTED);
    stopAudioLevelMonitoring();
    this.stopCallQualityMonitoring();
  }
}