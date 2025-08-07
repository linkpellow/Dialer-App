// Power Dialer module
import { CALL_DEBOUNCE_TIME } from './config.js';
import { playCallBeep, playErrorBeep, playHangupBeep } from './audio.js';

export class PowerDialer {
  constructor(leadsManager, callManager, apiClient) {
    this.leadsManager = leadsManager;
    this.callManager = callManager;
    this.apiClient = apiClient;
    this.enabled = false;
    this.isDialing = false;
    this.lastDialedNumber = null;
    this.lastDialedTime = 0;
  }

  toggle(checked) {
    this.enabled = checked;
    console.log('Power dialer:', this.enabled ? 'enabled' : 'disabled');
    
    this.updateVisualState();
    
    if (this.enabled) {
      this.leadsManager.currentLeadIndex = 0;
      
      if (this.leadsManager.allLeads.length > 0) {
        console.log('Power dialer starting from lead 1 of', this.leadsManager.allLeads.length, 'leads');
        this.start();
      } else {
        console.log('No leads loaded, loading leads first...');
        this.leadsManager.loadLeads().then(() => {
          if (this.enabled && this.leadsManager.allLeads.length > 0) {
            console.log('Leads loaded, starting power dialer from lead 1 of', this.leadsManager.allLeads.length);
            this.start();
          }
        }).catch(error => {
          console.error('Error loading leads for power dialer:', error);
          this.stop();
        });
      }
    } else {
      this.stop();
    }
  }

  updateVisualState() {
    const toggleLabel = document.querySelector('.toggle-label');
    const powerDialerToggle = document.getElementById('powerDialerToggle');
    
    if (toggleLabel) {
      toggleLabel.style.color = this.enabled ? '#34C759' : '#8E8E93';
    }
    
    if (powerDialerToggle) {
      powerDialerToggle.checked = this.enabled;
    }
  }

  async start() {
    if (!this.enabled) return;
    
    console.log('🚨 [POWER-DIALER] Starting power dialing');
    
    const isValid = await this.apiClient.validateToken();
    if (!isValid) {
      console.log('🚨 [AUTH] BLOCKED - Invalid token for power dialer');
      playErrorBeep();
      this.stop();
      return;
    }
    
    if (this.leadsManager.allLeads.length === 0) {
      console.log('No leads loaded yet, waiting...');
      playErrorBeep();
      return;
    }
    
    this.isDialing = true;
    playCallBeep();
    
    const currentLead = this.leadsManager.getCurrentLead();
    if (currentLead) {
      console.log('🔄 [AUTO-DIALER] Selecting lead:', currentLead.name || currentLead.id);
      this.leadsManager.selectLead(currentLead);
      
      const phoneNumber = currentLead.phone || currentLead.phoneNumber || currentLead.primaryPhone || '';
      console.log('🔄 [AUTO-DIALER] Phone number extracted:', phoneNumber);
      
      if (!phoneNumber) {
        console.log('⚠️ [AUTO-DIALER] No phone number for lead, skipping to next');
        playErrorBeep();
        setTimeout(() => this.advanceToNext(), 100);
        return;
      }
      
      if (!this.shouldInitiateCall(phoneNumber)) {
        console.log('🚨 [AUTO-DIALER] Call blocked by debouncing, retrying in 1 second');
        playErrorBeep();
        setTimeout(() => this.start(), 1000);
        return;
      }
      
      this.callManager.startCall(phoneNumber, currentLead.id).then(() => {
        console.log('✅ [AUTO-DIALER] Call initiated successfully for:', currentLead.name);
      }).catch((error) => {
        console.error('❌ [AUTO-DIALER] Failed to start call for:', currentLead.name, error);
        playErrorBeep();
        setTimeout(() => this.advanceToNext(), 2000);
      });
    } else {
      console.error('❌ [AUTO-DIALER] No lead found at index:', this.leadsManager.currentLeadIndex);
      this.stop();
      playErrorBeep();
    }
  }

  stop() {
    this.isDialing = false;
    console.log('Power dialing stopped');
    
    playHangupBeep();
    
    const callStatus = document.getElementById('callStatus');
    if (callStatus) {
      callStatus.textContent = 'Power dialer stopped';
      callStatus.className = 'call-status';
    }
    
    this.leadsManager.currentLeadIndex = 0;
    
    const powerDialerToggle = document.getElementById('powerDialerToggle');
    if (powerDialerToggle) {
      powerDialerToggle.checked = false;
    }
    this.enabled = false;
    this.updateVisualState();
  }

  async advanceToNext() {
    console.log('🚨 [POWER-DIALER] Advancing to next lead');
    
    if (!this.enabled || !this.isDialing) {
      console.log('🚨 [POWER-DIALER] Not active, skipping advance');
      return;
    }
    
    const isValid = await this.apiClient.validateToken();
    if (!isValid) {
      console.log('🚨 [AUTH] BLOCKED - Invalid token for power dialer advancement');
      playErrorBeep();
      this.stop();
      return;
    }
    
    const hasNext = this.leadsManager.advanceToNextLead();
    
    if (!hasNext) {
      console.log('🎉 [AUTO-DIALER] Reached end of lead list - power dialing complete!');
      playHangupBeep();
      this.stop();
      return;
    }
    
    console.log('🔄 [AUTO-DIALER] Advancing to lead', this.leadsManager.currentLeadIndex + 1, 'of', this.leadsManager.allLeads.length);
    
    const nextLead = this.leadsManager.getCurrentLead();
    if (nextLead) {
      console.log('🔄 [AUTO-DIALER] Selecting next lead:', nextLead.name || nextLead.id);
      this.leadsManager.selectLead(nextLead);
      
      const phoneNumber = nextLead.phone || nextLead.phoneNumber || nextLead.primaryPhone || '';
      console.log('🔄 [AUTO-DIALER] Next lead phone number:', phoneNumber);
      
      if (!phoneNumber) {
        console.log('⚠️ [AUTO-DIALER] No phone number for next lead, skipping');
        setTimeout(() => this.advanceToNext(), 100);
        return;
      }
      
      if (!this.shouldInitiateCall(phoneNumber)) {
        console.log('🚨 [AUTO-DIALER] Advance call blocked by debouncing, retrying in 1 second');
        setTimeout(() => this.advanceToNext(), 1000);
        return;
      }
      
      this.callManager.startCall(phoneNumber, nextLead.id).then(() => {
        console.log('✅ [AUTO-DIALER] Next call initiated successfully for:', nextLead.name);
      }).catch((error) => {
        console.error('❌ [AUTO-DIALER] Failed to start next call for:', nextLead.name, error);
        setTimeout(() => this.advanceToNext(), 2000);
      });
    } else {
      console.error('❌ [AUTO-DIALER] No lead found at index:', this.leadsManager.currentLeadIndex);
      this.stop();
    }
  }

  shouldInitiateCall(phoneNumber) {
    const now = Date.now();
    console.log('🚨 [POWER-DIALER] shouldInitiateCall check for:', phoneNumber);
    
    if (this.lastDialedNumber === phoneNumber && (now - this.lastDialedTime) < CALL_DEBOUNCE_TIME) {
      console.log('🚨 [POWER-DIALER] BLOCKED - Duplicate call within debounce window');
      return false;
    }
    
    this.lastDialedNumber = phoneNumber;
    this.lastDialedTime = now;
    console.log('🚨 [POWER-DIALER] ALLOWED - Call can proceed');
    return true;
  }
}