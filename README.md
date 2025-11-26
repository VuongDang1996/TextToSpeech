# Advanced Text-to-Speech Application

A professional-grade text-to-speech web application with intelligent processing, multi-provider support, and advanced audio manipulation capabilities.

## Features

### 🎯 Core Features
- **Multi-Provider Support**: Google Cloud TTS, ElevenLabs, with extensible architecture
- **Intelligent Text Processing**: Auto language detection, OCR error correction, smart chunking
- **Advanced Audio Processing**: Speed control, pitch adjustment, audio merging
- **SSML Editor**: Syntax-highlighted editor for advanced speech control
- **Batch Processing**: Queue multiple files with progress tracking
- **Cost Calculator**: Real-time API usage estimates across providers
- **Analytics Dashboard**: Track usage, costs, and favorite voices

### 🎨 UI/UX Features
- **Tabbed Interface**: Input, Voice Selection, Audio Processing, Export sections
- **Dark/Light Themes**: System-aware with manual toggle
- **Keyboard Shortcuts**: Ctrl+G (generate), Ctrl+P (preview), Ctrl+S (save)
- **Mobile Responsive**: Works on all devices
- **Accessibility**: WCAG 2.1 compliant, screen reader support
- **Tutorial System**: Interactive onboarding for new users

### 🔧 Professional Tools
- **Pronunciation Dictionary**: Custom word pronunciations
- **Undo/Redo System**: Full text editing history
- **Voice Comparison**: Test same text across multiple voices
- **Project Templates**: Save and reuse voice + settings combinations
- **Cloud Storage**: Integration with Google Drive and Dropbox

## Getting Started

### Prerequisites
- Node.js 16+ (for development build system)
- Modern web browser (Chrome, Firefox, Safari, Edge)
- API keys from TTS providers

### Installation

```bash
# Clone or download the project
cd "Text to Speech Advanced"

# Install dependencies (optional - for build system)
npm install

# Run development server
npm run dev

# Or simply open index.html in a browser
```

### Quick Start

1. **Select API Provider**: Choose Google Cloud or ElevenLabs
2. **Enter API Key**: Paste your key and click Save
3. **Upload or Paste Text**: Drag & drop file or type directly
4. **Select Voice**: Choose from available voices
5. **Generate Speech**: Click Generate or press Ctrl+G
6. **Download Audio**: Save the generated MP3

## Project Structure

```
├── index.html                 # Main entry point
├── src/
│   ├── js/
│   │   ├── app.js            # Application entry point
│   │   ├── modules/
│   │   │   ├── TextProcessor.js      # Intelligent text processing
│   │   │   ├── ChunkingEngine.js     # Advanced chunking algorithm
│   │   │   ├── TTSManager.js         # TTS provider management
│   │   │   ├── AudioProcessor.js     # Audio effects & merging
│   │   │   ├── SSMLEditor.js         # SSML syntax editor
│   │   │   ├── CostCalculator.js     # API cost estimation
│   │   │   ├── Analytics.js          # Usage tracking
│   │   │   ├── PronunciationDict.js  # Custom pronunciations
│   │   │   └── BatchQueue.js         # Batch processing
│   │   └── utils/
│   │       ├── storage.js            # LocalStorage wrapper
│   │       ├── validators.js         # Input validation
│   │       └── helpers.js            # Utility functions
│   ├── css/
│   │   ├── main.css                  # Main styles
│   │   ├── themes.css                # Dark/Light themes
│   │   └── components.css            # Component styles
│   └── components/
│       ├── TabManager.js             # Tab navigation
│       ├── Modal.js                  # Modal dialogs
│       └── Toast.js                  # Notifications
├── assets/                           # Images, icons, fonts
├── package.json                      # Dependencies
└── vite.config.js                    # Build configuration
```

## API Providers

### Google Cloud Text-to-Speech
- **Free Tier**: 4 million characters/month
- **Pricing**: $4-$16 per 1M characters
- **Setup Guide**: See GOOGLE_SETUP_GUIDE.md

### ElevenLabs
- **Free Tier**: 10,000 characters/month
- **Pricing**: $30+ per 1M characters
- **Setup**: Get API key from elevenlabs.io

## Advanced Features Guide

### SSML Editing
Use SSML tags for fine-grained speech control:
```xml
<speak>
  Hello, <break time="500ms"/> this is a test.
  <emphasis level="strong">Important</emphasis> information.
  <prosody rate="slow" pitch="+2st">Slow and high pitched</prosody>
</speak>
```

### Batch Processing
1. Upload multiple files via drag & drop
2. Select common voice settings
3. Click "Process Queue"
4. Download all files when complete

### Pronunciation Dictionary
Add custom pronunciations:
```json
{
  "Phuoc": "foo-awk",
  "SQL": "sequel",
  "API": "A P I"
}
```

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl+G | Generate Speech |
| Ctrl+P | Preview Voice |
| Ctrl+S | Save Project |
| Ctrl+Z | Undo |
| Ctrl+Y | Redo |
| Ctrl+D | Toggle Dark Mode |
| Ctrl+T | New Tab |

## Browser Compatibility

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

## Performance

- Handles documents up to 350,000 characters
- Processes ~70 chunks for large files
- Automatic rate limiting to prevent API throttling
- Optimized audio merging with Web Audio API

## Privacy & Security

- API keys stored in browser localStorage only
- No server-side data transmission
- All processing done client-side
- Optional cloud storage requires user authentication

## Troubleshooting

### "API not enabled" error
- Enable the Text-to-Speech API in Google Cloud Console
- Wait 1-2 minutes after enabling

### Audio won't play
- Check browser allows audio autoplay
- Try clicking the play button manually
- Verify audio file was generated successfully

### Large files fail
- Files over 350,000 characters are truncated
- Try splitting into smaller documents
- Check your API quota hasn't been exceeded

## Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

- Documentation: See /docs folder
- Issues: GitHub Issues
- Email: support@example.com

## Roadmap

- [ ] AWS Polly integration
- [ ] Azure Speech integration
- [ ] OpenAI TTS integration
- [ ] Voice cloning support
- [ ] Real-time streaming TTS
- [ ] Collaborative editing
- [ ] Browser extension

---

**Version**: 2.0.0  
**Last Updated**: November 24, 2025
