/**
 * TextProcessor - Intelligent text preprocessing and optimization
 * Features:
 * - Auto language detection
 * - OCR error correction
 * - Format artifact removal
 * - URL/email removal
 * - Number-to-word conversion
 */

export class TextProcessor {
  constructor() {
    this.languagePatterns = {
      en: /\b(the|is|are|and|of|to|in|that|it|for)\b/gi,
      es: /\b(el|la|de|que|y|a|en|un|ser|se)\b/gi,
      fr: /\b(le|la|de|et|à|un|être|dans|pour|ce)\b/gi,
      de: /\b(der|die|das|und|in|zu|den|von|ist)\b/gi
    };

    this.ocrCorrections = {
      // Common OCR errors
      'l\'ll': 'I\'ll',
      'lt': 'It',
      'lf': 'If',
      'vvith': 'with',
      'tlie': 'the',
      'tbe': 'the',
      'wben': 'when',
      'tbat': 'that'
    };

    this.numberWords = {
      0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four',
      5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine',
      10: 'ten', 11: 'eleven', 12: 'twelve', 13: 'thirteen',
      14: 'fourteen', 15: 'fifteen', 16: 'sixteen', 17: 'seventeen',
      18: 'eighteen', 19: 'nineteen', 20: 'twenty', 30: 'thirty',
      40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy',
      80: 'eighty', 90: 'ninety', 100: 'hundred', 1000: 'thousand'
    };
  }

  /**
   * Detect text language
   */
  detectLanguage(text) {
    const sample = text.substring(0, 1000).toLowerCase();
    const scores = {};

    for (const [lang, pattern] of Object.entries(this.languagePatterns)) {
      const matches = sample.match(pattern);
      scores[lang] = matches ? matches.length : 0;
    }

    const detected = Object.keys(scores).reduce((a, b) => 
      scores[a] > scores[b] ? a : b
    );

    return { language: detected, confidence: scores[detected] / 10 };
  }

  /**
   * Clean and optimize text for TTS
   */
  processText(text, options = {}) {
    const {
      removeUrls = true,
      removeEmails = true,
      fixOcrErrors = true,
      convertNumbers = true,
      removeExtraSpaces = true,
      preserveParagraphs = true,
      normalizeQuotes = true,
      addMissingPunctuation = false,
      fixSentenceBreaks = false
    } = options;

    let processed = text;

    // Remove URLs
    if (removeUrls) {
      processed = processed.replace(/https?:\/\/[^\s]+/g, '');
      processed = processed.replace(/www\.[^\s]+/g, '');
    }

    // Remove emails
    if (removeEmails) {
      processed = processed.replace(/[\w.-]+@[\w.-]+\.\w+/g, '');
    }

    // Fix common OCR errors
    if (fixOcrErrors) {
      for (const [error, correction] of Object.entries(this.ocrCorrections)) {
        const regex = new RegExp(error, 'g');
        processed = processed.replace(regex, correction);
      }
    }

    // Fix sentence breaks and add missing punctuation
    if (fixSentenceBreaks) {
      processed = this.fixSentenceBreaks(processed);
    }

    if (addMissingPunctuation) {
      processed = this.addMissingPunctuation(processed);
    }

    // Convert standalone numbers to words (optional)
    if (convertNumbers) {
      processed = processed.replace(/\b(\d{1,2})\b/g, (match, num) => {
        const n = parseInt(num);
        return this.numberWords[n] || match;
      });
    }

    // Normalize quotes
    if (normalizeQuotes) {
      processed = processed.replace(/[""]/g, '"');
      processed = processed.replace(/['']/g, "'");
    }

    // Remove extra whitespace
    if (removeExtraSpaces) {
      if (preserveParagraphs) {
        // Keep paragraph breaks but remove excessive spaces
        processed = processed.replace(/ +/g, ' ');
        processed = processed.replace(/\n{3,}/g, '\n\n');
      } else {
        processed = processed.replace(/\s+/g, ' ');
      }
    }

    // Remove formatting artifacts
    processed = processed.replace(/[\x00-\x1F\x7F]/g, ''); // Control characters
    processed = processed.replace(/�/g, ''); // Replacement character

    return processed.trim();
  }

