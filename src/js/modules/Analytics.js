/**
 * Analytics - Track usage statistics
 */

export class Analytics {
  constructor() {
    this.storageKey = 'tts_analytics';
    this.data = this.load();
  }

  load() {
    const saved = localStorage.getItem(this.storageKey);
    return saved ? JSON.parse(saved) : {
      totalCharacters: 0,
      totalCost: 0,
      totalGenerations: 0,
      voiceUsage: {},
      history: []
    };
  }

  save() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.data));
  }

  trackGeneration(provider, voice, characters, cost) {
    this.data.totalCharacters += characters;
    this.data.totalCost += cost;
    this.data.totalGenerations += 1;

    // Track voice usage
    if (!this.data.voiceUsage[voice]) {
      this.data.voiceUsage[voice] = 0;
    }
    this.data.voiceUsage[voice] += 1;

    // Add to history
    this.data.history.unshift({
      date: new Date().toISOString(),
      provider,
      voice,
      characters,
      cost
    });

    // Keep only last 100 entries
    if (this.data.history.length > 100) {
      this.data.history = this.data.history.slice(0, 100);
    }

    this.save();
  }

  getStats() {
    const favoriteVoice = Object.entries(this.data.voiceUsage)
      .sort((a, b) => b[1] - a[1])[0]?.[0];

    return {
      totalCharacters: this.data.totalCharacters,
      totalCost: this.data.totalCost,
      totalGenerations: this.data.totalGenerations,
      favoriteVoice,
      recentHistory: this.data.history.slice(0, 10)
    };
  }

  reset() {
    this.data = {
      totalCharacters: 0,
      totalCost: 0,
      totalGenerations: 0,
      voiceUsage: {},
      history: []
    };
    this.save();
  }
}
