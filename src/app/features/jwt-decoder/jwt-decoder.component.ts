import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { ToastService } from '../../core/services/toast.service';
import { CopyButtonComponent } from '../../shared/components/copy-button/copy-button.component';
import { I18nService } from '../../core/services/i18n.service';
import { encodeBase64Url } from '../../core/utils/base64.utils';
import { decodeJwt, JwtTimeStatus, MAX_JWT_INPUT } from '../../core/utils/jwt.utils';
import { CalloutComponent } from '../../shared/components/callout/callout.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';
import { CodeEditorComponent } from '../../shared/components/code/code-editor.component';
import { CodeViewComponent } from '../../shared/components/code/code-view.component';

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
  imports: [
    ToolHeaderComponent,
    IconComponent,
    CalloutComponent,
    CodeEditorComponent,
    CodeViewComponent,
    CopyButtonComponent,
  ],
  template: `
    <app-tool-header toolId="jwt" />

    <app-callout tone="warning" class="mb-5 block" [heading]="i18n.t('jwt.warningTitle')">{{
      i18n.t('jwt.warning')
    }}</app-callout>

    <div class="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div class="self-start">
        <section class="panel" [attr.data-invalid]="!!errorMessage()">
          <div class="panel-head">
            <label for="jwt-input" class="panel-title">{{ i18n.t('jwt.inputLabel') }}</label>
            <div class="panel-actions">
              <button type="button" class="btn btn-ghost !h-7" (click)="loadExample()">
                <app-icon name="sparkle" [size]="14" />{{ i18n.t('common.example') }}
              </button>
              <button
                type="button"
                class="btn btn-ghost !h-7"
                [disabled]="!input()"
                (click)="clear()"
              >
                <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
              </button>
            </div>
          </div>
          <app-code-editor
            inputId="jwt-input"
            language="jwt"
            minHeight="18rem"
            [wrap]="true"
            [autofocus]="true"
            [maxLength]="max"
            [placeholder]="i18n.t('jwt.placeholder')"
            [value]="input()"
            (valueChange)="input.set($event)"
            (run)="decode()"
            [invalid]="!!errorMessage()"
            [describedBy]="errorMessage() ? 'jwt-error' : null"
          />
          <div
            class="flex items-center justify-between gap-3 border-t border-border bg-surface px-3 py-3"
          >
            <span class="text-xs text-muted">{{
              i18n.t('common.characters', { count: input().length.toLocaleString() })
            }}</span>
            <button type="button" class="btn btn-primary btn-lg" (click)="decode()">
              <app-icon name="key" [size]="14" />{{ i18n.t('jwt.decode') }}
            </button>
          </div>
        </section>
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
            <section class="panel">
              <div class="panel-head">
                <h2 class="panel-title flex items-center gap-2">
                  <span [class]="'jwt-dot jwt-dot-' + section.key" aria-hidden="true"></span>
                  {{ i18n.t('jwt.' + section.key) }}
                </h2>
                <app-copy-button
                  [value]="section.text"
                  [label]="i18n.t('common.copy') + ' ' + i18n.t('jwt.' + section.key)"
                  [what]="i18n.t('jwt.' + section.key)"
                />
              </div>
              <app-code-view
                [code]="section.text"
                [class]="'block jwt-' + section.key"
                maxHeight="20rem"
                [label]="i18n.t('jwt.' + section.key)"
              />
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
              <span class="jwt-dot jwt-dot-signature mr-2" aria-hidden="true"></span
              >{{ i18n.t('jwt.signature') }}
            </h2>
            <code class="code-surface tok-jwt-signature block p-4 break-all">{{
              jwt.signature
            }}</code>
          </section>
        } @else {
          <div class="panel">
            <div class="empty min-h-80">
              <div>
                <span class="empty-icon"><app-icon name="key" [size]="16" /></span>
                <p class="font-medium text-fg">{{ i18n.t('jwt.outputEmpty') }}</p>
                <p class="mt-1 text-xs">{{ i18n.t('common.resultEmptyHint') }}</p>
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class JwtDecoderComponent {
  protected readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);

  protected readonly max = MAX_JWT_INPUT;
  protected readonly input = signal('');
  /** The token that was explicitly decoded (memory only, never stored). */
  private readonly submitted = signal('');
  /** Ticks so the expiration status stays current while the page is open. */
  private readonly now = signal(Math.floor(Date.now() / 1000));

  private readonly result = computed(() =>
    this.submitted().trim() ? decodeJwt(this.submitted(), this.now()) : null,
  );
  protected readonly decoded = computed(() => {
    const r = this.result();
    return r?.ok ? r.value : null;
  });
  private readonly emptyError = signal(false);
  protected readonly errorMessage = computed(() => {
    if (this.emptyError()) return this.i18n.t('jwt.errors.empty');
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

  /** Main action. The toast never contains the token or any claim. */
  protected decode(): void {
    const token = this.input();
    if (!token.trim()) {
      this.submitted.set('');
      this.emptyError.set(true);
      return;
    }
    this.emptyError.set(false);
    this.submitted.set(token);
    const r = this.result();
    if (r?.ok) this.toast.success(this.i18n.t('jwt.decodedToast'));
    else if (r)
      this.toast.error(this.i18n.t('jwt.failedToast'), { description: this.errorMessage() });
  }

  protected loadExample(): void {
    this.input.set(buildExampleToken());
    this.decode();
  }

  protected clear(): void {
    this.input.set('');
    this.submitted.set('');
    this.emptyError.set(false);
  }

  protected formatDate(date: Date): string {
    const locale = this.i18n.language() === 'es' ? 'es-MX' : 'en-US';
    return `${date.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'medium' })} · ${date.toISOString()}`;
  }
}
