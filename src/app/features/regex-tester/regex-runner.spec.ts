import { RegexRunner, RegexWorkerRequest, WorkerLike } from './regex-runner';
import { executeRegex } from '../../core/utils/regex.utils';

class FakeWorker implements WorkerLike {
  onmessage: WorkerLike['onmessage'] = null;
  onerror: WorkerLike['onerror'] = null;
  terminated = false;
  constructor(private readonly respond: boolean) {}
  postMessage(msg: RegexWorkerRequest): void {
    if (!this.respond) return; // simulates catastrophic backtracking: never answers
    queueMicrotask(() =>
      this.onmessage?.({
        data: { id: msg.id, result: executeRegex(msg.pattern, msg.flags, msg.text) },
      } as MessageEvent),
    );
  }
  terminate(): void {
    this.terminated = true;
  }
}

describe('RegexRunner', () => {
  it('returns results from the worker', async () => {
    const runner = new RegexRunner(() => new FakeWorker(true), 100);
    const r = await runner.run('\\d', 'g', 'a1b2');
    expect(r.ok && r.matches.length).toBe(2);
  });

  it('times out and terminates a hung worker', async () => {
    vi.useFakeTimers();
    const workers: FakeWorker[] = [];
    const runner = new RegexRunner(() => {
      const w = new FakeWorker(false);
      workers.push(w);
      return w;
    }, 50);
    const pending = runner.run('(a+)+$', '', 'a'.repeat(40) + 'b');
    vi.advanceTimersByTime(60);
    expect(await pending).toEqual({ ok: false, error: 'timeout' });
    expect(workers[0].terminated).toBe(true);
    vi.useRealTimers();
  });

  it('recreates the worker after a timeout', async () => {
    vi.useFakeTimers();
    let created = 0;
    const runner = new RegexRunner(() => new FakeWorker(++created > 1), 50);
    const first = runner.run('a', 'g', 'a');
    vi.advanceTimersByTime(60);
    expect(await first).toMatchObject({ ok: false, error: 'timeout' });
    vi.useRealTimers();
    expect(await runner.run('a', 'g', 'aa')).toMatchObject({ ok: true });
    expect(created).toBe(2);
  });

  it('falls back to synchronous execution when workers are unavailable', async () => {
    const runner = new RegexRunner(() => null);
    expect(await runner.run('b', 'g', 'abc')).toMatchObject({
      ok: true,
      matches: [{ value: 'b' }],
    });
  });
});