  /**
   * Fix sentence breaks - add periods where sentences clearly end
   */
  fixSentenceBreaks(text) {
    let processed = text;

    // Add period after newline if next line starts with capital letter
    processed = processed.replace(/(\w)\n+([A-Z])/g, '$1.\n$2');

    // Add period before capital letter if previous word ends without punctuation
    // and there's a space (likely new sentence)
    processed = processed.replace(/([a-z])\s{2,}([A-Z])/g, '$1. $2');

    // Fix common sentence endings without punctuation
    processed = processed.replace(/(\w)\s+(However|Therefore|Moreover|Furthermore|Additionally|Also|Thus|Hence)/g, '$1. $2');
    processed = processed.replace(/(\w)\s+(But|And|So|Or|Yet)\s+([A-Z])/g, '$1. $2 $3');

    return processed;
  }

  /**
   * Add missing punctuation at the end of sentences
   */
  addMissingPunctuation(text) {
    let processed = text;

    // Split into lines
    const lines = processed.split('\n');
    const fixedLines = lines.map(line => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      // Check if line ends with punctuation
      const lastChar = trimmed[trimmed.length - 1];
      if (!/[.!?,;:]/.test(lastChar)) {
        // Add period if it looks like a complete sentence
        // (has at least 3 words and starts with capital letter)
        const words = trimmed.split(/\s+/);
        if (words.length >= 3 && /^[A-Z]/.test(trimmed)) {
          return line + '.';
        }
      }
      return line;
    });

    processed = fixedLines.join('\n');

    // Add commas for better pacing in long sentences
    processed = this.addNaturalCommas(processed);

