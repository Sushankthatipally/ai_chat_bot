// DOM Elements
const promptInput = document.getElementById('promptInput');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');
const charCount = document.getElementById('charCount');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettings = document.getElementById('closeSettings');
const toastContainer = document.getElementById('toastContainer');
const openAllBtn = document.getElementById('openAllBtn');
const closeAllBtn = document.getElementById('closeAllBtn');
const refreshAllBtn = document.getElementById('refreshAllBtn');

// AI Configuration
const aiConfig = {
  chatgpt: {
    name: 'ChatGPT',
    url: 'https://chatgpt.com',
    selectors: {
      input: '#prompt-textarea',
      button: 'button[data-testid="send-button"]'
    },
    tabId: null
  },
  gemini: {
    name: 'Gemini',
    url: 'https://gemini.google.com',
    selectors: {
      input: '.ql-editor[contenteditable="true"]',
      button: 'button[aria-label*="Send"]'
    },
    tabId: null
  },
  claude: {
    name: 'Claude',
    url: 'https://claude.ai/new',
    selectors: {
      input: 'div[contenteditable="true"]',
      button: 'button[aria-label="Send Message"]'
    },
    tabId: null
  },
  copilot: {
    name: 'Copilot',
    url: 'https://copilot.microsoft.com',
    selectors: {
      input: 'textarea',
      button: 'button[aria-label="Submit"]'
    },
    tabId: null
  }
};

// State
let settings = {
  theme: 'dark',
  autoSend: true,
  autoClickSend: true
};

// Initialize
document.addEventListener('DOMContentLoaded', function() {
  console.log('[Panel] Initializing...');
  loadSettings();
  setupEventListeners();
  updateCharCount();
  checkExistingTabs();
  console.log('[Panel] Initialization complete');
});

// Load settings
function loadSettings() {
  var saved = localStorage.getItem('multiAiSettings');
  if (saved) {
    settings = Object.assign({}, settings, JSON.parse(saved));
  }
  applySettings();
}

// Save settings
function saveSettings() {
  localStorage.setItem('multiAiSettings', JSON.stringify(settings));
}

// Apply settings
function applySettings() {
  document.body.setAttribute('data-theme', settings.theme);
  document.getElementById('themeSelect').value = settings.theme;
  document.getElementById('autoSend').checked = settings.autoSend;
  document.getElementById('autoClickSend').checked = settings.autoClickSend;
}

// Setup event listeners
function setupEventListeners() {
  console.log('[Panel] Setting up event listeners...');
  
  // Send button
  sendBtn.addEventListener('click', function() {
    console.log('[Panel] Send button clicked');
    sendToAll();
  });
  
  // Clear button
  clearBtn.addEventListener('click', function() {
    console.log('[Panel] Clear button clicked');
    promptInput.value = '';
    updateCharCount();
    promptInput.focus();
  });
  
  // Input handling
  promptInput.addEventListener('input', updateCharCount);
  promptInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey && settings.autoSend) {
      e.preventDefault();
      sendToAll();
    }
  });
  
  // Open tab buttons
  document.querySelectorAll('.open-tab-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var ai = btn.dataset.ai;
      var url = btn.dataset.url;
      console.log('[Panel] Open tab clicked for:', ai, url);
      openAITab(ai, url);
    });
  });
  
  // Focus tab buttons
  document.querySelectorAll('.focus-tab-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var ai = btn.dataset.ai;
      console.log('[Panel] Focus tab clicked for:', ai);
      focusAITab(ai);
    });
  });
  
  // Bulk actions
  openAllBtn.addEventListener('click', function() {
    console.log('[Panel] Open all clicked');
    openAllSelectedTabs();
  });
  
  closeAllBtn.addEventListener('click', function() {
    console.log('[Panel] Close all clicked');
    closeAllTabs();
  });
  
  refreshAllBtn.addEventListener('click', function() {
    console.log('[Panel] Refresh all clicked');
    refreshAllTabs();
  });
  
  // Settings modal
  settingsBtn.addEventListener('click', function() {
    settingsModal.classList.remove('hidden');
  });
  
  closeSettings.addEventListener('click', function() {
    settingsModal.classList.add('hidden');
  });
  
  settingsModal.addEventListener('click', function(e) {
    if (e.target === settingsModal) {
      settingsModal.classList.add('hidden');
    }
  });
  
  // Settings controls
  document.getElementById('themeSelect').addEventListener('change', function(e) {
    settings.theme = e.target.value;
    saveSettings();
    applySettings();
  });
  
  document.getElementById('autoSend').addEventListener('change', function(e) {
    settings.autoSend = e.target.checked;
    saveSettings();
  });
  
  document.getElementById('autoClickSend').addEventListener('change', function(e) {
    settings.autoClickSend = e.target.checked;
    saveSettings();
  });
  
  console.log('[Panel] Event listeners setup complete');
}

