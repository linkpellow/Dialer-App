// API communication module
import config from '../config.js';

export class ApiClient {
  constructor() {
    this.token = null;
    this.baseUrl = config.api.baseUrl;
  }

  setToken(token) {
    this.token = token;
  }

  async request(method, endpoint, data = null) {
    const url = `${this.baseUrl}${endpoint}`;
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(this.token && { 'Authorization': `Bearer ${this.token}` })
      }
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    try {
      const response = await fetch(url, options);
      const contentType = response.headers.get("content-type");

      if (response.ok && contentType && contentType.includes("application/json")) {
        return await response.json();
      } else {
        const text = await response.text();
        throw new Error(`Unexpected response: ${text}`);
      }
    } catch (error) {
      console.error('API request error:', error);
      throw error;
    }
  }

  async login(email, password) {
    return this.request('POST', '/auth/login', { email, password });
  }

  async validateToken() {
    try {
      const response = await this.request('GET', '/auth/validate');
      // Current backend returns `{ user: { ... } }` when token is valid.
      // Consider any truthy response value as valid.
      if (response && (response.valid === true || response.user)) {
        return true;
      }
      return false;
    } catch (error) {
      console.log('Token validation failed:', error.message);
      return false;
    }
  }

  async loadLeads() {
    return this.request('GET', '/leads');
  }
}