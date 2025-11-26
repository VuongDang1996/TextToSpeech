/**
 * Main Application Entry Point
 * Initializes all modules and manages application state
 */

import { TextProcessor } from './modules/TextProcessor.js';
import { ChunkingEngine } from './modules/ChunkingEngine.js';
import { TTSManager } from './modules/TTSManager.js';
import { CostCalculator } from './modules/CostCalculator.js';
import { Analytics } from './modules/Analytics.js';
import { PronunciationDict } from './modules/PronunciationDict.js';
import { BatchQueue } from './modules/BatchQueue.js';
import { Storage } from './utils/storage.js';
import { showToast } from './components/Toast.js';
import { TabManager } from './components/TabManager.js';

class TTSApp {
  constructor() {
    this.state = {
      currentProvider: 'google',
      currentVoice: null,
      voicesData: new Map(), // Store voice metadata
      generatedAudio: null,
      textHistory: [],
      historyIndex: -1,
      wakeLock: null,
      isProcessing: false
    };

    // Initialize modules
    this.textProcessor = new TextProcessor();
    this.chunkingEngine = new ChunkingEngine();
    this.ttsManager = new TTSManager();
    this.costCalculator = new CostCalculator();
    this.analytics = new Analytics();
    this.pronunciationDict = new PronunciationDict();
    this.batchQueue = new BatchQueue();
    this.storage = new Storage();
    this.tabManager = new TabManager();

    this.init();
  }

  async init() {
    try {
      // Hide loading screen
      setTimeout(() => {
        document.getElementById('loadingScreen').style.display = 'none';
        document.getElementById('app').style.display = 'block';
        document.body.removeAttribute('data-loading');
      }, 500);

      // Initialize UI components
      this.initializeUI();
      this.bindEvents();
      this.loadSettings();
      this.setupKeyboardShortcuts();
      this.setupWakeLock();
      
      // Load analytics
      this.updateAnalyticsDashboard();

      showToast('Application loaded successfully!', 'success');
    } catch (error) {
      console.error('Initialization error:', error);
      showToast('Failed to initialize application', 'error');
    }
  }

  async setupWakeLock() {
    // Setup wake lock to prevent screen sleep during processing
    if ('wakeLock' in navigator) {
      document.addEventListener('visibilitychange', async () => {
        if (this.state.wakeLock !== null && document.visibilityState === 'visible') {
          await this.requestWakeLock();
        }
      });
    }
  }

  async requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        this.state.wakeLock = await navigator.wakeLock.request('screen');
        console.log('Wake Lock activated - screen will stay on');
        showToast('Screen will stay on during processing', 'info');
        