// Update character count
function updateCharCount() {
  if (!promptInput || !charCount) {
    console.warn('[Panel] Missing prompt input or char count element');
    return;
  }
  charCount.textContent = promptInput.value.length;
}

// Show toast notification
function showToast(message, type) {
  type = type || 'success';
  var toast = document.createElement('div');
  toast.className = 'toast ' + type;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  
  setTimeout(function() {
    toast.remove();
  }, 3000);
}

// Open AI tab
async function openAITab(ai, url) {
  console.log('[Panel] Opening tab for:', ai, url);
  try {
    var tab = await chrome.tabs.create({ url: url, active: false });
    aiConfig[ai].tabId = tab.id;
    updateTabStatus(ai, 'Active');
    updateStatusDot(ai, true);
    enableFocusButton(ai);
    showToast('Opened ' + aiConfig[ai].name + ' tab', 'success');
    console.log('[Panel] Tab opened successfully, ID:', tab.id);
  } catch (error) {
    console.error('[Panel] Error opening tab:', error);
    showToast('Failed to open ' + aiConfig[ai].name, 'error');
  }
}

// Focus AI tab
async function focusAITab(ai) {
  var tabId = aiConfig[ai].tabId;
  if (tabId) {
    try {
      await chrome.tabs.update(tabId, { active: true });
      var tab = await chrome.tabs.get(tabId);
      await chrome.windows.update(tab.windowId, { focused: true });
    } catch (error) {
      console.error('[Panel] Error focusing tab:', error);
      showToast('Failed to focus ' + aiConfig[ai].name + ' tab', 'error');
    }
  }
}

// Update tab status
function updateTabStatus(ai, status) {
  var capitalizedAi = ai.charAt(0).toUpperCase() + ai.slice(1);
  var statusEl = document.getElementById('status' + capitalizedAi);
  if (statusEl) {
    statusEl.textContent = status;
  }
}

// Update status dot
function updateStatusDot(ai, active) {
  var dot = document.querySelector('.status-dot[data-ai="' + ai + '"]');
  if (dot) {
    if (active) {
      dot.classList.add('active');
    } else {
      dot.classList.remove('active');
    }
  }
}

// Enable focus button
function enableFocusButton(ai) {
  var btn = document.querySelector('.focus-tab-btn[data-ai="' + ai + '"]');
  if (btn) {
    btn.disabled = false;
  }
}

// Disable focus button
function disableFocusButton(ai) {
  var btn = document.querySelector('.focus-tab-btn[data-ai="' + ai + '"]');
  if (btn) {
    btn.disabled = true;
  }
}

// Check for existing tabs
async function checkExistingTabs() {
  console.log('[Panel] Checking for existing tabs...');
  try {
    var tabs = await chrome.tabs.query({});
    
    for (var ai in aiConfig) {
      var config = aiConfig[ai];
      var hostname = new URL(config.url).hostname;
      
      for (var i = 0; i < tabs.length; i++) {
        var tab = tabs[i];
        if (tab.url && tab.url.includes(hostname)) {
          config.tabId = tab.id;
          updateTabStatus(ai, 'Active');
          updateStatusDot(ai, true);
          enableFocusButton(ai);
          console.log('[Panel] Found existing tab for:', ai, tab.id);
          break;
        }
      }
    }
  } catch (error) {
    console.error('[Panel] Error checking existing tabs:', error);
  }
}

