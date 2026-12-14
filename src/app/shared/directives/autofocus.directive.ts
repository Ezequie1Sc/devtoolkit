import { AfterViewInit, Directive, ElementRef, inject } from '@angular/core';

/** Focuses the host element once rendered (only on pointer-capable desktop layouts). */
@Directive({ selector: '[appAutofocus]' })
export class AutofocusDirective implements AfterViewInit {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  ngAfterViewInit(): void {
    if (globalThis.matchMedia?.('(min-width: 1024px)').matches) {
      queueMicrotask(() => this.el.nativeElement.focus({ preventScroll: true }));
    }
  }
}
