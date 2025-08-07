// Theme management module
export class ThemeManager {
  constructor() {
    this.currentTheme = {
      backgroundColor: '#000000',
      textColor: '#ffffff',
      accentColor: '#007bff',
      primaryColor: '#007bff'
    };
  }

  applyTheme(theme) {
    const root = document.documentElement;
    
    root.style.setProperty('--accent-color', theme.accentColor, 'important');
    root.style.setProperty('--primary-color', theme.primaryColor || theme.accentColor, 'important');
    root.style.setProperty('--background-color', theme.backgroundColor, 'important');
    root.style.setProperty('--text-color', theme.textColor, 'important');
    
    document.body.style.setProperty('--accent-color', theme.accentColor, 'important');
    document.body.style.setProperty('--primary-color', theme.primaryColor || theme.accentColor, 'important');
    document.body.style.setProperty('--background-color', theme.backgroundColor, 'important');
    document.body.style.setProperty('--text-color', theme.textColor, 'important');
    
    document.body.style.transform = 'translateZ(0)';
    
    let themeStyle = document.getElementById('dynamic-theme-style');
    if (!themeStyle) {
      themeStyle = document.createElement('style');
      themeStyle.id = 'dynamic-theme-style';
      document.head.appendChild(themeStyle);
    }
    
    themeStyle.textContent = `
      :root {
        --accent-color: ${theme.accentColor} !important;
        --primary-color: ${theme.primaryColor || theme.accentColor} !important;
        --background-color: ${theme.backgroundColor} !important;
        --text-color: ${theme.textColor} !important;
      }
      
      body::before {
        box-shadow: 
          0 30px 60px rgba(0, 0, 0, 0.5),
          0 0 30px ${theme.accentColor} !important,
          0 0 60px ${theme.primaryColor || theme.accentColor} !important;
      }
      
      body::after {
        background: linear-gradient(180deg, 
          ${theme.primaryColor || theme.accentColor} 0%, 
          ${theme.accentColor} 50%, 
          ${theme.backgroundColor} 100%) !important;
      }
    `;
    
    document.body.style.backgroundColor = theme.backgroundColor;
    localStorage.setItem('dialerTheme', JSON.stringify(theme));
    
    console.log('🎨 Theme applied:', theme);
  }

  loadSavedTheme() {
    const savedTheme = localStorage.getItem('dialerTheme');
    if (savedTheme) {
      try {
        const parsedTheme = JSON.parse(savedTheme);
        this.currentTheme = { ...this.currentTheme, ...parsedTheme };
        console.log('🎨 [THEME] Loading saved theme:', this.currentTheme);
        this.applyTheme(this.currentTheme);
      } catch (error) {
        console.error('🎨 [THEME] Error loading saved theme:', error);
        this.applyTheme(this.currentTheme);
      }
    } else {
      console.log('🎨 [THEME] No saved theme found, using defaults');
      this.applyTheme(this.currentTheme);
    }
    this.updateColorPickers();
  }

  updateColorPickers() {
    const bgColorPicker = document.getElementById('bgColorPicker');
    const textColorPicker = document.getElementById('textColorPicker');
    const accentColorPicker = document.getElementById('accentColorPicker');
    const bgColorInput = document.getElementById('bgColorInput');
    const textColorInput = document.getElementById('textColorInput');
    const accentColorInput = document.getElementById('accentColorInput');
    
    if (bgColorPicker) bgColorPicker.value = this.currentTheme.backgroundColor;
    if (textColorPicker) textColorPicker.value = this.currentTheme.textColor;
    if (accentColorPicker) accentColorPicker.value = this.currentTheme.accentColor;
    if (bgColorInput) bgColorInput.value = this.currentTheme.backgroundColor;
    if (textColorInput) textColorInput.value = this.currentTheme.textColor;
    if (accentColorInput) accentColorInput.value = this.currentTheme.accentColor;
  }

  resetTheme() {
    this.currentTheme = {
      backgroundColor: '#000000',
      textColor: '#ffffff',
      accentColor: '#007bff',
      primaryColor: '#007bff'
    };
    this.applyTheme(this.currentTheme);
    this.updateColorPickers();
  }
}