// Open all selected tabs
async function openAllSelectedTabs() {
  console.log('[Panel] Opening all selected tabs...');
  for (var ai in aiConfig) {
    var capitalizedAi = ai.charAt(0).toUpperCase() + ai.slice(1);
    var toggle = document.getElementById('toggle' + capitalizedAi);
    if (toggle && toggle.checked && !aiConfig[ai].tabId) {
      await openAITab(ai, aiConfig[ai].url);
      await new Promise(function(resolve) { setTimeout(resolve, 300); });
    }
  }
  showToast('Opened all selected AI tabs', 'success');
}

// Close all tabs
async function closeAllTabs() {
  console.log('[Panel] Closing all tabs...');
  for (var ai in aiConfig) {
    var tabId = aiConfig[ai].tabId;
    if (tabId) {
      try {
        await chrome.tabs.remove(tabId);
        aiConfig[ai].tabId = null;
        updateTabStatus(ai, 'Not Opened');
        updateStatusDot(ai, false);
        disableFocusButton(ai);
      } catch (error) {
        console.error('[Panel] Error closing tab:', error);
      }
    }
  }
  showToast('Closed all AI tabs', 'success');
}

// Refresh all tabs
async function refreshAllTabs() {
  console.log('[Panel] Refreshing all tabs...');
  for (var ai in aiConfig) {
    var tabId = aiConfig[ai].tabId;
    if (tabId) {
      try {
        await chrome.tabs.reload(tabId);
      } catch (error) {
        console.error('[Panel] Error refreshing tab:', error);
      }
    }
  }
  showToast('Refreshed all AI tabs', 'success');
}

// Send prompt to all active AIs
async function sendToAll() {
  var prompt = promptInput.value.trim();
  console.log('[Panel] sendToAll called, prompt:', prompt);
  
  if (!prompt) {
    showToast('Please enter a prompt', 'warning');
    return;
  }
  
  sendBtn.disabled = true;
  
  var activeAIs = [];
  for (var ai in aiConfig) {
    var capitalizedAi = ai.charAt(0).toUpperCase() + ai.slice(1);
    var toggle = document.getElementById('toggle' + capitalizedAi);
    if (toggle && toggle.checked && aiConfig[ai].tabId) {
      activeAIs.push(ai);
    }
  }
  
  console.log('[Panel] Active AIs:', activeAIs);
  
  if (activeAIs.length === 0) {
    showToast('No AI tabs are open. Please open AI tabs first.', 'warning');
    sendBtn.disabled = false;
    return;
  }
  
  var successCount = 0;
  
  for (var i = 0; i < activeAIs.length; i++) {
    var ai = activeAIs[i];
    try {
      var tabId = aiConfig[ai].tabId;
      console.log('[Panel] Sending to', ai, 'tab ID:', tabId);
      
      // Check if tab still exists
      try {
        await chrome.tabs.get(tabId);
      } catch (error) {
        aiConfig[ai].tabId = null;
        updateTabStatus(ai, 'Not Opened');
        updateStatusDot(ai, false);
        disableFocusButton(ai);
        showToast(aiConfig[ai].name + ' tab was closed', 'error');
        continue;
      }
      
      // Inject the prompt
      var response = await chrome.tabs.sendMessage(tabId, {
        type: 'INJECT_PROMPT',
        prompt: prompt,
        autoClickSend: settings.autoClickSend,
        selectors: aiConfig[ai].selectors
      });
      
      console.log('[Panel] Response from', ai, ':', response);
      successCount++;
      showToast('Sent to ' + aiConfig[ai].name, 'success');
      
    } catch (error) {
      console.error('[Panel] Error sending to', ai, ':', error);
      showToast('Failed to send to ' + aiConfig[ai].name, 'error');
    }
  }
  
  if (successCount > 0) {
    promptInput.value = '';
    updateCharCount();
  }
  
  sendBtn.disabled = false;
}

// Listen for tab closures
chrome.tabs.onRemoved.addListener(function(tabId) {
  for (var ai in aiConfig) {
    if (aiConfig[ai].tabId === tabId) {
      aiConfig[ai].tabId = null;
      updateTabStatus(ai, 'Not Opened');
      updateStatusDot(ai, false);
      disableFocusButton(ai);
      console.log('[Panel] Tab closed for:', ai);
    }
  }
});

console.log('[Panel] Script loaded');
