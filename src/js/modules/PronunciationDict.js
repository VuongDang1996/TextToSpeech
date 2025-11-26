/**
 * PronunciationDict - Custom pronunciation dictionary
 */

export class PronunciationDict {
  constructor() {
    this.storageKey = 'pronunciation_dict';
    this.dict = this.load();
  }

  load() {
    const saved = localStorage.getItem(this.storageKey);
    return saved ? JSON.parse(saved) : {};
  }

  save() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.dict));
  }

  add(word, pronunciation) {
    this.dict[word.toLowerCase()] = pronunciation;
    this.save();
  }

  remove(word) {
    delete this.dict[word.toLowerCase()];
    this.save();
  }

  get(word) {
    return this.dict[word.toLowerCase()];
  }

  getAll() {
    return { ...this.dict };
  }

  applyToText(text) {
    let result = text;
    Object.entries(this.dict).forEach(([word, pronunciation]) => {
      const regex = new RegExp(`\\b${word}\\b`, 'gi');
      result = result.replace(regex, pronunciation);
    });
    return result;
  }
}
