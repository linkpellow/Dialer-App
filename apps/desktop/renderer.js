// Main renderer file - ties all modules together
import { ApiClient } from './modules/api.js';
import { WebSocketManager } from './modules/websocket.js';
import { CallStateManager } from './modules/call-state.js';
import { TelnyxManager } from './modules/telnyx.js';
import { LeadsManager } from './modules/leads.js';
import { PowerDialer } from './modules/power-dialer.js';
import { ThemeManager } from './modules/theme.js';
import { CallManager } from './modules/call-manager.js';
import * as audio from './modules/audio.js';

// Initialize managers
const apiClient = new ApiClient();
const websocketManager = new WebSocketManager();
const callStateManager = new CallStateManager();
const telnyxManager = new TelnyxManager(callStateManager);
const leadsManager = new LeadsManager(apiClient);
const themeManager = new ThemeManager();
const callManager = new CallManager(telnyxManager, callStateManager, websocketManager, apiClient);
const powerDialer = new PowerDialer(leadsManager, callManager, apiClient);

// Global state
let token = null;
let timeUpdateInterval = null;

// DOM elements
const loginScreen = document.getElementById('loginScreen');
const mainScreen = document.getElementById('mainScreen');
const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const loginError = document.getElementById('loginError');
const phoneDisplay = document.getElementById('phoneDisplay');
const dialButtons = document.querySelectorAll('.dial-btn');
const callBtn = document.getElementById('callBtn');
const hangupBtn = document.getElementById('hangupBtn');
const logoutBtn = document.getElementById('logoutBtn');
const timeDisplay = document.getElementById('timeDisplay');
const tabContents = document.querySelectorAll('.tab-content');
const navTabs = document.querySelectorAll('.nav-tab');
const contactsSearch = document.getElementById('contactsSearch');
const refreshLeadsBtn = document.getElementById('refreshLeadsBtn');
const powerDialerToggle = document.getElementById('powerDialerToggle');

// Screen management
function showLoginScreen() {
  loginScreen.classList.add('active');
  mainScreen.classList.remove('active');
  stopTimeUpdates();
}

function showMainScreen() {
  loginScreen.classList.remove('active');
  mainScreen.classList.add('active');
  startTimeUpdates();
}

// Time updates
function updateTimeDisplay() {
  leadsManager.updateTimeDisplay();
}

function startTimeUpdates() {
  if (timeUpdateInterval) {
    clearInterval(timeUpdateInterval);
  }
  updateTimeDisplay();
  timeUpdateInterval = setInterval(updateTimeDisplay, 60000);
}

function stopTimeUpdates() {
  if (timeUpdateInterval) {
    clearInterval(timeUpdateInterval);
    timeUpdateInterval = null;
  }
}

// Tab switching
function switchTab(tabName) {
  tabContents.forEach(content => {
    content.classList.remove('active');
  });
  
  const activeTab = document.getElementById(`${tabName}Tab`);
  if (activeTab) {
    activeTab.classList.add('active');
  }
  
  navTabs.forEach(tab => {
    tab.classList.remove('active');
  });
  
  const activeNavTab = document.querySelector(`[data-tab="${tabName}"]`);
  if (activeNavTab) {
    activeNavTab.classList.add('active');
  }
}

// Event Listeners
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  loginError.textContent = '';
  
  const submitButton = loginForm.querySelector('button[type="submit"]');
  const originalText = submitButton.textContent;
  submitButton.textContent = 'Logging in...';
  submitButton.disabled = true;
  
  try {
    const response = await apiClient.login(emailInput.value, passwordInput.value);
    
    token = response.token;
    localStorage.setItem('token', token);
    
    apiClient.setToken(token);
    websocketManager.setToken(token);
    // Connect WebSocket after we have a token
    websocketManager.connect();

    console.log('Login successful, token stored');
    showMainScreen();
    await leadsManager.loadLeads();
  } catch (error) {
    loginError.textContent = error.message;
  } finally {
    submitButton.textContent = originalText;
    submitButton.disabled = false;
  }
});

