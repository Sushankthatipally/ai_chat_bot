// Bot configuration
const BOTS = {
  chatgpt: { name: 'ChatGPT', url: 'https://chatgpt.com/', icon: '', color: '#10a37f' },
  gemini: { name: 'Gemini', url: 'https://gemini.google.com/app', icon: '', color: '#4285f4' },
  claude: { name: 'Claude', url: 'https://claude.ai/', icon: '', color: '#d97706' },
  deepseek: { name: 'DeepSeek', url: 'https://chat.deepseek.com/', icon: '', color: '#8b5cf6' },
  copilot: { name: 'Copilot', url: 'https://copilot.microsoft.com/', icon: '', color: '#0ea5e9' }
};

// State
let activeBots = ['chatgpt', 'gemini'];
let currentLayout = 2;
let currentView = 'multi';
let debugEnabled = false;
let debugEntries = {};
let debugSendCounter = 0;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
  loadSettings();
  updatePanels();
  updateLayout();
  setupEventListeners();
});

function setupEventListeners() {
  // Layout buttons
  document.querySelectorAll('.layout-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      setLayout(parseInt(this.dataset.layout));
    });
  });

  // Sidebar toggle
  var toggleBtn = document.querySelector('.sidebar-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleSidebar);
  }
  
  // Unified prompt input - Enter to send
  var promptInput = document.getElementById('unifiedPromptInput');
  if (promptInput) {
    promptInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendToAllBots();
      }
    });
    
    // Auto-resize textarea
    promptInput.addEventListener('input', function() {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 150) + 'px';
    });
  }
  
  // Send button
  var sendBtn = document.getElementById('sendAllBtn');
  if (sendBtn) {
    sendBtn.addEventListener('click', sendToAllBots);
  }

  initDebugOverlay();
}

function loadSettings() {
  chrome.storage.local.get(['activeBots', 'currentLayout'], function(result) {
    if (result.activeBots) {
      activeBots = result.activeBots;
    }
    if (result.currentLayout) {
      currentLayout = result.currentLayout;
    }
    updatePanels();
    updateLayout();
    updateBotSelectorCheckboxes();
  });
}

function saveSettings() {
  chrome.storage.local.set({
    activeBots: activeBots,
    currentLayout: currentLayout
  });
}

function updateBotSelectorCheckboxes() {
  document.querySelectorAll('.bot-option input').forEach(function(checkbox) {
    checkbox.checked = activeBots.indexOf(checkbox.value) > -1;
  });
}

function updatePanels() {
  var container = document.getElementById('chatContainer');
  container.innerHTML = '';

  activeBots.forEach(function(botId) {
    var bot = BOTS[botId];
    if (!bot) return;

    var panel = document.createElement('div');
    panel.className = 'chat-panel';
    panel.id = 'panel-' + botId;
    panel.innerHTML =
      '<div class="panel-header ' + botId + '-bg">' +
        '<div class="panel-title">' +
          '<span class="panel-icon">' + bot.icon + '</span>' +
          '<span>' + bot.name + '</span>' +
        '</div>' +
        '<div class="panel-actions">' +
          '<button class="panel-btn" onclick="refreshPanel(\'' + botId + '\')" title="Refresh"></button>' +
          '<button class="panel-btn" onclick="openExternal(\'' + botId + '\')" title="Open in new tab"></button>' +
          '<button class="panel-btn" onclick="removePanel(\'' + botId + '\')" title="Remove"></button>' +
        '</div>' +
      '</div>' +
      '<iframe class="chat-frame" id="frame-' + botId + '" src="' + bot.url + '"></iframe>';
    
    container.appendChild(panel);
  });
}

function updateLayout() {
  var container = document.getElementById('chatContainer');
  container.className = 'chat-container layout-' + currentLayout;

  document.querySelectorAll('.layout-btn').forEach(function(btn) {
    btn.classList.remove('active');
    if (parseInt(btn.dataset.layout) === currentLayout) {
      btn.classList.add('active');
    }
  });
}

function setLayout(layout) {
  currentLayout = layout;
  updateLayout();
  saveSettings();
}

function refreshPanel(botId) {
  var frame = document.getElementById('frame-' + botId);
  if (frame) {
    frame.src = frame.src;
  }
}

