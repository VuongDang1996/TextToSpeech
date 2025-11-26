/**
 * ChunkingEngine - Advanced text chunking with context preservation
 * Features:
 * - Sentence-aware chunking
 * - Paragraph context preservation
 * - Smart break point detection
 * - Metadata tagging for each chunk
 */

export class ChunkingEngine {
  constructor(maxChunkSize = 5000) {
    this.maxChunkSize = maxChunkSize;
    this.sentenceEnders = /[.!?。！？]+/g;
    this.paragraphBreak = /\n\n+/g;
  }

  /**
   * Split text into optimized chunks
   */
  chunk(text, options = {}) {
    const {
      preserveParagraphs = true,
      preserveSentences = true,
      addOverlap = false,
      overlapSize = 50,
      maxSize = this.maxChunkSize
    } = options;

    if (text.length <= maxSize) {
      return [{
        text: text,
        index: 0,
        start: 0,
        end: text.length,
        type: 'complete',
        metadata: {
          wordCount: text.split(/\s+/).length,
          sentenceCount: (text.match(this.sentenceEnders) || []).length
        }
      }];
    }

    let chunks = [];

    if (preserveParagraphs) {
      chunks = this._chunkByParagraphs(text, maxSize);
    } else if (preserveSentences) {
      chunks = this._chunkBySentences(text, maxSize);
    } else {
      chunks = this._chunkByWords(text, maxSize);
    }

    // Add overlap if requested
    if (addOverlap && chunks.length > 1) {
      chunks = this._addOverlap(chunks, overlapSize);
    }

    // Add metadata to each chunk
    return chunks.map((chunk, index) => ({
      ...chunk,
      index,
      total: chunks.length,
      percentage: ((index + 1) / chunks.length * 100).toFixed(1)
    }));
  }

  /**
   * Chunk by paragraphs with size constraints
   */
  _chunkByParagraphs(text, maxSize) {
    const paragraphs = text.split(this.paragraphBreak);
    const chunks = [];
    let currentChunk = '';
    let start = 0;

    for (const paragraph of paragraphs) {
      const trimmedPara = paragraph.trim();
      if (!trimmedPara) continue;

      // If single paragraph is too large, split it
      if (trimmedPara.length > maxSize) {
        if (currentChunk) {
          chunks.push(this._createChunk(currentChunk, start, start + currentChunk.length, 'paragraph'));
          start += currentChunk.length;
          currentChunk = '';
        }

        // Split large paragraph by sentences
        const sentenceChunks = this._chunkBySentences(trimmedPara, maxSize);
        chunks.push(...sentenceChunks.map(c => ({
          ...c,
          start: start + c.start,
          end: start + c.end
        })));
        start += trimmedPara.length;
        continue;
      }

      // Try to add paragraph to current chunk
      const testChunk = currentChunk ? currentChunk + '\n\n' + trimmedPara : trimmedPara;
      
      if (testChunk.length > maxSize) {
        // Current chunk is full, save it and start new one
        if (currentChunk) {
          chunks.push(this._createChunk(currentChunk, start, start + currentChunk.length, 'paragraph'));
          start += currentChunk.length + 2; // +2 for paragraph break
        }
        currentChunk = trimmedPara;
      } else {
        currentChunk = testChunk;
      }
    }

    // Add remaining chunk
    if (currentChunk) {
      chunks.push(this._createChunk(currentChunk, start, start + currentChunk.length, 'paragraph'));
    }

    return chunks;
  }

  /**
   * Chunk by sentences
   */
  _chunkBySentences(text, maxSize) {
    const sentences = text.match(/[^.!?。！？]+[.!?。！？]+/g) || [text];
    const chunks = [];
    let currentChunk = '';
    let start = 0;

    for (const sentence of sentences) {
      const trimmedSent = sentence.trim();
      if (!trimmedSent) continue;

      // If single sentence is too large, split by commas or words
      if (trimmedSent.length > maxSize) {
        if (currentChunk) {
          chunks.push(this._createChunk(currentChunk, start, start + currentChunk.length, 'sentence'));
          start += currentChunk.length + 1;
          currentChunk = '';
        }

        // Split by commas first
        const commaParts = trimmedSent.split(/,\s*/);
        if (commaParts.length > 1 && commaParts[0].length < maxSize) {
          // Has commas, use them to split
          let tempChunk = '';
          for (const part of commaParts) {
            const testChunk = tempChunk ? tempChunk + ', ' + part : part;
            if (testChunk.length > maxSize) {
              if (tempChunk) {
                chunks.push(this._createChunk(tempChunk, start, start + tempChunk.length, 'sentence'));
                start += tempChunk.length + 2;
              }
              tempChunk = part;
            } else {
              tempChunk = testChunk;
            }
          }
          if (tempChunk) {
            chunks.push(this._createChunk(tempChunk, start, start + tempChunk.length, 'sentence'));
            start += tempChunk.length;
          }
        } else {
          // No commas or still too long, split by words
          const wordChunks = this._chunkByWords(trimmedSent, maxSize);
          chunks.push(...wordChunks.map(c => ({
            ...c,
            start: start + c.start,
            end: start + c.end
          })));
          start += trimmedSent.length;
        }
        continue;
      }

      const testChunk = currentChunk ? currentChunk + ' ' + trimmedSent : trimmedSent;
      
      if (testChunk.length > maxSize) {
        if (currentChunk) {
          chunks.push(this._createChunk(currentChunk, start, start + currentChunk.length, 'sentence'));
          start += currentChunk.length + 1;
        }
        currentChunk = trimmedSent;
      } else {
        currentChunk = testChunk;
      }
    }

    if (currentChunk) {
      chunks.push(this._createChunk(currentChunk, start, start + currentChunk.length, 'sentence'));
    }

    return chunks;
  }