dialButtons.forEach(button => {
  button.addEventListener('click', () => {
    const digit = button.dataset.digit;
    
    if (!digit) return;
    
    audio.playSFX('ui-buttons.wav');
    phoneDisplay.value += digit;
    
    console.log('🔊 [AUDIO] Dial button pressed:', digit);
  });
});

const backspaceBtn = document.getElementById('backspaceBtn');
if (backspaceBtn) {
  backspaceBtn.addEventListener('click', () => {
    audio.playSFX('ui-buttons.wav');
    
    if (phoneDisplay.value.length > 0) {
      phoneDisplay.value = phoneDisplay.value.slice(0, -1);
      console.log('🔊 [AUDIO] Backspace button pressed');
    }
  });
}

callBtn.addEventListener('click', async () => {
  console.log('🚨 [CALL-BTN] Call button clicked');
  
  const isEndCallState = callBtn.classList.contains('end-call');
  
  if (isEndCallState) {
    console.log('🚨 [CALL-BTN] Handling hangup');
    audio.playSFX('call-hangup.wav');
    
    try {
      if (leadsManager.selectedLead) {
        await callManager.endCall(leadsManager.selectedLead);
      } else {
        callManager.isCallActive = false;
        callManager.transformCallButtonToCall();
      }
      
      if (powerDialer.enabled && powerDialer.isDialing) {
        powerDialer.advanceToNext();
      }
    } catch (error) {
      console.error('❌ [CALL-BTN] Error in end call:', error);
      callManager.isCallActive = false;
      callManager.transformCallButtonToCall();
    }
    return;
  }
  
  const phoneNumber = phoneDisplay.value.trim();
  
  if (!phoneNumber) {
    console.log('🚨 [CALL-BTN] No phone number entered');
    audio.playSFX('error.wav');
    
    const callStatus = document.getElementById('callStatus');
    if (callStatus) {
      callStatus.textContent = 'Please enter a phone number';
      callStatus.className = 'call-status error';
      
      setTimeout(() => {
        callStatus.textContent = 'Ready';
        callStatus.className = 'call-status idle';
      }, 3000);
    }
    return;
  }

  if (callBtn.disabled || callManager.callInProgress || callManager.isCallActive) {
    console.log('🚨 [CALL-BTN] Call button blocked - already processing');
    audio.playErrorBeep();
    return;
  }

  if (!callManager.shouldInitiateCall(phoneNumber)) {
    console.log('🚨 [CALL-BTN] Call blocked by debouncing');
    audio.playErrorBeep();
    return;
  }

  try {
    callBtn.disabled = true;
    callBtn.classList.add('calling');
    
    callStateManager.setState('DIALING', phoneNumber);
    
    const leadId = leadsManager.selectedLead ? leadsManager.selectedLead.id : null;
    
    await callManager.startCall(phoneNumber, leadId);
    
    callManager.transformCallButtonToEndCall();
    
  } catch (error) {
    console.error('Error starting call:', error);
    
    callStateManager.setState('IDLE');
    callBtn.classList.remove('calling');
    callBtn.disabled = false;
    
    const callStatus = document.getElementById('callStatus');
    if (callStatus) {
      callStatus.textContent = 'Call failed';
      callStatus.className = 'call-status error';
      
      setTimeout(() => {
        callStatus.textContent = 'Ready';
        callStatus.className = 'call-status idle';
      }, 3000);
    }
  }
});

hangupBtn?.addEventListener('click', async () => {
  console.log('🚨 [HANGUP-BTN] Hangup button clicked');
  
  try {
    if (leadsManager.selectedLead) {
      await callManager.endCall(leadsManager.selectedLead);
    } else {
      callManager.isCallActive = false;
      const callStatus = document.getElementById('callStatus');
      if (callStatus) {
        callStatus.textContent = 'Ready';
        callStatus.className = 'call-status';
      }
      callBtn.classList.remove('calling');
      callBtn.disabled = false;
    }
    
    if (powerDialer.enabled && powerDialer.isDialing) {
      powerDialer.advanceToNext();
    }
  } catch (error) {
    console.error('❌ [HANGUP-BTN] Error:', error);
  }
});