        this.state.wakeLock.addEventListener('release', () => {
          console.log('Wake Lock released');
        });
      } else {
        // Fallback: Show warning if wake lock not supported
        showToast('Tip: Keep this tab active to prevent interruptions', 'info');
      }
    } catch (err) {
      console.log('Wake Lock not available:', err);
      showToast('Tip: Keep your screen on during long processing', 'info');
    }
  }

  async releaseWakeLock() {
    if (this.state.wakeLock !== null) {
      await this.state.wakeLock.release();
      this.state.wakeLock = null;
    }
  }

  initializeUI() {
    // Initialize tabs
    this.tabManager.init();

    // Set initial provider
    const savedProvider = this.storage.get('apiProvider') || 'google';
    document.getElementById('apiProvider').value = savedProvider;
    this.state.currentProvider = savedProvider;

    // Load theme
    const theme = this.storage.get('theme') || 'dark';
    document.body.className = `theme-${theme}`;
    this.updateThemeIcon(theme);

    // Initialize character counter and text summary
    this.updateCharCounter();
  }

  bindEvents() {
    // API Provider
    document.getElementById('apiProvider').addEventListener('change', (e) => {
      this.handleProviderChange(e.target.value);
    });

    // API Key Management
    document.getElementById('saveApiKey').addEventListener('click', () => {
      this.saveApiKey();
    });

    document.getElementById('toggleApiKey').addEventListener('click', () => {
      const input = document.getElementById('apiKey');
      input.type = input.type === 'password' ? 'text' : 'password';
    });

    // File Upload
    const fileInput = document.getElementById('fileInput');
    const dropZone = document.getElementById('dropZone');

    fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
    
    dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        fileInput.files = files;
        this.handleFileSelect({ target: { files } });
      }
    });

    // Text Editor
    const textInput = document.getElementById('textInput');
    textInput.addEventListener('input', () => {
      this.updateCharCounter();
      this.updateCostEstimate();
      this.saveToHistory();
    });

    // Text Tools
    document.getElementById('analyzeBtn').addEventListener('click', () => {
      this.analyzeText();
    });

    document.getElementById('optimizeBtn').addEventListener('click', () => {
      this.optimizeText();
    });

    document.getElementById('undoBtn').addEventListener('click', () => {
      this.undo();
    });

    document.getElementById('redoBtn').addEventListener('click', () => {
      this.redo();
    });

    // Voice Selection (Voice Tab)
    document.getElementById('voiceSelect').addEventListener('change', (e) => {
      this.handleVoiceChange(e.target.value);
      // Sync with quick voice select
      document.getElementById('quickVoiceSelect').value = e.target.value;
    });

    document.getElementById('previewVoiceBtn').addEventListener('click', () => {
      this.previewVoice();
    });

    // Quick Voice Selection (Input Tab)
    document.getElementById('quickVoiceSelect').addEventListener('change', (e) => {
      this.handleVoiceChange(e.target.value);
      // Sync with main voice select
      document.getElementById('voiceSelect').value = e.target.value;
    });

    document.getElementById('quickPreviewBtn').addEventListener('click', () => {
      this.previewVoice();
    });

    // Voice Settings
    ['stability', 'similarity', 'audioSpeed', 'audioPitch'].forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.addEventListener('input', (e) => {
          const valueSpan = document.getElementById(id + 'Value');
          if (valueSpan) {
            valueSpan.textContent = e.target.value + (id.includes('audio') ? 'x' : '');
          }
          this.updateCostEstimate();
        });
      }
    });

    // Generate Button
    document.getElementById('generateBtn').addEventListener('click', () => {
      this.generateSpeech();
    });

    // Download Button
    document.getElementById('downloadBtn').addEventListener('click', () => {
      this.downloadAudio();
    });

    // Theme Toggle
    document.getElementById('themeToggle').addEventListener('click', () => {
      this.toggleTheme();
    });

    // Settings & Help
    document.getElementById('settingsBtn').addEventListener('click', () => {
      showToast('Settings panel coming soon!', 'info');
    });

    document.getElementById('helpBtn').addEventListener('click', () => {
      this.showTutorial();
    });

    // Analytics
    document.getElementById('resetAnalyticsBtn')?.addEventListener('click', () => {
      this.resetAnalytics();
    });

    // Audio Merger
    document.getElementById('selectAudioFilesBtn').addEventListener('click', () => {
      document.getElementById('audioFilesInput').click();
    });

    document.getElementById('audioFilesInput').addEventListener('change', (e) => {
      this.handleAudioFilesSelection(e);
    });

    document.getElementById('mergeAudioBtn').addEventListener('click', () => {
      this.mergeAudioFiles();
    });
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+G - Generate
      if (e.ctrlKey && e.key === 'g') {
        e.preventDefault();
        this.generateSpeech();
      }
      
      // Ctrl+P - Preview
      if (e.ctrlKey && e.key === 'p') {
        e.preventDefault();
        this.previewVoice();
      }

      // Ctrl+D - Toggle Theme
      if (e.ctrlKey && e.key === 'd') {
        e.preventDefault();
        this.toggleTheme();
      }

      // Ctrl+Z - Undo
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        this.undo();
      }

      // Ctrl+Y or Ctrl+Shift+Z - Redo
      if ((e.ctrlKey && e.key === 'y') || (e.ctrlKey && e.shiftKey && e.key === 'z')) {
        e.preventDefault();
        this.redo();
      }

      // Ctrl+S - Save Project
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        showToast('Project saved!', 'success');
      }
    });
  }

  handleProviderChange(provider) {
    this.state.currentProvider = provider;
    this.storage.set('apiProvider', provider);
    
    // Update UI
    const keyLabel = document.getElementById('apiKeyLabel');
    const fileUploadGroup = document.getElementById('fileUploadGroup');
    const voiceSettings = document.getElementById('voiceSettings');
    const audioSpeed = document.getElementById('audioSpeed')?.closest('.form-group');
    const audioPitch = document.getElementById('audioPitch')?.closest('.form-group');

    if (provider === 'google') {
      keyLabel.textContent = 'Google Cloud API Key';
      fileUploadGroup.style.display = 'block';
      voiceSettings.style.display = 'none';
      // Show speed and pitch for Google
      if (audioSpeed) audioSpeed.style.display = 'block';
      if (audioPitch) audioPitch.style.display = 'block';
    } else {
      keyLabel.textContent = 'ElevenLabs API Key';
      fileUploadGroup.style.display = 'none';
      voiceSettings.style.display = 'grid';
      // Hide speed and pitch for ElevenLabs (uses stability/similarity instead)
      if (audioSpeed) audioSpeed.style.display = 'none';
      if (audioPitch) audioPitch.style.display = 'none';
    }

    // Load API key for selected provider
    this.loadApiKey();
  }

  loadApiKey() {
    const storageKey = `${this.state.currentProvider}_api_key`;
    const apiKey = this.storage.get(storageKey);
    document.getElementById('apiKey').value = apiKey || '';
    
    if (apiKey) {
      this.loadVoices();
    }
  }

  saveApiKey() {
    const apiKey = document.getElementById('apiKey').value.trim();
    if (!apiKey) {
      showToast('Please enter an API key', 'error');
      return;
    }

    const storageKey = `${this.state.currentProvider}_api_key`;
    this.storage.set(storageKey, apiKey);
    showToast('API key saved successfully!', 'success');
    
    this.loadVoices();
  }

  async loadVoices() {
    try {
      const storageKey = `${this.state.currentProvider}_api_key`;
      const apiKey = this.storage.get(storageKey);
      
      if (!apiKey) {
        showToast('Please save your API key first', 'error');
        return;
      }

      showToast('Loading voices...', 'info');
      
      const voices = await this.ttsManager.loadVoices(this.state.currentProvider, apiKey);
      
      const voiceSelect = document.getElementById('voiceSelect');
      const quickVoiceSelect = document.getElementById('quickVoiceSelect');
      
      voiceSelect.innerHTML = '<option value="">Select a voice...</option>';
      quickVoiceSelect.innerHTML = '<option value="">Select a voice...</option>';
      
      // Clear and repopulate voice data
      this.state.voicesData.clear();
      
      // Filter for US Male voices only
      const filteredVoices = voices.filter(voice => {
        const isUSEnglish = voice.language && voice.language.startsWith('en-US');
        const isMale = voice.gender && voice.gender.toUpperCase() === 'MALE';
        return isUSEnglish && isMale;
      });
      
      filteredVoices.forEach(voice => {
        // Store voice data
        this.state.voicesData.set(voice.id, voice);
        
        // Main voice select
        const option = document.createElement('option');
        option.value = voice.id;
        option.textContent = voice.name;
        option.dataset.info = JSON.stringify(voice);
        voiceSelect.appendChild(option);
        
        // Quick voice select
        const quickOption = document.createElement('option');
        quickOption.value = voice.id;
        quickOption.textContent = voice.name;
        quickOption.dataset.info = JSON.stringify(voice);
        quickVoiceSelect.appendChild(quickOption);
      });

      voiceSelect.disabled = false;
      quickVoiceSelect.disabled = false;
      document.getElementById('previewVoiceBtn').disabled = false;
      document.getElementById('quickPreviewBtn').disabled = false;
      document.getElementById('generateBtn').disabled = false;
      
      showToast(`Loaded ${filteredVoices.length} US Male voices!`, 'success');
    } catch (error) {
      showToast(error.message, 'error');
      console.error('Error loading voices:', error);
    }
  }

  handleVoiceChange(voiceId) {
    this.state.currentVoice = voiceId;
    this.updateCostEstimate();
  }

  async handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      showToast('Reading file...', 'info');
      
      let text = '';
      const extension = file.name.split('.').pop().toLowerCase();

      if (extension === 'txt') {
        text = await file.text();
      } else if (['doc', 'docx'].includes(extension)) {
        // Simplified doc reading
        const arrayBuffer = await file.arrayBuffer();
        const decoder = new TextDecoder('utf-8');
        text = decoder.decode(arrayBuffer);
        text = this.textProcessor.processText(text, { removeExtraSpaces: true });
      } else {
        showToast('Unsupported file format', 'error');
        return;
      }

      // Limit to 350,000 characters
      if (text.length > 350000) {
        text = text.substring(0, 350000);
        showToast('File truncated to 350,000 characters', 'info');
      }

      document.getElementById('textInput').value = text;
      
      // Show file info
      document.getElementById('fileName').textContent = file.name;
      document.getElementById('fileSize').textContent = `${text.length.toLocaleString()} characters`;
      document.getElementById('fileInfo').style.display = 'flex';

      this.updateCharCounter();
      this.updateCostEstimate();
      this.saveToHistory();

      showToast(`File loaded: ${text.length.toLocaleString()} characters`, 'success');
    } catch (error) {
      showToast('Error reading file', 'error');
      console.error('File read error:', error);
    }
  }

  updateCharCounter() {
    const text = document.getElementById('textInput').value;
    const counter = document.getElementById('charCounter');
    const maxLength = this.state.currentProvider === 'google' ? '350,000' : '5,000';
    counter.textContent = `${text.length.toLocaleString()} / ${maxLength}`;
    this.updateTextSummary(text);
  }

  updateTextSummary(text) {
    const summaryEl = document.getElementById('textSummary');
    if (!summaryEl) return;
    
    if (!text || text.trim().length === 0) {
      summaryEl.innerHTML = '<p class="empty-state">No text entered yet. Go to Input tab to add text.</p>';
    } else {
      const preview = text.length > 200 ? text.substring(0, 200) + '...' : text;
      const wordCount = text.split(/\s+/).filter(w => w.length > 0).length;
      summaryEl.innerHTML = `
        <div class="text-preview">
          <p><strong>Preview:</strong> ${this.escapeHtml(preview)}</p>
          <p><strong>Stats:</strong> ${text.length.toLocaleString()} characters, ${wordCount.toLocaleString()} words</p>
        </div>
      `;
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  updateCostEstimate() {
    const text = document.getElementById('textInput').value;
    const provider = this.state.currentProvider;
    const voice = this.state.currentVoice;

    if (!text || !voice) {
      document.getElementById('estCharacters').textContent = '0';
      document.getElementById('estCost').textContent = '$0.00';
      document.getElementById('estTime').textContent = '~0s';
      document.getElementById('estCalls').textContent = '0';
      return;
    }

    const estimate = this.costCalculator.calculate(provider, text.length, voice);
    const chunkSize = provider === 'google' ? 3000 : 4000;
    const chunks = this.chunkingEngine.chunk(text, { maxSize: chunkSize });
    const timeEst = this.chunkingEngine.estimateTime(chunks);

    document.getElementById('estCharacters').textContent = text.length.toLocaleString();
    document.getElementById('estCost').textContent = `$${estimate.cost.toFixed(4)}`;
    document.getElementById('estTime').textContent = `~${timeEst.totalTime}s`;
    document.getElementById('estCalls').textContent = chunks.length;
  }

  analyzeText() {
    const text = document.getElementById('textInput').value;
    if (!text) {
      showToast('No text to analyze', 'error');
      return;
    }

    const analysis = this.textProcessor.analyzeTtext(text);
    const language = this.textProcessor.detectLanguage(text);
    const validation = this.textProcessor.validate(text);

    const resultsDiv = document.getElementById('analysisResults');
    const contentDiv = document.getElementById('analysisContent');

    let html = `
      <div class="analysis-section">
        <h4>Language Detection</h4>
        <p>Detected: <strong>${language.language.toUpperCase()}</strong> (${(language.confidence * 100).toFixed(0)}% confidence)</p>
      </div>
      <div class="analysis-section">
        <h4>Statistics</h4>
        <ul>
          <li>Characters: ${validation.stats.characters.toLocaleString()}</li>
          <li>Words: ${validation.stats.words.toLocaleString()}</li>
          <li>Sentences: ${validation.stats.sentences}</li>
          <li>Paragraphs: ${validation.stats.paragraphs}</li>
        </ul>
      </div>
    `;

    if (analysis.suggestions.length > 0) {
      html += `
        <div class="analysis-section">
          <h4>Suggestions</h4>
          <ul class="suggestions-list">
            ${analysis.suggestions.map(s => `
              <li class="suggestion-${s.type}">
                <span class="suggestion-icon">${s.type === 'error' ? '❌' : '⚠️'}</span>
                ${s.message}
              </li>
            `).join('')}
          </ul>
        </div>
      `;
    }

    contentDiv.innerHTML = html;
    resultsDiv.style.display = 'block';

    showToast('Text analysis complete!', 'success');
  }

  optimizeText() {
    const textInput = document.getElementById('textInput');
    const text = textInput.value;
    
    if (!text) {
      showToast('No text to optimize', 'error');
      return;
    }

    const analysis = this.textProcessor.analyzeTtext(text);
    
    // Build options based on suggestions
    const options = {
      removeUrls: true,
      removeEmails: true,
      fixOcrErrors: true,
      removeExtraSpaces: true,
      normalizeQuotes: true,
      addMissingPunctuation: true,
      fixSentenceBreaks: true
    };
    
    let optimized = this.textProcessor.processText(text, options);
    
    // Additional: Split very long sentences for Google TTS
    optimized = this.splitLongSentences(optimized, 300);

    textInput.value = optimized;
    this.updateCharCounter();
    this.updateCostEstimate();
    this.saveToHistory();

    showToast('Text optimized with punctuation fixes!', 'success');
  }

  splitLongSentences(text, maxLength = 300) {
    // Split sentences longer than maxLength at commas or conjunctions
    const sentences = text.split(/(?<=[.!?])\s+/);
    const result = [];
    
    for (let sentence of sentences) {
      if (sentence.length <= maxLength) {
        result.push(sentence);
        continue;
      }
      
      // Split at commas
      const parts = sentence.split(/,\s*/);
      let current = '';
      
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i] + (i < parts.length - 1 ? ',' : '');
        const test = current ? current + ' ' + part : part;
        
        if (test.length > maxLength && current) {
          result.push(current.trim() + '.');
          current = part;
        } else {
          current = test;
        }
      }
      
      if (current) {
        result.push(current.trim());
      }
    }
    
    return result.join(' ');
  }

  saveToHistory() {
    const text = document.getElementById('textInput').value;
    
    // Remove future history if we're not at the end
    if (this.state.historyIndex < this.state.textHistory.length - 1) {
      this.state.textHistory = this.state.textHistory.slice(0, this.state.historyIndex + 1);
    }

    this.state.textHistory.push(text);
    this.state.historyIndex = this.state.textHistory.length - 1;

    // Limit history to 50 items
    if (this.state.textHistory.length > 50) {
      this.state.textHistory.shift();
      this.state.historyIndex--;
    }

    this.updateHistoryButtons();
  }

  undo() {
    if (this.state.historyIndex > 0) {
      this.state.historyIndex--;
      document.getElementById('textInput').value = this.state.textHistory[this.state.historyIndex];
      this.updateCharCounter();
      this.updateCostEstimate();
      this.updateHistoryButtons();
    }
  }

  redo() {
    if (this.state.historyIndex < this.state.textHistory.length - 1) {
      this.state.historyIndex++;
      document.getElementById('textInput').value = this.state.textHistory[this.state.historyIndex];
      this.updateCharCounter();
      this.updateCostEstimate();
      this.updateHistoryButtons();
    }
  }

  updateHistoryButtons() {
    document.getElementById('undoBtn').disabled = this.state.historyIndex <= 0;
    document.getElementById('redoBtn').disabled = this.state.historyIndex >= this.state.textHistory.length - 1;
  }

  async generateSpeech() {
    const text = document.getElementById('textInput').value.trim();
    const provider = this.state.currentProvider;
    const voiceId = document.getElementById('voiceSelect').value || document.getElementById('quickVoiceSelect').value;
    
    if (!text) {
      showToast('Please enter some text', 'error');
      return;
    }
    
    if (!voiceId) {
      showToast('Please select a voice', 'error');
      return;
    }
    
    const storageKey = `${provider}_api_key`;
    const apiKey = this.storage.get(storageKey);
    
    if (!apiKey) {
      showToast('Please save your API key first', 'error');
      return;
    }
    
    // Get voice metadata
    const voiceData = this.state.voicesData.get(voiceId);
    const languageCode = voiceData?.language || 'en-US';
    
    // Apply pronunciation dictionary
    const processedText = this.pronunciationDict.applyToText(text);
    
    // Chunk the text if needed - use smaller chunks to be safe (3000 chars max)
    const chunkSize = provider === 'google' ? 3000 : 4000;
    const chunks = this.chunkingEngine.chunk(processedText, {
      maxSize: chunkSize,
      preserveSentences: true,
      addMetadata: false
    });
    
    // Validate chunks
    const tooLargeChunks = chunks.filter(c => c.text.length > chunkSize);
    if (tooLargeChunks.length > 0) {
      showToast(`Some chunks are too large. Try using shorter sentences.`, 'error');
      this.state.isProcessing = false;
      await this.releaseWakeLock();
      return;
    }
    
    const progressContainer = document.getElementById('progressContainer');
    const progressBar = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');
    
    progressContainer.style.display = 'block';
    this.state.isProcessing = true;
    
    // Request wake lock to keep screen on
    await this.requestWakeLock();
    
    try {
      const audioChunks = [];
      const total = chunks.length;
      const startTime = Date.now();
      
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const progress = ((i + 1) / total) * 100;
        progressBar.style.width = `${progress}%`;
        
        // Calculate estimated time remaining
        const elapsed = (Date.now() - startTime) / 1000;
        const avgTimePerChunk = elapsed / (i + 1);
        const remaining = Math.ceil(avgTimePerChunk * (total - i - 1));
        
        progressText.textContent = `Processing chunk ${i + 1} of ${total}... (${remaining}s remaining)`;
        
        // Retry logic for failed chunks
        let audioBlob;
        let retries = 3;
        while (retries > 0) {
          try {
            audioBlob = await this.ttsManager.synthesize(
              provider,
              apiKey,
              chunk.text,
              voiceId,
              {
                languageCode: languageCode,
                speed: parseFloat(document.getElementById('audioSpeed')?.value || 1.0),
                pitch: parseFloat(document.getElementById('audioPitch')?.value || 0),
                stability: parseFloat(document.getElementById('stability')?.value || 0.5),
                similarity: parseFloat(document.getElementById('similarity')?.value || 0.5)
              }
            );
            break; // Success, exit retry loop
          } catch (error) {
            retries--;
            if (retries === 0) {
              throw new Error(`Failed to process chunk ${i + 1} after 3 attempts: ${error.message}`);
            }
            console.log(`Retrying chunk ${i + 1}... (${retries} attempts left)`);
            progressText.textContent = `Retrying chunk ${i + 1}... (${retries} attempts left)`;
            await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s before retry
          }
        }
        
        audioChunks.push(audioBlob);
        
        // Track usage
        this.analytics.trackGeneration({
          provider,
          voice: voiceId,
          characters: chunk.text.length,
          cost: this.costCalculator.calculate(provider, chunk.text.length, voiceId).cost
        });
        
        // Small delay between chunks to prevent rate limiting
        if (i < chunks.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      // Merge audio chunks if multiple
      let finalAudio;
      if (audioChunks.length === 1) {
        finalAudio = audioChunks[0];
      } else {
        finalAudio = await this.mergeAudioChunks(audioChunks);
      }
      
      this.state.generatedAudio = finalAudio;
      
      // Show audio preview
      const audioPreview = document.getElementById('audioPreview');
      const audioPlayer = document.getElementById('audioPlayer');
      audioPreview.style.display = 'block';
      audioPlayer.src = URL.createObjectURL(finalAudio);
      
      // Update audio info
      const duration = await this.getAudioDuration(audioPlayer);
      document.getElementById('audioSize').textContent = 
        `${(finalAudio.size / 1024).toFixed(2)} KB`;
      document.getElementById('audioDuration').textContent = 
        `${this.formatDuration(duration)}`;
      
      showToast('Audio generated successfully!', 'success');
      
      // Update analytics display
      this.updateAnalyticsDashboard();
      
    } catch (error) {
      console.error('Generation error:', error);
      showToast(`Generation failed: ${error.message}`, 'error');
    } finally {
      progressContainer.style.display = 'none';
      progressBar.style.width = '0%';
      this.state.isProcessing = false;
      
      // Release wake lock when done
      await this.releaseWakeLock();
    }
  }

  async previewVoice() {
    const provider = this.state.currentProvider;
    const voiceId = document.getElementById('voiceSelect').value || document.getElementById('quickVoiceSelect').value;
    
    if (!voiceId) {
      showToast('Please select a voice', 'error');
      return;
    }
    
    const storageKey = `${provider}_api_key`;
    const apiKey = this.storage.get(storageKey);
    
    if (!apiKey) {
      showToast('Please save your API key first', 'error');
      return;
    }
    
    // Get voice metadata
    const voiceData = this.state.voicesData.get(voiceId);
    const languageCode = voiceData?.language || 'en-US';
    
    const previewText = 'Hello! This is a preview of how this voice sounds. You can use this to test different voices before generating your full audio.';
    
    try {
      showToast('Generating preview...', 'info');
      
      const audioBlob = await this.ttsManager.synthesize(
        provider,
        apiKey,
        previewText,
        voiceId,
        { 
          languageCode: languageCode,
          speed: parseFloat(document.getElementById('audioSpeed')?.value || 1.0),
          pitch: parseFloat(document.getElementById('audioPitch')?.value || 0),
          stability: parseFloat(document.getElementById('stability')?.value || 0.5),
          similarity: parseFloat(document.getElementById('similarity')?.value || 0.5)
        }
      );
      
      const audio = new Audio(URL.createObjectURL(audioBlob));
      audio.play();
      
      showToast('Playing preview', 'success');
      
    } catch (error) {
      console.error('Preview error:', error);
      showToast(`Preview failed: ${error.message}`, 'error');
    }
  }

  downloadAudio() {
    if (!this.state.generatedAudio) {
      showToast('No audio to download. Generate audio first.', 'warning');
      return;
    }
    
    const format = document.getElementById('exportFormat').value;
    const fileName = document.getElementById('fileName').value || 'audio';
    const includeMetadata = document.getElementById('includeMetadata').checked;
    
    const url = URL.createObjectURL(this.state.generatedAudio);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.${format}`;
    a.click();
    
    URL.revokeObjectURL(url);
    
    showToast('Download started!', 'success');
  }
  
  // Helper: Merge audio chunks
  async mergeAudioChunks(chunks) {
    // Simple concatenation for now
    // In production, use Web Audio API for proper merging
    return new Blob(chunks, { type: chunks[0].type });
  }
  
  // Helper: Get audio duration
  getAudioDuration(audio) {
    return new Promise((resolve) => {
      audio.addEventListener('loadedmetadata', () => {
        resolve(audio.duration);
      });
    });
  }
  
  // Helper: Format duration
  formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  toggleTheme() {
    const currentTheme = document.body.className.includes('dark') ? 'dark' : 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.body.className = `theme-${newTheme}`;
    this.storage.set('theme', newTheme);
    this.updateThemeIcon(newTheme);
    
    showToast(`${newTheme === 'dark' ? 'Dark' : 'Light'} mode activated`, 'success');
  }

  updateThemeIcon(theme) {
    const icon = document.querySelector('.theme-icon');
    icon.textContent = theme === 'dark' ? '🌙' : '☀️';
  }

  showTutorial() {
    showToast('Tutorial system coming soon!', 'info');
  }

  updateAnalyticsDashboard() {
    const stats = this.analytics.getStats();
    
    document.getElementById('statTotalChars').textContent = stats.totalCharacters.toLocaleString();
    document.getElementById('statTotalCost').textContent = `$${stats.totalCost.toFixed(2)}`;
    document.getElementById('statGenerations').textContent = stats.totalGenerations;
    document.getElementById('statFavoriteVoice').textContent = stats.favoriteVoice || '-';
  }

  resetAnalytics() {
    if (confirm('Are you sure you want to reset all analytics data?')) {
      this.analytics.reset();
      this.updateAnalyticsDashboard();
      showToast('Analytics reset successfully!', 'success');
    }
  }

  loadSettings() {
    // Load saved settings from localStorage
    const savedSettings = this.storage.get('app_settings') || {};
    // Apply settings...
  }

  handleAudioFilesSelection(event) {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    // Store files array
    if (!this.selectedAudioFiles) {
      this.selectedAudioFiles = [];
    }
    this.selectedAudioFiles = files;

    const listEl = document.getElementById('selectedAudioFiles');
    const mergeBtn = document.getElementById('mergeAudioBtn');

    listEl.innerHTML = '';
    files.forEach((file, index) => {
      const item = document.createElement('div');
      item.className = 'audio-file-item';
      item.innerHTML = `
        <span class="audio-file-name">${index + 1}. ${file.name}</span>
        <button class="audio-file-remove" data-index="${index}">✕</button>
      `;
      listEl.appendChild(item);
    });

    // Add remove listeners
    listEl.querySelectorAll('.audio-file-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const index = parseInt(e.target.dataset.index);
        this.removeAudioFile(index);
      });
    });

    mergeBtn.style.display = files.length > 1 ? 'block' : 'none';
    showToast(`${files.length} audio files selected`, 'success');
  }

  removeAudioFile(index) {
    this.selectedAudioFiles.splice(index, 1);
    
    // Re-trigger display update
    const listEl = document.getElementById('selectedAudioFiles');
    const mergeBtn = document.getElementById('mergeAudioBtn');
    
    listEl.innerHTML = '';
    this.selectedAudioFiles.forEach((file, i) => {
      const item = document.createElement('div');
      item.className = 'audio-file-item';
      item.innerHTML = `
        <span class="audio-file-name">${i + 1}. ${file.name}</span>
        <button class="audio-file-remove" data-index="${i}">✕</button>
      `;
      listEl.appendChild(item);
    });

    // Re-add listeners
    listEl.querySelectorAll('.audio-file-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.target.dataset.index);
        this.removeAudioFile(idx);
      });
    });

    mergeBtn.style.display = this.selectedAudioFiles.length > 1 ? 'block' : 'none';
    
    if (this.selectedAudioFiles.length === 0) {
      document.getElementById('audioFilesInput').value = '';
    }
  }

  async mergeAudioFiles() {
    if (!this.selectedAudioFiles || this.selectedAudioFiles.length < 2) {
      showToast('Please select at least 2 audio files', 'error');
      return;
    }

    const progressContainer = document.getElementById('progressContainer');
    const progressBar = document.getElementById('progressFill');
    const progressText = document.getElementById('progressText');

    try {
      progressContainer.style.display = 'block';
      this.state.isProcessing = true;
      await this.requestWakeLock();

      showToast(`Merging ${this.selectedAudioFiles.length} audio files...`, 'info');

      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const pcmChunks = [];
      let totalDataLength = 0;
      
      // Use first file to determine format
      let targetChannels = 2; // Default to stereo
      let targetSampleRate = 44100; // Default
      
      // Process files
      for (let i = 0; i < this.selectedAudioFiles.length; i++) {
        const file = this.selectedAudioFiles[i];
        const progress = (i / this.selectedAudioFiles.length) * 100;
        progressBar.style.width = `${progress}%`;
        progressText.textContent = `Processing file ${i + 1} of ${this.selectedAudioFiles.length}...`;
        
        // Yield to UI to prevent freezing
        await new Promise(resolve => setTimeout(resolve, 10));

        try {
          const arrayBuffer = await file.arrayBuffer();
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          
          if (i === 0) {
            targetChannels = audioBuffer.numberOfChannels;
            targetSampleRate = audioBuffer.sampleRate;
          }
          
          // Resample if necessary
          let processedBuffer = audioBuffer;
          if (audioBuffer.sampleRate !== targetSampleRate) {
             const offlineCtx = new OfflineAudioContext(
               targetChannels,
               Math.ceil(audioBuffer.duration * targetSampleRate),
               targetSampleRate
             );
             const source = offlineCtx.createBufferSource();
             source.buffer = audioBuffer;
             source.connect(offlineCtx.destination);
             source.start();
             processedBuffer = await offlineCtx.startRendering();
          }
          
          // Handle channel mismatch
          if (processedBuffer.numberOfChannels !== targetChannels) {
             const offlineCtx = new OfflineAudioContext(
               targetChannels,
               processedBuffer.length,
               processedBuffer.sampleRate
             );
             const source = offlineCtx.createBufferSource();
             source.buffer = processedBuffer;
             source.connect(offlineCtx.destination);
             source.start();
             processedBuffer = await offlineCtx.startRendering();
          }

          // Convert to PCM
          const pcm = this.audioBufferToPCM(processedBuffer);
          pcmChunks.push(pcm);
          totalDataLength += pcm.byteLength;
          
        } catch (err) {
          console.error(`Error processing file ${file.name}:`, err);
          showToast(`Skipped ${file.name}: ${err.message}`, 'warning');
        }
      }

      progressBar.style.width = '90%';
      progressText.textContent = 'Creating final WAV file...';
      await new Promise(resolve => setTimeout(resolve, 10));

      // Create WAV Header
      const header = this.createWavHeader(totalDataLength, targetChannels, targetSampleRate);
      
      // Combine
      const finalBlob = new Blob([header, ...pcmChunks], { type: 'audio/wav' });
      
      // Download
      const url = URL.createObjectURL(finalBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `merged-audio-${Date.now()}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 100);

      showToast('Audio merged successfully!', 'success');
      
      // Reset UI
      this.selectedAudioFiles = [];
      document.getElementById('selectedAudioFiles').innerHTML = '';
      document.getElementById('mergeAudioBtn').style.display = 'none';
      document.getElementById('audioFilesInput').value = '';

    } catch (error) {
      console.error('Merge error:', error);
      showToast(`Failed to merge: ${error.message}`, 'error');
    } finally {
      progressContainer.style.display = 'none';
      this.state.isProcessing = false;
      await this.releaseWakeLock();
    }
  }

  audioBufferToPCM(audioBuffer) {
    const numberOfChannels = audioBuffer.numberOfChannels;
    const length = audioBuffer.length;
    const buffer = new Int16Array(length * numberOfChannels);
    
    for (let i = 0; i < length; i++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const sample = Math.max(-1, Math.min(1, audioBuffer.getChannelData(channel)[i]));
        // Convert float to 16-bit PCM
        const int16 = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
        buffer[i * numberOfChannels + channel] = int16;
      }
    }
    return buffer.buffer;
  }

  createWavHeader(dataLength, numberOfChannels, sampleRate) {
    const format = 1; // PCM
    const bitDepth = 16;
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numberOfChannels * bytesPerSample;
    
    const buffer = new ArrayBuffer(44);
    const view = new DataView(buffer);

    const writeString = (offset, string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeString(36, 'data');
    view.setUint32(40, dataLength, true);

    return buffer;
  }
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new TTSApp());
} else {
  new TTSApp();
}
