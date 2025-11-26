/**
 * TabManager - Manage tabbed interface
 */

export class TabManager {
  constructor() {
    this.currentTab = 'input';
    this.tabs = [];
    this.panels = [];
  }

  init() {
    this.tabs = document.querySelectorAll('.tab-btn');
    this.panels = document.querySelectorAll('.tab-panel');
    
    this.tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        const tabName = tab.dataset.tab;
        this.switchTab(tabName);
      });
    });
  }

  switchTab(tabName) {
    // Hide all panels
    this.panels.forEach(panel => {
      panel.style.display = 'none';
      panel.classList.remove('active');
    });
    
    // Deactivate all tabs
    this.tabs.forEach(tab => {
      tab.classList.remove('active');
      tab.setAttribute('aria-selected', 'false');
    });
    
    // Show selected panel
    const panel = document.getElementById(`${tabName}-panel`);
    if (panel) {
      panel.style.display = 'block';
      panel.classList.add('active');
    }
    
    // Activate selected tab
    const tab = document.querySelector(`[data-tab="${tabName}"]`);
    if (tab) {
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
    }
    
    this.currentTab = tabName;
  }

  getCurrentTab() {
    return this.currentTab;
  }

  next() {
    const tabNames = ['input', 'voice', 'process', 'export', 'analytics'];
    const currentIndex = tabNames.indexOf(this.currentTab);
    const nextIndex = (currentIndex + 1) % tabNames.length;
    this.switchTab(tabNames[nextIndex]);
  }

  previous() {
    const tabNames = ['input', 'voice', 'process', 'export', 'analytics'];
    const currentIndex = tabNames.indexOf(this.currentTab);
    const prevIndex = (currentIndex - 1 + tabNames.length) % tabNames.length;
    this.switchTab(tabNames[prevIndex]);
  }
}