    return processed;
  }

  /**
   * Add commas for natural pauses in long sentences
   */
  addNaturalCommas(text) {
    let processed = text;

    // Add comma after conjunctive adverbs if not already present
    const conjunctives = ['however', 'therefore', 'moreover', 'furthermore', 'additionally', 
                          'consequently', 'meanwhile', 'nevertheless', 'otherwise'];
    
    conjunctives.forEach(word => {
      // Add comma after conjunctive adverb at sentence start
      const regex1 = new RegExp(`\\b${word}\\s+(?!,)`, 'gi');
      processed = processed.replace(regex1, `${word}, `);
      
      // Add commas around conjunctive adverb in middle of sentence
      const regex2 = new RegExp(`\\s+${word}\\s+`, 'gi');
      processed = processed.replace(regex2, `, ${word}, `);
    });

    // Fix double commas
    processed = processed.replace(/,\s*,/g, ',');
    
    // Add comma before coordinating conjunctions in compound sentences
    processed = processed.replace(/(\w+)\s+(and|but|or|so|yet)\s+([A-Z]\w+)/g, '$1, $2 $3');

    return processed;
  }

  /**
   * Analyze punctuation issues
   */
  analyzePunctuation(text) {
    const issues = [];
    const lines = text.split('\n');
    let missingPunctuation = 0;
    let longSentences = 0;

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      const lastChar = trimmed[trimmed.length - 1];
      const words = trimmed.split(/\s+/);

      // Check for missing punctuation
      if (!/[.!?,;:]/.test(lastChar) && words.length >= 3) {
        missingPunctuation++;
      }

      // Check for very long sentences (likely missing punctuation)
      if (words.length > 30 && (trimmed.match(/[.!?]/g) || []).length === 0) {
        longSentences++;
      }
    });

    if (missingPunctuation > 0) {
      issues.push({
        type: 'warning',
        message: `${missingPunctuation} line(s) missing ending punctuation`,
        count: missingPunctuation,
        fix: 'addMissingPunctuation'
      });
    }

    if (longSentences > 0) {
      issues.push({
        type: 'warning',
        message: `${longSentences} very long sentence(s) detected - may need breaks`,
        count: longSentences,
        fix: 'fixSentenceBreaks'
      });
    }

    return issues;
  }

  /**
   * Generate preprocessing suggestions
   */
  analyzeTtext(text) {
    const suggestions = [];
    const issues = {
      urls: 0,
      emails: 0,
      numbers: 0,
      extraSpaces: 0,
      specialChars: 0,
      punctuation: 0
    };

    // Analyze punctuation
    const punctuationIssues = this.analyzePunctuation(text);
    if (punctuationIssues.length > 0) {
      suggestions.push(...punctuationIssues);
      issues.punctuation = punctuationIssues.reduce((sum, issue) => sum + (issue.count || 0), 0);
    }

    // Count URLs
    const urls = text.match(/https?:\/\/[^\s]+/g);
    if (urls) {
      issues.urls = urls.length;
      suggestions.push({
        type: 'warning',
        message: `Found ${urls.length} URL(s) that will be removed for better speech`,
        fix: 'removeUrls'
      });
    }

    // Count emails
    const emails = text.match(/[\w.-]+@[\w.-]+\.\w+/g);
    if (emails) {
      issues.emails = emails.length;
      suggestions.push({
        type: 'info',
        message: `Found ${emails.length} email address(es) that can be removed`,
        fix: 'removeEmails'
      });
    }

    // Count numbers
    const numbers = text.match(/\b\d+\b/g);
    if (numbers && numbers.length > 5) {
      issues.numbers = numbers.length;
      suggestions.push({
        type: 'info',
        message: `${numbers.length} numbers can be converted to words for natural speech`,
        fix: 'convertNumbers'
      });
    }

    // Check for extra spaces
    const extraSpaces = text.match(/  +/g);
    if (extraSpaces) {
      issues.extraSpaces = extraSpaces.length;
      suggestions.push({
        type: 'warning',
        message: 'Multiple consecutive spaces detected',
        fix: 'removeExtraSpaces'
      });
    }

    // Check for special characters
    const specialChars = text.match(/[^\w\s.,!?;:'"()-]/g);
    if (specialChars && specialChars.length > 10) {
      issues.specialChars = specialChars.length;
      suggestions.push({
        type: 'warning',
        message: `${specialChars.length} special characters may affect speech quality`,
        fix: 'cleanSpecialChars'
      });
    }

    return { issues, suggestions };
  }

  /**
   * Apply auto-fix based on suggestions
   */
  autoFix(text, suggestions) {
    const fixes = suggestions.map(s => s.fix);
    const options = {};
    
    fixes.forEach(fix => {
      options[fix] = true;
    });

    return this.processText(text, options);
  }

  /**
   * Validate text for TTS
   */
  validate(text, maxLength = 350000) {
    const errors = [];
    const warnings = [];

    if (!text || text.trim().length === 0) {
      errors.push('Text is empty');
      return { valid: false, errors, warnings };
    }

    if (text.length > maxLength) {
      errors.push(`Text exceeds maximum length of ${maxLength} characters`);
    }

    // Check for excessive repetition
    const words = text.toLowerCase().split(/\s+/);
    const wordCounts = {};
    words.forEach(word => {
      wordCounts[word] = (wordCounts[word] || 0) + 1;
    });

    const totalWords = words.length;
    for (const [word, count] of Object.entries(wordCounts)) {
      if (count / totalWords > 0.1 && word.length > 3) {
        warnings.push(`Word "${word}" appears ${count} times (${Math.round(count/totalWords*100)}%)`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      stats: {
        characters: text.length,
        words: totalWords,
        sentences: (text.match(/[.!?]+/g) || []).length,
        paragraphs: (text.match(/\n\n+/g) || []).length + 1
      }
    };
  }
}
