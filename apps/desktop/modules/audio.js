// Audio management module
let audioContext = null;
let analyser = null;
let microphone = null;
let dataArray = null;
let audioLevelInterval = null;
let micEnabled = true;

export function playSFX(sfxFile) {
  try {
    const fullPath = `../../SFX/${sfxFile}`;
    console.log(`🔊 [SFX] Playing: ${sfxFile}`);
    
    const audio = new Audio(fullPath);
    audio.volume = 0.3;
    
    audio.play().catch(error => {
      console.error(`❌ [SFX] Error playing ${sfxFile}:`, error);
    });
  } catch (error) {
    console.error(`❌ [SFX] Error loading ${sfxFile}:`, error);
  }
}

export function playCallBeep() {
  playSFX('call-initiated.wav');
}

export function playHangupBeep() {
  playSFX('call-hangup.wav');
}

export function playErrorBeep() {
  playSFX('error.wav');
}

export function playNumberBeep() {
  playSFX('ui-buttons.wav');
}

export function playSpecialKeyBeep() {
  playSFX('ui-buttons.wav');
}

export function initializeAudioContext() {
  try {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    const bufferLength = analyser.frequencyBinCount;
    dataArray = new Uint8Array(bufferLength);
    console.log('✅ [AUDIO] Audio context initialized');
  } catch (error) {
    console.error('❌ [AUDIO] Failed to initialize audio context:', error);
  }
}

export function startAudioLevelMonitoring(localStream) {
  if (!audioContext || !analyser || !localStream) return;
  
  try {
    const source = audioContext.createMediaStreamSource(localStream);
    source.connect(analyser);
    
    audioLevelInterval = setInterval(() => {
      analyser.getByteFrequencyData(dataArray);
      
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const average = sum / dataArray.length;
      const level = Math.min(100, (average / 255) * 100);
      
      updateAudioLevelBar(level);
    }, 100);
    
    console.log('✅ [AUDIO] Audio level monitoring started');
  } catch (error) {
    console.error('❌ [AUDIO] Failed to start audio level monitoring:', error);
  }
}

export function stopAudioLevelMonitoring() {
  if (audioLevelInterval) {
    clearInterval(audioLevelInterval);
    audioLevelInterval = null;
    updateAudioLevelBar(0);
    console.log('✅ [AUDIO] Audio level monitoring stopped');
  }
}

function updateAudioLevelBar(level) {
  const audioLevelBar = document.getElementById('audioLevelBar');
  if (audioLevelBar) {
    audioLevelBar.style.width = `${level}%`;
  }
}

export function toggleMicrophone(localStream) {
  micEnabled = !micEnabled;
  console.log('🎤 [AUDIO] Microphone toggled:', micEnabled ? 'ENABLED' : 'DISABLED');
  
  const micToggleBtn = document.getElementById('micToggleBtn');
  if (micToggleBtn) {
    const span = micToggleBtn.querySelector('span');
    if (span) {
      span.textContent = micEnabled ? 'Disable' : 'Enable';
    }
    
    micToggleBtn.className = micToggleBtn.className.replace(/enabled|disabled/g, '');
    micToggleBtn.classList.add(micEnabled ? 'enabled' : 'disabled');
  }
  
  if (localStream) {
    localStream.getAudioTracks().forEach(track => {
      track.enabled = micEnabled;
    });
  }
  
  if (micEnabled) {
    startAudioLevelMonitoring(localStream);
  } else {
    stopAudioLevelMonitoring();
  }
  
  return micEnabled;
}

export function updateCallQuality(quality) {
  const qualityIndicator = document.getElementById('callQualityIndicator');
  if (qualityIndicator) {
    const dot = qualityIndicator.querySelector('.quality-dot');
    const text = qualityIndicator.querySelector('span:last-child');
    
    if (dot && text) {
      dot.className = 'quality-dot ' + quality;
      text.textContent = quality.charAt(0).toUpperCase() + quality.slice(1);
    }
  }
}

export function getCallQualityFromStats(stats) {
  if (!stats) return 'good';
  return 'good';
}

export function isMicEnabled() {
  return micEnabled;
}

export function initializeAudioControls(onToggle) {
  console.log('🎤 [AUDIO] Initializing audio controls...');
  
  const micToggleBtn = document.getElementById('micToggleBtn');
  if (micToggleBtn) {
    micToggleBtn.addEventListener('click', onToggle);
  }
  
  initializeAudioContext();
  console.log('✅ [AUDIO] Audio controls initialized');
}