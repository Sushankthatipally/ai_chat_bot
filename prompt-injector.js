// Content script that runs inside each AI chat website
// Listens for messages from the extension and injects prompts

(function() {
  // Prevent multiple injections
  if (window.promptInjectorLoaded) return;
  window.promptInjectorLoaded = true;

  const hostname = window.location.hostname;

  // Selectors for different AI chat interfaces
  const AI_SELECTORS = {
    'chatgpt.com': {
      input: '#prompt-textarea, textarea[data-id="root"], div[contenteditable="true"][id="prompt-textarea"]',
      button: 'button[data-testid="send-button"], button[aria-label="Send prompt"]',
      isContentEditable: true
    },
    'gemini.google.com': {
      input: '.ql-editor[contenteditable="true"], div[contenteditable="true"].textarea, div[role="textbox"], rich-textarea .ql-editor, .input-area-wrapper .ql-editor, textarea[aria-label*="Gemini" i], textarea[aria-label*="prompt" i], textarea[placeholder*="Gemini" i], textarea[placeholder*="prompt" i]',
      button: 'button[aria-label*="Send" i], button.send-button, button[mattooltip*="Send" i], .send-button-container button',
      isContentEditable: true
    },
    'claude.ai': {
      input: 'div[contenteditable="true"].ProseMirror, div[contenteditable="true"][data-placeholder], fieldset div[contenteditable="true"]',
      button: 'button[aria-label="Send Message"], button[type="submit"]:not([disabled]), fieldset button[type="button"]',
      isContentEditable: true
    },
    'chat.deepseek.com': {
      input: 'textarea#chat-input, textarea[placeholder*="Send"], textarea.chat-input, textarea',
      button: 'button[aria-label="Send"], div[role="button"].ds-icon-button, button.chat-send-btn',
      isContentEditable: false
    },
    'copilot.microsoft.com': {
      input: 'textarea#userInput, textarea[name="message"], #searchbox textarea, textarea.text-input',
      button: 'button[aria-label="Submit"], button.submit-button, button[type="submit"]',
      isContentEditable: false
    }
  };

  function isDebugEnabled() {
    if (window.MULTI_AI_HUB_DEBUG === true) return true;
    try {
      return localStorage.getItem('multi-ai-hub-debug') == '1';
    } catch (e) {
      return false;
    }
  }

  function debugLog() {
    if (!isDebugEnabled()) return;
    const args = Array.prototype.slice.call(arguments);
    args.unshift('[Multi-AI Hub]');
    console.log.apply(console, args);
  }


  function getSelector() {
    for (const [domain, selectors] of Object.entries(AI_SELECTORS)) {
      if (hostname.includes(domain.replace('www.', ''))) {
        return selectors;
      }
    }
    return null;
  }

  function querySelectorDeep(selector, root) {
    if (!root || !selector) return null;
    if (root.querySelector) {
      const found = root.querySelector(selector);
      if (found) return found;
    }

    const nodes = root.querySelectorAll ? root.querySelectorAll('*') : [];
    for (const node of nodes) {
      if (node.shadowRoot) {
        const foundInShadow = querySelectorDeep(selector, node.shadowRoot);
        if (foundInShadow) return foundInShadow;
      }
    }

    return null;
  }

  function querySelectorAllDeep(selector, root) {
    if (!root || !selector) return [];
    let results = [];

    if (root.querySelectorAll) {
      results = results.concat(Array.from(root.querySelectorAll(selector)));
      const nodes = root.querySelectorAll('*');
      for (const node of nodes) {
        if (node.shadowRoot) {
          results = results.concat(querySelectorAllDeep(selector, node.shadowRoot));
        }
      }
    }

    return results;
  }

  function resolveInputFromHost(element) {
    if (!element) return null;

    const tagName = (element.tagName || '').toUpperCase();
    if (tagName === 'RICH-TEXTAREA' && element.shadowRoot) {
      const shadowInput = element.shadowRoot.querySelector(
        '.ql-editor[contenteditable="true"], [contenteditable="true"], textarea, input[type="text"], div[role="textbox"]'
      );
      if (shadowInput) return shadowInput;
    }

    if (element.shadowRoot) {
      const shadowInput = element.shadowRoot.querySelector(
        'textarea, input[type="text"], div[contenteditable="true"], div[role="textbox"]'
      );
      if (shadowInput) return shadowInput;
    }

    return element;
  }

  function isElementVisible(element) {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function tryFocus(element) {
    if (!element) return;
    try {
      // Avoid blocked autofocus in cross-origin iframes
      if (document.hasFocus() && window.top === window) {
        element.focus({ preventScroll: true });
      }
    } catch (e) {
      // Ignore focus errors
    }
  }

  function isButtonEnabled(button) {
    if (!button) return false;
    if (button.disabled) return false;
    if (button.getAttribute('aria-disabled') === 'true') return false;
    return true;
  }

  function findGeminiInput() {
    const richTextareas = document.querySelectorAll('rich-textarea');
    for (const rich of richTextareas) {
      if (!rich.shadowRoot) continue;
      const shadowInput = rich.shadowRoot.querySelector(
        '.ql-editor[contenteditable="true"], [contenteditable="true"], textarea, input[type="text"], div[role="textbox"]'
      );
      if (shadowInput) return shadowInput;
    }
    return null;
  }

  function findInputElement(selectors) {
    if (!selectors) return null;

    let inputElement = querySelectorDeep(selectors.input, document);
    inputElement = resolveInputFromHost(inputElement);

    if (!inputElement && hostname.includes('gemini.google.com')) {
      inputElement = findGeminiInput();
    }

    if (!inputElement) {
      const alternativeInputs = [
        'textarea',
        'div[contenteditable="true"]',
        'div[contenteditable="true"][role="textbox"]',
        '[contenteditable="true"][data-placeholder]',
        'input[type="text"]',
        '.chat-input',
        '.message-input'
      ];

      for (const alt of alternativeInputs) {
        inputElement = querySelectorDeep(alt, document);
        inputElement = resolveInputFromHost(inputElement);
        if (inputElement) break;
      }
    }

    return inputElement;
  }

  function resolveContentEditable(element, fallback) {
    if (!element) return fallback;
    if (element.isContentEditable) return true;
    const tag = (element.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'INPUT') return false;
    return fallback;
  }

  function setInputValue(element, value, isContentEditable) {
    if (isContentEditable) {
      // For contenteditable divs (ChatGPT, Gemini, Claude)
      tryFocus(element);
      
      // Clear existing content
      element.innerHTML = '';
      
      // Try using execCommand first (works better for React apps)
      const success = document.execCommand('insertText', false, value);
      
      // If that didn't work, set content directly
      if (!success || !element.textContent) {
        // Create a text node and append
        const textNode = document.createTextNode(value);
        element.appendChild(textNode);
        
        // Move cursor to end
        const range = document.createRange();
        range.selectNodeContents(element);
        range.collapse(false);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
      
      // Dispatch multiple events for framework detection
      element.dispatchEvent(new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: value
      }));

      element.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: value
      }));
      
      element.dispatchEvent(new Event('change', { bubbles: true }));
      element.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
      
    } else {
      // For regular textareas (DeepSeek, Copilot)
      tryFocus(element);
      
      const tag = (element.tagName || '').toUpperCase();
      let nativeInputValueSetter = null;
      if (tag === 'TEXTAREA') {
        nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLTextAreaElement.prototype, 'value'
        ).set;
      } else if (tag === 'INPUT') {
        nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype, 'value'
        ).set;
      }

      if (nativeInputValueSetter) {
        nativeInputValueSetter.call(element, value);
      } else {
        element.value = value;
      }
      
      // Dispatch events
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      element.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    }
  }

  function findAndClickSendButton(selectors, inputElement) {
    // Wait a bit for the button to become enabled after input
    setTimeout(function() {
      if (!selectors) return;

      // First try specific selectors (deep search to handle shadow DOM)
      const buttons = querySelectorAllDeep(selectors.button, document);
      for (const btn of buttons) {
        if (isButtonEnabled(btn) && isElementVisible(btn)) {
          btn.click();
          debugLog('Clicked send button:', btn);
          return;
        }
      }
      
      // Try finding any send-like button (deep search)
      const allButtons = querySelectorAllDeep('button', document);
      for (const btn of allButtons) {
        const text = (btn.textContent || '').toLowerCase();
        const label = (btn.getAttribute('aria-label') || '').toLowerCase();
        const title = (btn.getAttribute('title') || '').toLowerCase();
        
        if ((text.includes('send') || label.includes('send') || title.includes('send') ||
             text.includes('submit') || label.includes('submit')) && 
            isButtonEnabled(btn) && isElementVisible(btn)) {
          btn.click();
          debugLog('Clicked fallback send button:', btn);
          return;
        }
      }

      // Try any role="button" elements as a last resort
      const roleButtons = querySelectorAllDeep('[role="button"]', document);
      for (const btn of roleButtons) {
        const text = (btn.textContent || '').toLowerCase();
        const label = (btn.getAttribute('aria-label') || '').toLowerCase();
        const title = (btn.getAttribute('title') || '').toLowerCase();
        if ((text.includes('send') || label.includes('send') || title.includes('send') ||
             text.includes('submit') || label.includes('submit')) &&
            isElementVisible(btn)) {
          btn.click();
          debugLog('Clicked fallback role=button send:', btn);
          return;
        }
      }
      
      // Try pressing Enter as last resort
      const fallbackInput = inputElement || findInputElement(getSelector());
      if (fallbackInput) {
        fallbackInput.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true
        }));
      }
    }, 500);
  }

  function injectPrompt(prompt, options) {
    options = options || {};
    const selectors = getSelector();
    if (!selectors) {
      debugLog('Unknown AI site:', hostname);
      if (typeof options.onDone === 'function') {
        options.onDone(false);
      }
      return false;
    }

    // Find the input element - try multiple times if needed
    let inputElement = findInputElement(selectors);
    
    if (!inputElement) {
      debugLog('Input not found for:', hostname, 'retrying...');
      forwardToChildFrames(prompt, options);
      retryInject(prompt, options, selectors);
      return true;
    }

    debugLog('Found input element:', inputElement);

    // Set the value
    const isContentEditable = resolveContentEditable(inputElement, selectors.isContentEditable);
    setInputValue(inputElement, prompt, isContentEditable);

    // Click send button
    if (options.autoClickSend !== false) {
      findAndClickSendButton(selectors, inputElement);
    }

    if (typeof options.onDone === 'function') {
      options.onDone(true);
    }
    return true;
  }

  function forwardToChildFrames(prompt, options) {
    const depth = typeof options.forwardDepth === 'number' ? options.forwardDepth : 0;
    if (depth >= 2) return;

    const message = {
      type: 'MULTI_AI_HUB_INJECT_PROMPT',
      prompt: prompt,
      autoClickSend: options.autoClickSend !== false,
      forwardDepth: depth + 1
    };

    const frames = document.querySelectorAll('iframe, frame');
    for (const frame of frames) {
      try {
        if (frame.contentWindow) {
          frame.contentWindow.postMessage(message, '*');
        }
      } catch (e) {
        // Ignore cross-origin access errors
      }
    }
  }

  function retryInject(prompt, options, selectors) {
    const maxWaitMs = typeof options.maxWaitMs === 'number' ? options.maxWaitMs : 4000;
    const intervalMs = typeof options.intervalMs === 'number' ? options.intervalMs : 300;
    const startTime = Date.now();

    const attempt = function() {
      const inputElement = findInputElement(selectors);
      if (inputElement) {
        debugLog('Found input element after retry:', inputElement);
        const isContentEditable = resolveContentEditable(inputElement, selectors.isContentEditable);
        setInputValue(inputElement, prompt, isContentEditable);
        if (options.autoClickSend !== false) {
          findAndClickSendButton(selectors, inputElement);
        }
        if (typeof options.onDone === 'function') {
          options.onDone(true);
        }
        return;
      }

      if (Date.now() - startTime >= maxWaitMs) {
        debugLog('Input still not found after retry:', hostname);
        if (typeof options.onDone === 'function') {
          options.onDone(false);
        }
        return;
      }

      setTimeout(attempt, intervalMs);
    };

    setTimeout(attempt, intervalMs);
  }

  // Listen for chrome.runtime messages
  chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    if ((request.action === 'injectPrompt' || request.type === 'INJECT_PROMPT') && request.prompt) {
      debugLog('Received prompt injection request:', request.prompt);
      let responded = false;
      const success = injectPrompt(request.prompt, {
        autoClickSend: request.autoClickSend !== false,
        onDone: function(doneSuccess) {
          if (responded) return;
          responded = true;
          sendResponse({ success: doneSuccess, site: hostname });
        }
      });
      if (success === false && !responded) {
        responded = true;
        sendResponse({ success: false, site: hostname });
      }
    }
    return true;
  });
  
  // Also listen for postMessage (for iframe communication)
  window.addEventListener('message', function(event) {
    if (event.data && event.data.type === 'MULTI_AI_HUB_INJECT_PROMPT' && event.data.prompt) {
      debugLog('Received postMessage prompt:', event.data.prompt);
      injectPrompt(event.data.prompt, {
        autoClickSend: event.data.autoClickSend !== false,
        forwardDepth: event.data.forwardDepth || 0
      });
    }
  });

  debugLog('Multi-AI Hub prompt injector loaded for:', hostname);
})();