  /**
   * Chunk by words (fallback for very long sentences)
   */
  _chunkByWords(text, maxSize) {
    const words = text.split(/\s+/);
    const chunks = [];
    let currentChunk = '';
    let start = 0;

    for (const word of words) {
      const testChunk = currentChunk ? currentChunk + ' ' + word : word;
      
      if (testChunk.length > maxSize) {
        if (currentChunk) {
          chunks.push(this._createChunk(currentChunk, start, start + currentChunk.length, 'word'));
          start += currentChunk.length + 1;
        }
        currentChunk = word;
      } else {
        currentChunk = testChunk;
      }
    }

    if (currentChunk) {
      chunks.push(this._createChunk(currentChunk, start, start + currentChunk.length, 'word'));
    }

    return chunks;
  }

  /**
   * Add overlap between chunks for smoother transitions
   */
  _addOverlap(chunks, overlapSize) {
    if (chunks.length < 2) return chunks;

    return chunks.map((chunk, index) => {
      if (index === 0) return chunk;

      const prevChunk = chunks[index - 1];
      const prevText = prevChunk.text;
      const overlapText = prevText.slice(-overlapSize);

      return {
        ...chunk,
        text: overlapText + ' ' + chunk.text,
        hasOverlap: true,
        overlapSize
      };
    });
  }

  /**
   * Create chunk object with metadata
   */
  _createChunk(text, start, end, type) {
    const words = text.split(/\s+/);
    const sentences = (text.match(this.sentenceEnders) || []).length;

    return {
      text: text.trim(),
      start,
      end,
      type,
      metadata: {
        length: text.length,
        wordCount: words.length,
        sentenceCount: sentences,
        avgWordLength: words.reduce((sum, w) => sum + w.length, 0) / words.length
      }
    };
  }

  /**
   * Estimate processing time for chunks
   */
  estimateTime(chunks, charsPerSecond = 1000) {
    const totalChars = chunks.reduce((sum, chunk) => sum + chunk.text.length, 0);
    const processingTime = totalChars / charsPerSecond;
    const apiCalls = chunks.length;
    const delayTime = (apiCalls - 1) * 0.5; // 500ms delay between chunks

    return {
      processingTime: Math.ceil(processingTime),
      delayTime,
      totalTime: Math.ceil(processingTime + delayTime),
      apiCalls,
      avgChunkSize: Math.round(totalChars / apiCalls)
    };
  }

  /**
   * Validate chunks
   */
  validateChunks(chunks, maxSize) {
    const issues = [];

    chunks.forEach((chunk, index) => {
      if (chunk.text.length > maxSize) {
        issues.push({
          chunkIndex: index,
          type: 'error',
          message: `Chunk ${index + 1} exceeds maximum size (${chunk.text.length} > ${maxSize})`
        });
      }

      if (chunk.text.length < 10) {
        issues.push({
          chunkIndex: index,
          type: 'warning',
          message: `Chunk ${index + 1} is very small (${chunk.text.length} chars)`
        });
      }
    });

    return {
      valid: issues.filter(i => i.type === 'error').length === 0,
      issues
    };
  }

  /**
   * Optimize chunk distribution
   */
  optimizeChunks(chunks, targetSize) {
    // Try to balance chunk sizes
    const optimized = [];
    let buffer = '';

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      buffer += (buffer ? ' ' : '') + chunk.text;

      // Check if we should create a new chunk
      const isLast = i === chunks.length - 1;
      const isOptimalSize = buffer.length >= targetSize * 0.8;
      const wouldExceed = buffer.length + (chunks[i + 1]?.text.length || 0) > targetSize * 1.2;

      if (isLast || (isOptimalSize && wouldExceed)) {
        optimized.push(this._createChunk(buffer, 0, buffer.length, chunk.type));
        buffer = '';
      }
    }

    return optimized;
  }
}