logoutBtn?.addEventListener('click', () => {
  token = null;
  leadsManager.selectedLead = null;
  localStorage.removeItem('token');
  showLoginScreen();
});

navTabs.forEach(tab => {
  tab.addEventListener('click', (e) => {
    const tabName = e.currentTarget.dataset.tab;
    switchTab(tabName);
  });
});

contactsSearch?.addEventListener('input', (e) => {
  leadsManager.searchContacts(e.target.value);
});

refreshLeadsBtn?.addEventListener('click', () => {
  leadsManager.loadLeads();
});

powerDialerToggle?.addEventListener('change', () => {
  powerDialer.toggle(powerDialerToggle.checked);
});

// Keyboard handlers
function handleSpacebarPress(event) {
  if (event.code !== 'Space') return;
  
  event.preventDefault();
  
  if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') {
    return;
  }
  
  console.log('🚨 [SPACEBAR] Pressed');
  
  if (callManager.isCallActive) {
    console.log('🚨 [SPACEBAR] Ending current call');
    if (leadsManager.selectedLead) {
      callManager.endCall(leadsManager.selectedLead);
    }
  } else if (powerDialer.enabled && powerDialer.isDialing) {
    const currentLead = leadsManager.getCurrentLead();
    if (currentLead) {
      const phoneNumber = currentLead.phone || currentLead.phoneNumber || currentLead.primaryPhone || '';
      if (phoneNumber) {
        console.log('🚨 [SPACEBAR] Starting call for', currentLead.name);
        
        if (!callManager.shouldInitiateCall(phoneNumber)) {
          console.log('🚨 [SPACEBAR] Call blocked by debouncing');
          return;
        }
        
        callManager.startCall(phoneNumber, currentLead.id);
      }
    }
  }
}

phoneDisplay?.addEventListener('keydown', (event) => {
  console.log('🔊 [KEYBOARD] Key pressed:', event.key);
  
  const allowedKeys = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '#', '+', '-', '(', ')', ' '];
  
  if (event.key === 'Backspace' || event.key === 'Delete' || event.key === 'Tab') {
    return;
  } else if (event.key === 'Enter') {
    event.preventDefault();
    console.log('🔊 [KEYBOARD] Enter pressed - initiating call');
    callBtn.click();
    return;
  } else if (event.key === 'Escape') {
    event.preventDefault();
    phoneDisplay.value = '';
    console.log('🔊 [KEYBOARD] Escape pressed - cleared phone display');
    return;
  } else if ((event.key === 'c' || event.key === 'v' || event.key === 'a' || event.key === 'z') && event.ctrlKey) {
    return;
  }
  
  if (allowedKeys.includes(event.key)) {
    if (event.key === '*' || event.key === '#') {
      audio.playSpecialKeyBeep();
    } else {
      audio.playNumberBeep();
    }
    console.log('🔊 [KEYBOARD] Allowed key pressed:', event.key);
  } else {
    event.preventDefault();
    console.log('🔊 [KEYBOARD] Blocked key:', event.key);
    audio.playErrorBeep();
  }
});

