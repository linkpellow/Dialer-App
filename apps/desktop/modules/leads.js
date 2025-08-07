// Leads management module (continued)
import { getLeadLocalTime } from './timezone.js';

export class LeadsManager {
  constructor(apiClient) {
    this.apiClient = apiClient;
    this.allLeads = [];
    this.selectedLead = null;
    this.currentLeadIndex = 0;
  }

  async loadLeads() {
    try {
      console.log('📋 [LEADS] Loading leads from API...');
      
      const leadCount = document.getElementById('leadCount');
      const contactsList = document.getElementById('contactsList');
      
      if (leadCount) leadCount.textContent = 'Loading leads...';
      if (contactsList) contactsList.innerHTML = '<div style="text-align: center; padding: 20px; color: #8E8E93;">Loading leads from database...</div>';
      
      const response = await this.apiClient.loadLeads();
      console.log('📋 [LEADS] API response received');
      
      this.allLeads = response.data || [];
      console.log(`📋 [LEADS] Loaded ${this.allLeads.length} leads from database`);
      
      if (this.allLeads.length > 0) {
        console.log('📋 [LEADS] First lead sample:', this.allLeads[0]);
      }
      
      if (leadCount) leadCount.textContent = `${this.allLeads.length} leads available`;
      
      this.populateContactsList(this.allLeads);
      
      console.log(`✅ [LEADS] Successfully loaded and displayed ${this.allLeads.length} leads`);
      return this.allLeads;
    } catch (error) {
      console.error('❌ [LEADS] Error loading leads:', error);
      
      const leadCount = document.getElementById('leadCount');
      const contactsList = document.getElementById('contactsList');
      
      if (leadCount) leadCount.textContent = 'Error loading leads';
      if (contactsList) contactsList.innerHTML = '<div style="text-align: center; padding: 20px; color: #FF3B30;">Failed to load leads. Please try again.</div>';
      
      throw error;
    }
  }

  populateContactsList(leads) {
    console.log(`📋 [CONTACTS] Populating contacts list with ${leads.length} leads`);
    
    const contactsList = document.getElementById('contactsList');
    if (!contactsList) return;
    
    contactsList.innerHTML = '';
    
    const fragment = document.createDocumentFragment();
    
    leads.forEach((lead, index) => {
      const contactItem = document.createElement('div');
      contactItem.className = 'contact-item';
      contactItem.dataset.leadId = lead.id;
      
      const name = lead.name || `${lead.firstName || ''} ${lead.lastName || ''}`.trim() || 'Unknown Lead';
      const phone = lead.phoneNumber || lead.phone || lead.primaryPhone || 'No phone';
      const status = lead.status || 'new';
      
      contactItem.innerHTML = `
        <div class="contact-name">${name}</div>
        <div class="contact-phone">${phone}</div>
        <div class="contact-status">
          <span class="status-badge ${status}">${status}</span>
        </div>
      `;
      
      contactItem.addEventListener('click', () => this.selectLead(lead));
      fragment.appendChild(contactItem);
      
      if (leads.length > 100 && index % 100 === 0) {
        console.log(`📋 [CONTACTS] Processed ${index + 1}/${leads.length} leads...`);
      }
    });
    
    contactsList.appendChild(fragment);
    console.log(`✅ [CONTACTS] Successfully populated ${leads.length} contacts`);
  }

  selectLead(lead) {
    console.log('🎯 [LEADS] selectLead called with:', lead);
    this.selectedLead = lead;
    
    const normalizedId = lead.id || lead.leadId;
    const leadIndex = this.allLeads.findIndex(l => l.id === normalizedId);
    if (leadIndex !== -1) {
      this.currentLeadIndex = leadIndex;
    }
    
    document.querySelectorAll('.contact-item').forEach(item => {
      item.classList.remove('selected');
    });
    
    const selectedItem = document.querySelector(`[data-lead-id="${normalizedId}"]`);
    if (selectedItem) {
      selectedItem.classList.add('selected');
    }
    
    const leadNameDisplay = document.getElementById('leadNameDisplay');
    if (leadNameDisplay) {
      const name = lead.name || 'Unknown Lead';
      leadNameDisplay.textContent = name;
    }
    
    const phoneDisplay = document.getElementById('phoneDisplay');
    const phone = lead.phone || '';
    if (phoneDisplay) {
      phoneDisplay.value = phone;
    }
    
    this.updateTimeDisplay();
    
    const keypadTab = document.getElementById('keypadTab');
    if (keypadTab) keypadTab.classList.add('active');
    
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.classList.remove('active');
    });
    const keypadNavTab = document.querySelector('[data-tab="keypad"]');
    if (keypadNavTab) keypadNavTab.classList.add('active');
  }

  updateTimeDisplay() {
    const timeDisplay = document.getElementById('timeDisplay');
    if (!timeDisplay) return;
    
    if (this.selectedLead) {
      timeDisplay.textContent = getLeadLocalTime(this.selectedLead);
    } else {
      const timeString = new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      timeDisplay.textContent = `${timeString} PST`;
    }
  }

  searchContacts(query) {
    const filteredLeads = this.allLeads.filter(lead => {
      const name = (lead.name || `${lead.firstName || ''} ${lead.lastName || ''}`).toLowerCase();
      const phone = (lead.phoneNumber || lead.phone || lead.primaryPhone || '').toLowerCase();
      const email = (lead.email || '').toLowerCase();
      
      return name.includes(query.toLowerCase()) || 
             phone.includes(query.toLowerCase()) || 
             email.includes(query.toLowerCase());
    });
    
    this.populateContactsList(filteredLeads);
  }

  getCurrentLead() {
    return this.allLeads[this.currentLeadIndex];
  }

  getNextLead() {
    if (this.currentLeadIndex < this.allLeads.length - 1) {
      return this.allLeads[this.currentLeadIndex + 1];
    }
    return null;
  }

  advanceToNextLead() {
    this.currentLeadIndex++;
    if (this.currentLeadIndex >= this.allLeads.length) {
      this.currentLeadIndex = 0;
      return false;
    }
    return true;
  }
}