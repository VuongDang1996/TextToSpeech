/**
 * CostCalculator - Calculate API usage costs
 */

export class CostCalculator {
  constructor() {
    this.pricing = {
      google: {
        standard: 4 / 1000000,      // $4 per 1M chars
        wavenet: 16 / 1000000,      // $16 per 1M chars
        neural2: 16 / 1000000,
        studio: 160 / 1000000
      },
      elevenlabs: {
        default: 30 / 1000000       // ~$30 per 1M chars
      }
    };
  }

  calculate(provider, characters, voice = null) {
    let costPerChar = 0;

    if (provider === 'google') {
      const voiceType = this.getVoiceType(voice);
      costPerChar = this.pricing.google[voiceType] || this.pricing.google.standard;
    } else if (provider === 'elevenlabs') {
      costPerChar = this.pricing.elevenlabs.default;
    }

    const cost = characters * costPerChar;
    
    return {
      characters,
      costPerChar,
      cost,
      costFormatted: `$${cost.toFixed(4)}`
    };
  }

  getVoiceType(voice) {
    if (!voice) return 'standard';
    const v = voice.toLowerCase();
    if (v.includes('wavenet')) return 'wavenet';
    if (v.includes('neural')) return 'neural2';
    if (v.includes('studio')) return 'studio';
    return 'standard';
  }

  estimateBatch(provider, files) {
    let totalChars = 0;
    let totalCost = 0;

    files.forEach(file => {
      const chars = file.characters || 0;
      const calc = this.calculate(provider, chars, file.voice);
      totalChars += chars;
      totalCost += calc.cost;
    });

    return {
      files: files.length,
      totalCharacters: totalChars,
      totalCost,
      avgCostPerFile: totalCost / files.length
    };
  }
}
