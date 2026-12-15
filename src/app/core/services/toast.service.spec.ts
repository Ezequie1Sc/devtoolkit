import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CopyButtonComponent } from '../../shared/components/copy-button/copy-button.component';
import { ClipboardService } from './clipboard.service';
import { MAX_VISIBLE_TOASTS, TOAST_DURATIONS, ToastService } from './toast.service';

describe('ToastService', () => {
  let toast: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    toast = TestBed.inject(ToastService);
  });

  afterEach(() => {
    toast.clear();
    vi.useRealTimers();
  });

  it('auto-dismisses after the default duration for its kind', () => {
    toast.success('Saved');
    expect(toast.toasts().length).toBe(1);
    vi.advanceTimersByTime(TOAST_DURATIONS.success - 1);
    expect(toast.toasts().length).toBe(1);
    vi.advanceTimersByTime(1);
    expect(toast.toasts().length).toBe(0);
  });

  it('keeps errors longer than confirmations and supports sticky toasts', () => {
    expect(TOAST_DURATIONS.error).toBeGreaterThan(TOAST_DURATIONS.success);
    toast.error('Broken', { duration: null });
    vi.advanceTimersByTime(60_000);
    expect(toast.toasts().length).toBe(1);
  });

  it('merges identical toasts instead of stacking them', () => {
    toast.success('Copied');
    toast.success('Copied');
    toast.success('Copied');
    expect(toast.toasts().length).toBe(1);
    expect(toast.toasts()[0].count).toBe(3);
    toast.error('Copied');
    expect(toast.toasts().length).toBe(2);
  });

  it('limits visible toasts and queues the rest', () => {
    for (let i = 0; i < MAX_VISIBLE_TOASTS + 2; i++) toast.info(`n${i}`, { duration: null });
    expect(toast.toasts().length).toBe(MAX_VISIBLE_TOASTS);
    expect(toast.queued()).toBe(2);
    toast.dismiss(toast.toasts()[0].id);
    expect(toast.toasts().length).toBe(MAX_VISIBLE_TOASTS);
    expect(toast.queued()).toBe(1);
  });

  it('closes manually and pauses/resumes the timer', () => {
    const id = toast.info('Hello');
    toast.pause(id);
    vi.advanceTimersByTime(TOAST_DURATIONS.info * 3);
    expect(toast.toasts().length).toBe(1);
    toast.resume(id);
    vi.advanceTimersByTime(TOAST_DURATIONS.info);
    expect(toast.toasts().length).toBe(0);

    const other = toast.warning('Close me', { duration: null });
    toast.dismiss(other);
    expect(toast.toasts().length).toBe(0);
  });
});

@Component({
  imports: [CopyButtonComponent],
  template: `<app-copy-button [value]="value()" what="Header" />`,
})
class HostComponent {
  readonly value = input('secret-token-value');
}

describe('Copy feedback', () => {
  const writeText = vi.fn();

  beforeEach(() => {
    writeText.mockReset();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  it('shows "Copied" only after a successful write and never toasts the content', async () => {
    writeText.mockResolvedValue(undefined);
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    button.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(writeText).toHaveBeenCalledWith('secret-token-value');
    expect(button.textContent).toContain('Copied');
    const toasts = TestBed.inject(ToastService).toasts();
    expect(toasts.at(-1)?.kind).toBe('success');
    expect(JSON.stringify(toasts)).not.toContain('secret-token-value');
    TestBed.inject(ToastService).clear();
  });

  it('reports a clipboard failure as an error toast without claiming success', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    const ok = await TestBed.inject(ClipboardService).copy('x');
    expect(ok).toBe(false);
    expect(TestBed.inject(ToastService).toasts().at(-1)?.kind).toBe('error');
    TestBed.inject(ToastService).clear();
  });
});
