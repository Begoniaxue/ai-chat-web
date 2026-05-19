import type { SSEMessage } from '../types';

type SSECallback = (message: SSEMessage) => void;
type ErrorCallback = (error: Error) => void;

export class SSEClient {
  private abortController: AbortController | null = null;
  private onMessage: SSECallback;
  private onError: ErrorCallback;
  private onComplete: () => void;

  constructor(
    onMessage: SSECallback,
    onError: ErrorCallback,
    onComplete: () => void
  ) {
    this.onMessage = onMessage;
    this.onError = onError;
    this.onComplete = onComplete;
  }

  async stream(url: string, payload: Record<string, unknown>): Promise<void> {
    this.abortController = new AbortController();

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: this.abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              this.onMessage({ type: 'done', data: '' });
              this.onComplete();
              return;
            }
            try {
              const parsed = JSON.parse(data);
              this.onMessage({ type: 'content', data: parsed.content || '' });
            } catch {
              this.onMessage({ type: 'content', data });
            }
          }
        }
      }

      this.onComplete();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        this.onComplete();
      } else {
        this.onError(error as Error);
      }
    }
  }

  stop(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }
}
