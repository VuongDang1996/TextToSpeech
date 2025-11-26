/**
 * BatchQueue - Manage batch processing of multiple files
 */

export class BatchQueue {
  constructor() {
    this.queue = [];
    this.processing = false;
    this.currentIndex = 0;
  }

  add(file, voice, options = {}) {
    this.queue.push({
      id: Date.now() + Math.random(),
      file,
      voice,
      options,
      status: 'pending',
      progress: 0,
      result: null,
      error: null
    });
  }

  remove(id) {
    this.queue = this.queue.filter(item => item.id !== id);
  }

  clear() {
    this.queue = [];
    this.currentIndex = 0;
    this.processing = false;
  }

  getQueue() {
    return [...this.queue];
  }

  async processAll(processCallback, progressCallback) {
    if (this.processing) return;
    
    this.processing = true;
    this.currentIndex = 0;

    for (let i = 0; i < this.queue.length; i++) {
      const item = this.queue[i];
      this.currentIndex = i;

      try {
        item.status = 'processing';
        progressCallback?.(i, this.queue.length, item);

        const result = await processCallback(item);
        
        item.status = 'completed';
        item.result = result;
        item.progress = 100;
      } catch (error) {
        item.status = 'error';
        item.error = error.message;
      }

      progressCallback?.(i + 1, this.queue.length, item);
    }

    this.processing = false;
  }

  getProgress() {
    const completed = this.queue.filter(i => i.status === 'completed').length;
    const failed = this.queue.filter(i => i.status === 'error').length;
    const pending = this.queue.filter(i => i.status === 'pending').length;

    return {
      total: this.queue.length,
      completed,
      failed,
      pending,
      percentage: this.queue.length > 0 ? (completed / this.queue.length) * 100 : 0
    };
  }
}