function openExternal(botId) {
  var bot = BOTS[botId];
  if (bot) {
    window.open(bot.url, '_blank');
  }
}

function removePanel(botId) {
  var index = activeBots.indexOf(botId);
  if (index > -1) {
    activeBots.splice(index, 1);
    updatePanels();
    saveSettings();
  }
}

function togglePanel(botId) {
  var index = activeBots.indexOf(botId);
  if (index > -1) {
    activeBots.splice(index, 1);
  } else {
    activeBots.push(botId);
  }
  updatePanels();
  saveSettings();
}

function showMultiView() {
  currentView = 'multi';
  document.getElementById('multiView').classList.remove('hidden');
  document.getElementById('singleView').classList.add('hidden');

  document.querySelectorAll('.nav-item').forEach(function(item) {
    item.classList.remove('active');
  });
  var allInOneBtn = document.querySelector('.nav-item[data-mode="all-in-one"]');
  if (allInOneBtn) allInOneBtn.classList.add('active');
}

function showSingleBot(botId) {
  currentView = 'single';
  var bot = BOTS[botId];
  if (!bot) return;

  document.getElementById('multiView').classList.add('hidden');
  document.getElementById('singleView').classList.remove('hidden');
  document.getElementById('singleFrame').src = bot.url;

  document.querySelectorAll('.nav-item').forEach(function(item) {
    item.classList.remove('active');
  });
  var navItem = document.querySelector('.nav-item[data-bot="' + botId + '"]');
  if (navItem) navItem.classList.add('active');
}

function openBotSelector() {
  var modal = document.getElementById('botSelectorModal');
  modal.classList.remove('hidden');
  updateBotSelectorCheckboxes();
}

function closeModal() {
  document.getElementById('botSelectorModal').classList.add('hidden');
}

function applyBotSelection() {
  activeBots = [];
  document.querySelectorAll('.bot-option input:checked').forEach(function(checkbox) {
    activeBots.push(checkbox.value);
  });

  if (activeBots.length === 0) {
    activeBots = ['chatgpt'];
  }

  updatePanels();
  saveSettings();
  closeModal();
}

function toggleSidebar() {
  var sidebar = document.querySelector('.sidebar');
  sidebar.classList.toggle('collapsed');
}

// ========== UNIFIED PROMPT FUNCTIONS ==========

function sendToAllBots() {
  var promptInput = document.getElementById('unifiedPromptInput');
  var prompt = promptInput.value.trim();
  
  if (!prompt) {
    showStatus('Please enter a message', 'error');
    return;
  }
  
  showStatus('Sending to ' + activeBots.length + ' AI chatbots...', 'sending');
  
  var sentCount = 0;
  var errorCount = 0;
  var sendId = createSendId();
  var promptPreview = getPromptPreview(prompt);
  
  // Send to each active bot
  activeBots.forEach(function(botId) {
    addDebugEntry(sendId, botId, 'pending', {
      promptPreview: promptPreview,
      message: 'queued'
    });

    sendPromptToBot(botId, prompt, function(success, meta) {
      finalizeDebugEntry(sendId, botId, success, meta, promptPreview);
      if (success) {
        sentCount++;
      } else {
        errorCount++;
      }
      
      // Check if all are done
      if (sentCount + errorCount === activeBots.length) {
        if (errorCount === 0) {
          showStatus(' Sent to all ' + sentCount + ' bots!', 'success');
        } else {
          showStatus('Sent to ' + sentCount + ' bots, ' + errorCount + ' failed', 'warning');
        }
      }
    });
  });
  
  // Clear input
  promptInput.value = '';
  promptInput.style.height = 'auto';
}

