/**
 * Toast - Notification system
 */

export function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toastContainer');
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'alert');
  
  const icon = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  }[type] || 'ℹ';
  
  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <span class="toast-message">${message}</span>
  `;
  
  container.appendChild(toast);
  
  // Trigger animation
  setTimeout(() => toast.classList.add('show'), 10);
  
  // Auto remove
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

export function showLoadingToast(message) {
  const container = document.getElementById('toastContainer');
  
  const toast = document.createElement('div');
  toast.className = 'toast toast-loading';
  toast.id = 'loadingToast';
  
  toast.innerHTML = `
    <span class="toast-spinner"></span>
    <span class="toast-message">${message}</span>
  `;
  
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  
  return {
    update: (newMessage) => {
      const msg = toast.querySelector('.toast-message');
      if (msg) msg.textContent = newMessage;
    },
    close: () => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }
  };
}
