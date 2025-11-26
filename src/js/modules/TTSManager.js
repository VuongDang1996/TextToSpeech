/**
 * TTSManager - Manages TTS providers and API calls
 */

export class TTSManager {
  constructor() {
    this.providers = {
      google: {
        name: 'Google Cloud TTS',
        voicesEndpoint: 'https://texttospeech.googleapis.com/v1/voices',
        synthesizeEndpoint: 'https://texttospeech.googleapis.com/v1/text:synthesize',
        maxChars: 3000
      },
      elevenlabs: {
        name: 'ElevenLabs',
        voicesEndpoint: 'https://api.elevenlabs.io/v1/voices',
        synthesizeEndpoint: 'https://api.elevenlabs.io/v1/text-to-speech',
        maxChars: 5000
      }
    };
  }

  async loadVoices(provider, apiKey) {
    if (provider === 'google') {
      return await this.loadGoogleVoices(apiKey);
    } else if (provider === 'elevenlabs') {
      return await this.loadElevenLabsVoices(apiKey);
    }
    throw new Error('Unknown provider');
  }

  async loadGoogleVoices(apiKey) {
    const response = await fetch(`${this.providers.google.voicesEndpoint}?key=${apiKey}`);
    
    if (!response.ok) {
      throw new Error('Failed to load Google voices');
    }

    const data = await response.json();
    
    // Filter and format voices
    return data.voices
      .filter(v => v.languageCodes[0].startsWith('en'))
      .map(v => ({
        id: v.name,
        name: `${v.name} (${v.ssmlGender})`,
        language: v.languageCodes[0],
        gender: v.ssmlGender,
        type: this.getGoogleVoiceType(v.name),
        provider: 'google',
        metadata: v
      }));
  }

  async loadElevenLabsVoices(apiKey) {
    const response = await fetch(this.providers.elevenlabs.voicesEndpoint, {
      headers: { 'xi-api-key': apiKey }
    });

    if (!response.ok) {
      throw new Error('Failed to load ElevenLabs voices');
    }

    const data = await response.json();
    
    return data.voices.map(v => ({
      id: v.voice_id,
      name: v.name,
      language: 'en',
      type: 'premium',
      provider: 'elevenlabs',
      metadata: v
    }));
  }

  getGoogleVoiceType(name) {
    if (name.includes('Wavenet')) return 'wavenet';
    if (name.includes('Neural2')) return 'neural2';
    if (name.includes('Studio')) return 'studio';
    return 'standard';
  }

  async synthesize(provider, apiKey, text, voice, options = {}) {
    if (provider === 'google') {
      return await this.synthesizeGoogle(apiKey, text, voice, options);
    } else if (provider === 'elevenlabs') {
      return await this.synthesizeElevenLabs(apiKey, text, voice, options);
    }
  }

  async synthesizeGoogle(apiKey, text, voiceName, options) {
    // Validate text length
    if (text.length > this.providers.google.maxChars) {
      throw new Error(`Text chunk too long: ${text.length} chars (max ${this.providers.google.maxChars})`);
    }
    
    const response = await fetch(`${this.providers.google.synthesizeEndpoint}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text },
        voice: {
          languageCode: options.languageCode || 'en-US',
          name: voiceName
        },
        audioConfig: {
          audioEncoding: 'MP3',
          pitch: options.pitch || 0,
          speakingRate: options.speed || 1.0
        }
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Synthesis failed');
    }

    const data = await response.json();
    return this.base64ToBlob(data.audioContent, 'audio/mp3');
  }

  async synthesizeElevenLabs(apiKey, text, voiceId, options) {
    const response = await fetch(`${this.providers.elevenlabs.synthesizeEndpoint}/${voiceId}`, {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: options.stability || 0.5,
          similarity_boost: options.similarity || 0.5
        }
      })
    });

    if (!response.ok) {
      throw new Error('ElevenLabs synthesis failed');
    }

    return await response.blob();
  }

  base64ToBlob(base64, mimeType) {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  }
}