function sendPromptToBot(botId, prompt, callback) {
  var bot = BOTS[botId];
  if (!bot) {
    callback(false, { error: 'Unknown bot' });
    return;
  }

  // Prefer injecting into the embedded iframe when available (app view)
  var frame = getBotFrame(botId);
  if (frame) {
    injectIntoFrame(botId, prompt, callback, frame);
    return;
  }
  
  var completed = false;
  function finish(success, meta) {
    if (completed) return;
    completed = true;
    callback(!!success, meta || {});
  }
  
  // Get all tabs and find the one matching the bot URL
  chrome.tabs.query({}, function(tabs) {
    var targetTab = null;
    
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].url && tabs[i].url.includes(bot.url.replace('https://', '').split('/')[0])) {
        targetTab = tabs[i];
        break;
      }
    }
    
    if (targetTab) {
      // Send message to content script in the tab
      chrome.tabs.sendMessage(targetTab.id, {
        action: 'injectPrompt',
        prompt: prompt
      }, function(response) {
        if (chrome.runtime.lastError) {
          var tabError = chrome.runtime.lastError.message;
          console.log('Error sending to ' + botId + ':', tabError);
          // Try injecting the script first, then fallback to iframe
          injectAndSend(targetTab.id, prompt, function(success, meta) {
            if (success) {
              meta = meta || {};
              meta.detail = appendDetail(meta.detail, 'after tab message error');
              meta.error = tabError;
              finish(true, meta);
            } else {
              var injectError = meta && meta.error ? meta.error : '';
              injectIntoFrame(botId, prompt, function(frameSuccess, frameMeta) {
                frameMeta = frameMeta || {};
                frameMeta.detail = appendDetail(frameMeta.detail, 'fallback after tab message error');
                if (tabError) {
                  frameMeta.error = tabError;
                }
                if (injectError) {
                  frameMeta.error = frameMeta.error ? frameMeta.error + '; ' + injectError : injectError;
                }
                finish(frameSuccess, frameMeta);
              }, null, 'iframe-fallback');
            }
          });
        } else {
          var ok = response && response.success;
          if (ok) {
            finish(true, { route: 'tab', detail: 'content script', message: 'sent' });
          } else {
            finish(false, { route: 'tab', detail: 'content script', error: 'content script reported failure' });
          }
        }
      });
    } else {
      // No tab found, try to inject into iframe directly
      injectIntoFrame(botId, prompt, function(frameSuccess, frameMeta) {
        frameMeta = frameMeta || {};
        frameMeta.detail = appendDetail(frameMeta.detail, 'no matching tab');
        finish(frameSuccess, frameMeta);
      });
    }
  });
}

function injectAndSend(tabId, prompt, callback) {
  chrome.scripting.executeScript({
    target: { tabId: tabId },
    files: ['prompt-injector.js']
  }, function() {
    if (chrome.runtime.lastError) {
      console.log('Script injection failed:', chrome.runtime.lastError.message);
      callback(false, { route: 'tab-inject', error: chrome.runtime.lastError.message });
      return;
    }
    
    // Now send the message
    setTimeout(function() {
      chrome.tabs.sendMessage(tabId, {
        action: 'injectPrompt',
        prompt: prompt
      }, function(response) {
        if (chrome.runtime.lastError) {
          callback(false, { route: 'tab-inject', error: chrome.runtime.lastError.message });
          return;
        }
        var ok = response && response.success;
        callback(!!ok, {
          route: 'tab-inject',
          detail: 'script injected',
          message: ok ? 'sent' : 'no confirmation'
        });
      });
    }, 100);
  });
}

function getBotFrame(botId) {
  var frame = document.getElementById('frame-' + botId);
  if (frame) return frame;
  
  var singleFrame = document.getElementById('singleFrame');
  if (singleFrame && singleFrame.src) {
    try {
      var bot = BOTS[botId];
      if (bot) {
        var host = new URL(bot.url).hostname;
        if (singleFrame.src.indexOf(host) !== -1) {
          return singleFrame;
        }
      }
    } catch (e) {
      // Ignore URL parse issues
    }
  }
  
  return null;
}

function injectIntoFrame(botId, prompt, callback, frameOverride, routeOverride) {
  var frame = frameOverride || getBotFrame(botId);
  var route = routeOverride || 'iframe';
  if (!frame) {
    callback(false, { route: route, error: 'iframe not found' });
    return;
  }
  
  try {
    // For cross-origin iframes, we need to use postMessage
    frame.contentWindow.postMessage({
      type: 'MULTI_AI_HUB_INJECT_PROMPT',
      prompt: prompt,
      autoClickSend: true
    }, '*');
    
    // We can't know if it worked, assume success
    callback(true, {
      route: route,
      detail: 'postMessage',
      message: 'sent (no confirmation)'
    });
  } catch (e) {
    console.log('Frame injection failed for ' + botId + ':', e);
    callback(false, { route: route, error: e && e.message ? e.message : 'postMessage failed' });
  }
}

