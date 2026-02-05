// Multi-AI Hub Content Script
console.log('[Multi-AI Hub] Content script loading on:', window.location.hostname);

// Listen for messages from the extension panel
chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
  console.log('[Multi-AI Hub] Received message:', message);
  
  if (message.type === 'INJECT_PROMPT') {
    var result = injectPrompt(message.prompt, message.autoClickSend);
    sendResponse(result);
  } else if (message.type === 'PING') {
    sendResponse({ pong: true, site: window.location.hostname });
  }
  
  return true;
});

function injectPrompt(prompt, autoClickSend) {
  var hostname = window.location.hostname;
  console.log('[Multi-AI Hub] Injecting prompt on:', hostname);
  
  // ChatGPT
  if (hostname.includes('chatgpt.com')) {
    return injectChatGPT(prompt, autoClickSend);
  }
  
  // Gemini
  if (hostname.includes('gemini.google.com')) {
    return injectGemini(prompt, autoClickSend);
  }
  
  // Claude
  if (hostname.includes('claude.ai')) {
    return injectClaude(prompt, autoClickSend);
  }
  
  // Copilot
  if (hostname.includes('copilot.microsoft.com')) {
    return injectCopilot(prompt, autoClickSend);
  }
  
  console.log('[Multi-AI Hub] No handler for this site');
  return { success: false, error: 'Unsupported site' };
}

function injectChatGPT(prompt, autoClickSend) {
  console.log('[Multi-AI Hub] Injecting into ChatGPT');
  var input = document.querySelector('#prompt-textarea');
  
  if (!input) {
    console.error('[Multi-AI Hub] ChatGPT input not found');
    return { success: false, error: 'Input not found' };
  }
  
  console.log('[Multi-AI Hub] Found ChatGPT input');
  
  // Set value using React method
  var nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
  nativeSetter.call(input, prompt);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  
  console.log('[Multi-AI Hub] Prompt set in ChatGPT');
  
  if (autoClickSend) {
    setTimeout(function() {
      var btn = document.querySelector('button[data-testid="send-button"]');
      if (btn && !btn.disabled) {
        console.log('[Multi-AI Hub] Clicking ChatGPT send button');
        btn.click();
      }
    }, 300);
  }
  
  return { success: true };
}

function injectGemini(prompt, autoClickSend) {
  console.log('[Multi-AI Hub] Injecting into Gemini');
  var input = document.querySelector('.ql-editor[contenteditable="true"]');
  
  if (!input) {
    input = document.querySelector('div[contenteditable="true"]');
  }
  
  if (!input) {
    console.error('[Multi-AI Hub] Gemini input not found');
    return { success: false, error: 'Input not found' };
  }
  
  console.log('[Multi-AI Hub] Found Gemini input');
  input.innerText = prompt;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  
  if (autoClickSend) {
    setTimeout(function() {
      var btn = document.querySelector('button[aria-label*="Send"]');
      if (btn) {
        console.log('[Multi-AI Hub] Clicking Gemini send button');
        btn.click();
      }
    }, 300);
  }
  
  return { success: true };
}

function injectClaude(prompt, autoClickSend) {
  console.log('[Multi-AI Hub] Injecting into Claude');
  var input = document.querySelector('div[contenteditable="true"]');
  
  if (!input) {
    console.error('[Multi-AI Hub] Claude input not found');
    return { success: false, error: 'Input not found' };
  }
  
  console.log('[Multi-AI Hub] Found Claude input');
  input.innerText = prompt;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  
  if (autoClickSend) {
    setTimeout(function() {
      var btn = document.querySelector('button[aria-label="Send Message"]');
      if (!btn) {
        btn = document.querySelector('button[type="submit"]');
      }
      if (btn && !btn.disabled) {
        console.log('[Multi-AI Hub] Clicking Claude send button');
        btn.click();
      }
    }, 300);
  }
  
  return { success: true };
}

function injectCopilot(prompt, autoClickSend) {
  console.log('[Multi-AI Hub] Injecting into Copilot');
  var input = document.querySelector('textarea');
  
  if (!input) {
    console.error('[Multi-AI Hub] Copilot input not found');
    return { success: false, error: 'Input not found' };
  }
  
  console.log('[Multi-AI Hub] Found Copilot input');
  
  var nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
  nativeSetter.call(input, prompt);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  
  if (autoClickSend) {
    setTimeout(function() {
      var btn = document.querySelector('button[aria-label="Submit"]');
      if (!btn) {
        var buttons = document.querySelectorAll('button');
        for (var i = 0; i < buttons.length; i++) {
          if (buttons[i].querySelector('svg') && !buttons[i].disabled) {
            btn = buttons[i];
            break;
          }
        }
      }
      if (btn) {
        console.log('[Multi-AI Hub] Clicking Copilot send button');
        btn.click();
      }
    }, 300);
  }
  
  return { success: true };
}

console.log('[Multi-AI Hub] Content script ready on:', window.location.hostname);
