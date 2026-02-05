// Open app page when extension icon is clicked
chrome.action.onClicked.addListener(function() {
  chrome.tabs.create({
    url: chrome.runtime.getURL('app.html')
  });
});

console.log('Multi-AI Hub background service worker loaded');
