import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { ClipboardService } from '../../core/services/clipboard.service';
import { I18nService } from '../../core/services/i18n.service';
import { encodeBase64Url } from '../../core/utils/base64.utils';
import { decodeJwt, JwtTimeStatus, MAX_JWT_INPUT } from '../../core/utils/jwt.utils';
import { CalloutComponent } from '../../shared/components/callout/callout.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';
import { AutofocusDirective } from '../../shared/directives/autofocus.directive';

/** Builds a fictional, unsigned-for-real example token (fake signature). */
function buildExampleToken(): string {
  const now = Math.floor(Date.now() / 1000);
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = encodeBase64Url(
    JSON.stringify({
      sub: 'user_123',
      name: 'Jane Doe',
      email: 'jane.doe@example.com',
      role: 'developer',
      iat: now - 3600,
      nbf: now - 3600,
      exp: now + 3600,
    }),
  );
  return `${header}.${payload}.ZmFrZS1zaWduYXR1cmUtZm9yLWRlbW8tb25seQ`;
}

const STATUS_STYLE: Record<JwtTimeStatus, string> = {
  valid: 'border-success/30 bg-success/5 text-success',
  expired: 'border-danger/30 bg-danger/5 text-danger',
  notYetValid: 'border-warning/30 bg-warning/5 text-warning',
  noExpiry: 'border-border bg-subtle text-muted',
};

@Component({
  selector: 'app-jwt-decoder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToolHeaderComponent, IconComponent, CalloutComponent, AutofocusDirective],
  template: `
    <app-tool-header toolId="jwt" />

    <app-callout tone="warning" class="mb-5 block" [heading]="i18n.t('jwt.warningTitle')">{{
      i18n.t('jwt.warning')
    }}</app-callout>

    <div class="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div>
        <div class="mb-1.5 flex items-center justify-between">
          <label for="jwt-input" class="label !mb-0">{{ i18n.t('jwt.inputLabel') }}</label>
          <div class="flex gap-1">
            <button type="button" class="btn btn-ghost !h-7" (click)="input.set(example())">
              <app-icon name="sparkle" [size]="14" />{{ i18n.t('common.example') }}
            </button>
            <button type="button" class="btn btn-ghost !h-7" (click)="input.set('')">
              <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
            </button>
          </div>
        </div>
        <textarea
          id="jwt-input"
          appAutofocus
          class="code-area min-h-80 break-all"
          spellcheck="false"
          autocomplete="off"
          [attr.maxlength]="max"
          [placeholder]="i18n.t('jwt.placeholder')"
          [value]="input()"
          (input)="input.set($any($event.target).value)"
          [attr.aria-invalid]="!!errorMessage()"
          [attr.aria-describedby]="errorMessage() ? 'jwt-error' : null"
        ></textarea>
        <div class="mt-3" aria-live="polite">
          @if (errorMessage(); as message) {
            <p id="jwt-error" class="error-text" role="alert">
              <app-icon name="alert" class="mt-0.5" />{{ message }}
            </p>
          }
        </div>
      </div>

      <div class="space-y-4">
        @if (decoded(); as jwt) {
          <p
            class="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium"
            [class]="statusStyle()"
            role="status"
          >
            <app-icon name="clock" [size]="13" />{{ i18n.t('jwt.status.' + jwt.status) }}
          </p>

          @for (section of sections(); track section.key) {
            <section class="card overflow-hidden">
              <div
                class="flex items-center justify-between border-b border-border bg-subtle px-4 py-2"
              >
                <h2 class="text-xs font-semibold tracking-wide uppercase">
                  {{ i18n.t('jwt.' + section.key) }}
                </h2>
                <button
                  type="button"
                  class="btn btn-ghost !h-7"
                  (click)="copy(section.text)"
                  [attr.aria-label]="i18n.t('common.copy') + ' ' + i18n.t('jwt.' + section.key)"
                >
                  <app-icon name="copy" [size]="14" />{{ i18n.t('common.copy') }}
                </button>
              </div>
              <pre
                class="max-h-80 overflow-auto p-4 text-[13px] leading-relaxed"
                tabindex="0"
              ><code>{{ section.text }}</code></pre>
            </section>
          }

          @if (jwt.times.length) {
            <section class="card overflow-x-auto">
              <table class="w-full text-left text-sm">
                <caption
                  class="border-b border-border bg-subtle px-4 py-2 text-left text-xs font-semibold tracking-wide uppercase"
                >
                  {{
                    i18n.t('jwt.claims')
                  }}
                </caption>
                <thead class="text-xs text-muted">
                  <tr>
                    <th scope="col" class="px-4 py-2 font-medium">{{ i18n.t('jwt.claim') }}</th>
                    <th scope="col" class="px-4 py-2 font-medium">{{ i18n.t('jwt.value') }}</th>
                    <th scope="col" class="px-4 py-2 font-medium">{{ i18n.t('jwt.date') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-border">
                  @for (t of jwt.times; track t.claim) {
                    <tr>
                      <th scope="row" class="px-4 py-2 font-normal">
                        <code class="font-semibold">{{ t.claim }}</code>
                        <span class="ml-1 text-xs text-muted">{{
                          i18n.t('jwt.claimNames.' + t.claim)
                        }}</span>
                      </th>
                      <td class="px-4 py-2 font-mono text-xs">{{ t.seconds }}</td>
                      <td class="px-4 py-2 text-xs">{{ formatDate(t.date) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </section>
          }

          <section class="card overflow-hidden">
            <h2
              class="border-b border-border bg-subtle px-4 py-2 text-xs font-semibold tracking-wide uppercase"
            >
              {{ i18n.t('jwt.signature') }}
            </h2>
            <code class="block p-4 text-[13px] break-all text-muted">{{ jwt.signature }}</code>
          </section>
        } @else {
          <div
            class="grid min-h-80 place-items-center rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted"
          >
            <div>
              <app-icon name="key" [size]="22" />
              <p class="mt-2">{{ i18n.t('jwt.errors.empty') }}</p>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class JwtDecoderComponent {
  protected readonly i18n = inject(I18nService);
  private readonly clipboard = inject(ClipboardService);

  protected readonly max = MAX_JWT_INPUT;
  protected readonly input = signal('');
  /** Ticks so the expiration status stays current while the page is open. */
  private readonly now = signal(Math.floor(Date.now() / 1000));

  private readonly result = computed(() =>
    this.input().trim() ? decodeJwt(this.input(), this.now()) : null,
  );
  protected readonly decoded = computed(() => {
    const r = this.result();
    return r?.ok ? r.value : null;
  });
  protected readonly errorMessage = computed(() => {
    const r = this.result();
    return r && !r.ok ? this.i18n.t(`jwt.errors.${r.error}`) : '';
  });
  protected readonly statusStyle = computed(
    () => STATUS_STYLE[this.decoded()?.status ?? 'noExpiry'],
  );
  protected readonly sections = computed(() => {
    const jwt = this.decoded();
    if (!jwt) return [];
    return [
      { key: 'header', text: JSON.stringify(jwt.header, null, 2) },
      { key: 'payload', text: JSON.stringify(jwt.payload, null, 2) },
    ];
  });

  constructor() {
    const id = setInterval(() => this.now.set(Math.floor(Date.now() / 1000)), 15_000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }

  protected example(): string {
    return buildExampleToken();
  }

  protected formatDate(date: Date): string {
    const locale = this.i18n.language() === 'es' ? 'es-MX' : 'en-US';
    return `${date.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'medium' })} · ${date.toISOString()}`;
  }

  protected copy(text: string): void {
    void this.clipboard.copy(text);
  }
}
