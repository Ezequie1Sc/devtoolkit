import { executeRegex, RegexResult } from '../../core/utils/regex.utils';

export const REGEX_TIMEOUT_MS = 1_500;

export interface RegexWorkerRequest {
  id: number;
  pattern: string;
  flags: string;
  text: string;
}

export interface RegexWorkerResponse {
  id: number;
  result: RegexResult;
}

/** Minimal worker contract so the runner can be tested with a fake. */
export interface WorkerLike {
  onmessage: ((event: MessageEvent<RegexWorkerResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(message: RegexWorkerRequest): void;
  terminate(): void;
}

export type WorkerFactory = () => WorkerLike;

export function defaultWorkerFactory(): WorkerLike | null {
  if (typeof Worker === 'undefined') return null;
  return new Worker(new URL('./regex.worker', import.meta.url), {
    type: 'module',
  }) as unknown as WorkerLike;
}

/**
 * Runs regular expressions off the main thread. If the worker does not answer
 * within the timeout (e.g. catastrophic backtracking) it is terminated and recreated.
 */
export class RegexRunner {
  private worker: WorkerLike | null = null;
  private seq = 0;
  private pending: {
    id: number;
    resolve: (r: RegexResult) => void;
    timer: ReturnType<typeof setTimeout>;
  } | null = null;

  constructor(
    private readonly factory: () => WorkerLike | null = defaultWorkerFactory,
    private readonly timeoutMs = REGEX_TIMEOUT_MS,
  ) {}

  run(pattern: string, flags: string, text: string): Promise<RegexResult> {
    this.cancelPending();
    const worker = this.ensureWorker();
    // Fallback when Web Workers are unavailable: inputs are already size-limited.
    if (!worker) return Promise.resolve(executeRegex(pattern, flags, text));

    const id = ++this.seq;
    return new Promise<RegexResult>((resolve) => {
      const timer = setTimeout(() => {
        this.pending = null;
        this.destroyWorker();
        resolve({ ok: false, error: 'timeout' });
      }, this.timeoutMs);
      this.pending = { id, resolve, timer };
      worker.postMessage({ id, pattern, flags, text });
    });
  }

  dispose(): void {
    this.cancelPending();
    this.destroyWorker();
  }

  private ensureWorker(): WorkerLike | null {
    if (this.worker) return this.worker;
    const worker = this.factory();
    if (!worker) return null;
    worker.onmessage = ({ data }) => {
      if (!this.pending || data.id !== this.pending.id) return;
      clearTimeout(this.pending.timer);
      const { resolve } = this.pending;
      this.pending = null;
      resolve(data.result);
    };
    worker.onerror = () => {
      if (!this.pending) return;
      clearTimeout(this.pending.timer);
      const { resolve } = this.pending;
      this.pending = null;
      this.destroyWorker();
      resolve({ ok: false, error: 'invalidPattern' });
    };
    this.worker = worker;
    return worker;
  }

  /** A newer request supersedes the previous one; the stale promise resolves as superseded-empty. */
  private cancelPending(): void {
    if (!this.pending) return;
    clearTimeout(this.pending.timer);
    // Terminate so a long-running stale execution cannot delay the new one.
    this.destroyWorker();
    this.pending.resolve({ ok: true, matches: [], truncated: false });
    this.pending = null;
  }

  private destroyWorker(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}