function showStatus(message, type) {
  var statusEl = document.getElementById('promptStatus');
  statusEl.textContent = message;
  statusEl.className = 'prompt-status ' + type;
  
  if (type === 'success' || type === 'warning') {
    setTimeout(function() {
      statusEl.textContent = '';
      statusEl.className = 'prompt-status';
    }, 3000);
  }
}

// ========== DEBUG OVERLAY ==========

function initDebugOverlay() {
  var toggleBtn = document.getElementById('debugToggleBtn');
  var closeBtn = document.getElementById('debugCloseBtn');
  var clearBtn = document.getElementById('debugClearBtn');

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function() {
      setDebugOverlayVisible(!debugEnabled);
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', function() {
      setDebugOverlayVisible(false);
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', clearDebugOverlay);
  }
}

function setDebugOverlayVisible(visible) {
  debugEnabled = !!visible;
  var overlay = document.getElementById('debugOverlay');
  var toggleBtn = document.getElementById('debugToggleBtn');
  if (overlay) {
    overlay.classList.toggle('hidden', !debugEnabled);
  }
  if (toggleBtn) {
    toggleBtn.classList.toggle('active', debugEnabled);
  }
}

function clearDebugOverlay() {
  var body = document.getElementById('debugBody');
  if (body) {
    body.innerHTML = '';
  }
  debugEntries = {};
}

function createSendId() {
  debugSendCounter += 1;
  return Date.now().toString(36) + '-' + debugSendCounter;
}

function getPromptPreview(prompt) {
  var clean = String(prompt || '').replace(/\s+/g, ' ').trim();
  if (clean.length > 80) {
    return clean.slice(0, 77) + '...';
  }
  return clean;
}

function finalizeDebugEntry(sendId, botId, success, meta, promptPreview) {
  var status = success ? 'success' : 'error';
  var debugMeta = meta || {};
  if (!debugMeta.promptPreview && promptPreview) {
    debugMeta.promptPreview = promptPreview;
  }

  if (!success && !debugMeta.error && !debugMeta.message) {
    debugMeta.message = 'failed';
  }

  if (success && !debugMeta.message) {
    debugMeta.message = 'sent';
  }

  addDebugEntry(sendId, botId, status, debugMeta);
}

function addDebugEntry(sendId, botId, status, meta) {
  var body = document.getElementById('debugBody');
  if (!body) return;

  var key = sendId + ':' + botId;
  var entry = debugEntries[key];

  if (!entry) {
    entry = document.createElement('div');
    entry.className = 'debug-entry';
    entry.dataset.key = key;
    entry.innerHTML =
      '<div class="debug-title">' +
        '<span class="debug-bot"></span>' +
        '<span class="debug-status"></span>' +
      '</div>' +
      '<div class="debug-meta"></div>' +
      '<div class="debug-message"></div>';
    debugEntries[key] = entry;
    body.prepend(entry);
  }

  entry.className = 'debug-entry status-' + status;

  var botName = (BOTS[botId] && BOTS[botId].name) ? BOTS[botId].name : botId;
  entry.querySelector('.debug-bot').textContent = botName;
  entry.querySelector('.debug-status').textContent = String(status || '').toUpperCase();

  var promptPreview = meta && meta.promptPreview ? meta.promptPreview : entry.dataset.promptPreview;
  if (meta && meta.promptPreview) {
    entry.dataset.promptPreview = meta.promptPreview;
  }

  var metaText = '';
  if (meta && meta.route) metaText += 'route: ' + meta.route;
  if (meta && meta.detail) metaText += (metaText ? ' • ' : '') + meta.detail;
  entry.querySelector('.debug-meta').textContent = metaText;

  var message = '';
  if (meta && meta.error) {
    message = 'error: ' + meta.error;
  } else if (meta && meta.message) {
    message = meta.message;
  } else if (promptPreview) {
    message = 'prompt: "' + promptPreview + '"';
  }
  entry.querySelector('.debug-message').textContent = message;

  if (status === 'error') {
    setDebugOverlayVisible(true);
  }
}

function appendDetail(existing, extra) {
  if (!extra) return existing || '';
  if (!existing) return extra;
  return existing + '; ' + extra;
}
