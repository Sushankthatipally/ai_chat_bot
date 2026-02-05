# Multi-AI Chat Hub

A Chrome extension that lets you chat with multiple AI assistants (ChatGPT, Gemini, Claude, Copilot) simultaneously in a side panel.

## Features

- 🤖 **Multi-AI Support** - ChatGPT, Gemini, Claude, and Microsoft Copilot
- 📝 **Single Input** - Send the same prompt to all AIs at once
- 🎨 **Modern UI** - Dark/Light themes with smooth animations
- 📐 **Flexible Layout** - Horizontal or vertical arrangement
- ⚡ **Quick Actions** - Refresh, expand, or toggle individual AI panels
- 💾 **Persistent Settings** - Your preferences are saved

## Installation

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top right)
3. Click **Load unpacked**
4. Select the `multi-ai-hub` folder
5. The extension icon will appear in your toolbar

## Usage

1. Click the extension icon to open the side panel
2. Toggle which AI assistants you want to use
3. Type your prompt in the input box at the bottom
4. Click **Send to All** or press Enter
5. Watch all AIs respond simultaneously!

## Keyboard Shortcuts

- `Enter` - Send prompt (when auto-send is enabled)
- `Shift + Enter` - New line in prompt

## Settings

- **Theme**: Dark, Light, or System
- **Layout**: Side by Side or Stacked
- **Auto-send**: Toggle Enter key behavior

## Important Notes

- You need to be logged into each AI service for it to work
- Some AI sites may update their interfaces, requiring selector updates
- The extension uses iframes which may have some limitations

## Troubleshooting

**AI not responding?**

- Make sure you're logged into that AI service
- Try refreshing the individual AI panel
- Check if the AI website is accessible in a normal tab

**Extension not working?**

- Reload the extension from `chrome://extensions/`
- Clear browser cache and restart Chrome

## File Structure

```
multi-ai-hub/
├── manifest.json     # Extension configuration
├── background.js     # Service worker for side panel
├── panel.html        # Main UI layout
├── panel.js          # UI logic and interactions
├── styles.css        # All styling
├── content.js        # Injected into AI sites
└── README.md         # This file
```

## License

MIT License - Free to use and modify
