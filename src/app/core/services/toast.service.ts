import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  /** Optional second line. Never include user input here (tokens, payloads, text). */
  description?: string;
  /** Milliseconds before auto-dismiss; `null` keeps the toast until it is closed. */
  duration?: number | null;
}

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  description: string;
  /** How many identical toasts were merged into this one. */
  count: number;
  duration: number | null;
}

/** Default lifetimes: short for confirmations, longer for problems the user must read. */
export const TOAST_DURATIONS: Record<ToastKind, number> = {
  success: 3000,
  info: 4000,
  warning: 5000,
  error: 7000,
};

export const MAX_VISIBLE_TOASTS = 3;

interface Timer {
  handle: ReturnType<typeof setTimeout> | undefined;
  remaining: number;
  startedAt: number;
}

/**
 * Global notification queue (Sonner / Geist inspired, Angular-native).
 * - Identical toasts (kind + title + description) are merged and their timer restarts.
 * - At most MAX_VISIBLE_TOASTS are shown; the rest wait in a queue and start their timer
 *   only when they become visible.
 * - Timers pause while the toast is hovered or focused and are always cleared.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 0;
  private readonly all = signal<Toast[]>([]);
  private readonly timers = new Map<number, Timer>();

  /** Toasts currently on screen, oldest first. */
  readonly toasts = computed(() => this.all().slice(0, MAX_VISIBLE_TOASTS));
  /** Toasts waiting for a free slot. */
  readonly queued = computed(() => Math.max(0, this.all().length - MAX_VISIBLE_TOASTS));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clear());
  }

  success(title: string, options?: ToastOptions): number {
    return this.show(title, 'success', options);
  }
  error(title: string, options?: ToastOptions): number {
    return this.show(title, 'error', options);
  }
  warning(title: string, options?: ToastOptions): number {
    return this.show(title, 'warning', options);
  }
  info(title: string, options?: ToastOptions): number {
    return this.show(title, 'info', options);
  }

  show(title: string, kind: ToastKind = 'info', options: ToastOptions = {}): number {
    const description = options.description ?? '';
    const duration = options.duration === undefined ? TOAST_DURATIONS[kind] : options.duration;

    const duplicate = this.all().find(
      (t) => t.kind === kind && t.title === title && t.description === description,
    );
    if (duplicate) {
      const visible = this.toasts().some((t) => t.id === duplicate.id);
      this.all.update((list) =>
        list.map((t) => (t.id === duplicate.id ? { ...t, count: t.count + 1 } : t)),
      );
      if (visible) this.startTimer(duplicate.id, duplicate.duration);
      return duplicate.id;
    }

    const toast: Toast = { id: ++this.seq, kind, title, description, count: 1, duration };
    this.all.update((list) => [...list, toast]);
    this.syncTimers();
    return toast.id;
  }

  dismiss(id: number): void {
    this.stopTimer(id);
    this.all.update((list) => list.filter((t) => t.id !== id));
    this.syncTimers();
  }

  clear(): void {
    for (const id of [...this.timers.keys()]) this.stopTimer(id);
    this.all.set([]);
  }

  /** Hover / focus: freeze the remaining time. */
  pause(id: number): void {
    const timer = this.timers.get(id);
    if (!timer?.handle) return;
    clearTimeout(timer.handle);
    timer.remaining -= Date.now() - timer.startedAt;
    timer.handle = undefined;
  }

  resume(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.handle) return;
    this.arm(id, timer, Math.max(timer.remaining, 1000));
  }

  /** Visible toasts get a timer; queued ones wait. */
  private syncTimers(): void {
    for (const toast of this.toasts()) {
      if (!this.timers.has(toast.id)) this.startTimer(toast.id, toast.duration);
    }
  }

  private startTimer(id: number, duration: number | null): void {
    this.stopTimer(id);
    if (duration === null) return;
    this.arm(id, { handle: undefined, remaining: duration, startedAt: 0 }, duration);
  }

  private arm(id: number, timer: Timer, ms: number): void {
    timer.remaining = ms;
    timer.startedAt = Date.now();
    timer.handle = setTimeout(() => this.dismiss(id), ms);
    this.timers.set(id, timer);
  }

  private stopTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.handle) clearTimeout(timer.handle);
    this.timers.delete(id);
  }
}