// Initialize settings
function initializeSettings() {
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsModal = document.getElementById('settingsModal');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const bgColorInput = document.getElementById('bgColorInput');
  const textColorInput = document.getElementById('textColorInput');
  const accentColorInput = document.getElementById('accentColorInput');
  const bgColorPicker = document.getElementById('bgColorPicker');
  const textColorPicker = document.getElementById('textColorPicker');
  const accentColorPicker = document.getElementById('accentColorPicker');
  const applyThemeBtn = document.getElementById('applyThemeBtn');
  const resetThemeBtn = document.getElementById('resetThemeBtn');
  
  settingsBtn?.addEventListener('click', () => {
    console.log('🎨 [SETTINGS] Settings button clicked');
    settingsModal.classList.add('show');
    themeManager.updateColorPickers();
  });
  
  closeSettingsBtn?.addEventListener('click', () => {
    settingsModal.classList.remove('show');
  });
  
  settingsModal?.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
      settingsModal.classList.remove('show');
    }
  });
  
  bgColorPicker?.addEventListener('input', (e) => {
    const color = e.target.value;
    bgColorInput.value = color;
    themeManager.currentTheme.backgroundColor = color;
    themeManager.applyTheme(themeManager.currentTheme);
  });
  
  textColorPicker?.addEventListener('input', (e) => {
    const color = e.target.value;
    textColorInput.value = color;
    themeManager.currentTheme.textColor = color;
    themeManager.applyTheme(themeManager.currentTheme);
  });
  
  accentColorPicker?.addEventListener('input', (e) => {
    const color = e.target.value;
    accentColorInput.value = color;
    themeManager.currentTheme.accentColor = color;
    themeManager.currentTheme.primaryColor = color;
    themeManager.applyTheme(themeManager.currentTheme);
  });
  
  bgColorInput?.addEventListener('input', (e) => {
    const color = e.target.value;
    if (color.match(/^#[0-9A-F]{6}$/i)) {
      bgColorPicker.value = color;
      themeManager.currentTheme.backgroundColor = color;
      themeManager.applyTheme(themeManager.currentTheme);
    }
  });
  
  textColorInput?.addEventListener('input', (e) => {
    const color = e.target.value;
    if (color.match(/^#[0-9A-F]{6}$/i)) {
      textColorPicker.value = color;
      themeManager.currentTheme.textColor = color;
      themeManager.applyTheme(themeManager.currentTheme);
    }
  });
  
  accentColorInput?.addEventListener('input', (e) => {
    const color = e.target.value;
    if (color.match(/^#[0-9A-F]{6}$/i)) {
      accentColorPicker.value = color;
      themeManager.currentTheme.accentColor = color;
      themeManager.currentTheme.primaryColor = color;
      themeManager.applyTheme(themeManager.currentTheme);
    }
  });
  
  applyThemeBtn?.addEventListener('click', () => {
    themeManager.applyTheme(themeManager.currentTheme);
    settingsModal.classList.remove('show');
  });
  
  resetThemeBtn?.addEventListener('click', () => {
    themeManager.resetTheme();
  });
}

// WebSocket message handlers
function setupWebSocketHandlers() {
  websocketManager.on('selectLead', (message) => {
    console.log('👤 [WEBSOCKET] Received lead selection from CRM:', message.data);
    const leadData = message.data;
    
    const id = leadData.leadId || leadData.id;
    
    const lead = {
      id: id,
      name: leadData.name,
      phone: leadData.phone,
      email: leadData.email || '',
      state: leadData.state || '',
      city: leadData.city || '',
      zipcode: leadData.zipcode || ''
    };
    
    leadsManager.selectLead(lead);
  });
  
  websocketManager.on('initiateCall', async (message) => {
    console.log('📞 [WEBSOCKET] Processing initiate call command:', message.data);
    
    try {
      const { leadId, phone, userId, name } = message.data;
      
      console.log(`📞 [WEBSOCKET] Starting outbound call to ${phone} for lead ${name}`);
      
      callStateManager.setState('DIALING', `Calling ${name}`);
      audio.playSFX('call-initiated.wav');
      
      await callManager.startCall(phone, leadId);
      
      console.log('✅ [WEBSOCKET] Call initiated successfully');
      
    } catch (error) {
      console.error('❌ [WEBSOCKET] Error initiating call:', error);
      callStateManager.setState('IDLE', 'Call failed');
      audio.playSFX('error.wav');
    }
  });
  
  websocketManager.on('hangupCall', async (message) => {
    console.log('📞 [WEBSOCKET] Processing hangup call command:', message.data);
    
    try {
      const { leadId, callId, userId } = message.data;
      
      console.log(`📞 [WEBSOCKET] Ending call for lead ${leadId}, call ${callId}`);
      
      callStateManager.setState('DISCONNECTING', 'Ending call...');
      audio.playSFX('call-hangup.wav');
      
      await callManager.endCall(leadsManager.selectedLead);
      
      console.log('✅ [WEBSOCKET] Call ended successfully');
      
    } catch (error) {
      console.error('❌ [WEBSOCKET] Error ending call:', error);
      callStateManager.setState('IDLE', 'Hangup failed');
      audio.playSFX('error.wav');
    }
  });
  
  // Add handlers for call flow events
  ['call_initiating', 'dialing', 'ringing', 'answered', 'call_ending', 'call_ended'].forEach(event => {
    websocketManager.on(event, (message) => {
      console.log(`📞 [WEBSOCKET] Received ${event} from CRM:`, message.data);
      callStateManager.handleCallFlowEvent(event, message.data);
    });
  });
}

// Call state event handlers
function setupCallStateHandlers() {
  callStateManager.on('callActive', () => {
    callManager.transformCallButtonToEndCall();
  });
  
  callStateManager.on('callEnded', () => {
    callManager.transformCallButtonToCall();
    
    if (powerDialer.enabled && powerDialer.isDialing) {
      console.log('🔄 [AUTO-DIALER] Call ended, advancing to next lead');
      powerDialer.advanceToNext();
    }
  });
  
  callStateManager.on('callIdle', () => {
    callManager.transformCallButtonToCall();
  });
}

// Initialize the app
document.addEventListener('DOMContentLoaded', async () => {
  console.log('Crokodialer Dialer initialized');
  
  // Request microphone permissions early
  console.log('🎤 [AUDIO] Requesting microphone permissions on app launch...');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      },
      video: false
    });
    
    console.log('✅ [AUDIO] Microphone permissions granted on launch');
    stream.getTracks().forEach(track => track.stop());
    
  } catch (error) {
    console.error('❌ [AUDIO] Failed to get microphone permissions on launch:', error);
    alert('Microphone access is required for calls. Please allow microphone permissions and restart the app.');
  }
  
  // Connect WebSocket immediately
  console.log('🔧 [WEBSOCKET] Skipping immediate WebSocket connect (waiting for auth token)...');
  setupWebSocketHandlers();
  
  // Add event listeners
  document.addEventListener('keydown', handleSpacebarPress);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Backspace') {
      if (event.target === phoneDisplay) return;
      event.preventDefault();
      if (phoneDisplay.value.length > 0) {
        phoneDisplay.value = phoneDisplay.value.slice(0, -1);
        audio.playSpecialKeyBeep();
        console.log('🔊 [KEYBOARD] Global backspace pressed');
      }
      return;
    }
    
    if (event.target === phoneDisplay) return;
    
    if (event.key === 'p' && event.ctrlKey) {
      event.preventDefault();
      console.log('🔊 [KEYBOARD] Ctrl+P pressed - toggling power dialer');
      if (powerDialerToggle) {
        powerDialerToggle.checked = !powerDialerToggle.checked;
        powerDialer.toggle(powerDialerToggle.checked);
      }
    }
    
    if (event.code === 'Space') {
      handleSpacebarPress(event);
    }
  });
  
  // Initialize subsystems
  callStateManager.initialize();
  setupCallStateHandlers();
  themeManager.loadSavedTheme();
  initializeSettings();
  audio.initializeAudioControls(() => {
    const micEnabled = audio.toggleMicrophone(telnyxManager.localStream);
    return micEnabled;
  });
  
  // Auto-focus phone display
  phoneDisplay?.focus();
  
  // Check for existing token
  const savedToken = localStorage.getItem('token') || localStorage.getItem('dialer_auth_token');
  if (savedToken) {
    token = savedToken;
    localStorage.setItem('token', token);

    apiClient.setToken(token);
    websocketManager.setToken(token);

    const isValid = await apiClient.validateToken();

    if (isValid) {
      console.log('Valid token found, auto-logging in...');
      showMainScreen();
      await leadsManager.loadLeads();
      // Connect WebSocket now that we have a valid token
      websocketManager.connect();
      phoneDisplay?.focus();
    } else {
      console.log('Invalid token, clearing storage...');
      localStorage.removeItem('token');
      localStorage.removeItem('dialer_auth_token');
      token = null;
      showLoginScreen();
    }
  } else {
    showLoginScreen();
  }
});