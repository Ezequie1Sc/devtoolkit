import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';
import { ToastService } from '../../core/services/toast.service';
import { CopyButtonComponent } from '../../shared/components/copy-button/copy-button.component';
import {
  buildSegments,
  MAX_REGEX_MATCHES,
  MAX_REGEX_PATTERN,
  MAX_REGEX_TEXT,
  RegexResult,
  SUPPORTED_FLAGS,
} from '../../core/utils/regex.utils';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ToolHeaderComponent } from '../../shared/components/tool-header/tool-header.component';
import { tokenizeRegex } from '../../shared/syntax/syntax';
import { AutofocusDirective } from '../../shared/directives/autofocus.directive';
import { REGEX_TIMEOUT_MS, RegexRunner } from './regex-runner';

interface RegexExample {
  key: string;
  pattern: string;
  flags: string;
  text: string;
}

/** Fictional sample data only. */
const EXAMPLES: RegexExample[] = [
  {
    key: 'email',
    pattern: '(?<user>[\\w.+-]+)@(?<domain>[\\w-]+\\.[\\w.]+)',
    flags: 'gi',
    text: 'Contact jane.doe@example.com or support+dev@example.org for access.',
  },
  {
    key: 'date',
    pattern: '(\\d{4})-(\\d{2})-(\\d{2})',
    flags: 'g',
    text: 'Release 2026-12-14, hotfix 2027-01-03, invalid 26-1-1.',
  },
  {
    key: 'hex',
    pattern: '#(?:[0-9a-f]{6}|[0-9a-f]{3})\\b',
    flags: 'gi',
    text: 'Palette: #09090B, #fafafa, #FFF and #12345.',
  },
  {
    key: 'ipv4',
    pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b',
    flags: 'g',
    text: 'Hosts: 192.0.2.10, 198.51.100.7, 256.1.1.1 (invalid).',
  },
];

@Component({
  selector: 'app-regex-tester',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToolHeaderComponent, IconComponent, AutofocusDirective, CopyButtonComponent],
  template: `
    <app-tool-header toolId="regex" />

    <div class="panel p-4">
      <label for="regex-pattern" class="label">{{ i18n.t('regex.pattern') }}</label>
      <div
        class="flex items-center rounded-md border border-border bg-surface font-mono text-sm transition-colors focus-within:border-fg focus-within:ring-2 focus-within:ring-fg/10"
        [class.!border-danger]="isError()"
      >
        <span class="pl-3 text-muted" aria-hidden="true">/</span>
        <input
          id="regex-pattern"
          appAutofocus
          class="min-w-0 flex-1 bg-transparent px-1 py-2 focus:outline-none"
          spellcheck="false"
          autocomplete="off"
          [attr.maxlength]="maxPattern"
          [placeholder]="i18n.t('regex.placeholderPattern')"
          [value]="pattern()"
          (input)="pattern.set($any($event.target).value)"
          [attr.aria-invalid]="isError()"
          [attr.aria-describedby]="isError() ? 'regex-error' : null"
        />
        <span class="pr-3 text-muted" aria-hidden="true">/{{ flags() }}</span>
      </div>
      @if (pattern()) {
        <p
          class="code-surface mt-2 overflow-x-auto rounded-md border border-border px-3 py-1.5 whitespace-pre"
          aria-hidden="true"
        >
          <span class="tok-punct">/</span>
          @for (tok of patternTokens(); track $index) {
            <span [class]="'tok-' + tok.k">{{ tok.t }}</span>
          }
          <span class="tok-punct">/</span><span class="tok-bool">{{ flags() }}</span>
        </p>
      }

      <fieldset class="mt-3">
        <legend class="sr-only">{{ i18n.t('regex.flags') }}</legend>
        <div class="flex flex-wrap gap-1.5">
          @for (flag of supportedFlags; track flag) {
            <button
              type="button"
              class="btn !h-7 !px-2.5 font-mono !text-xs"
              [class.btn-primary]="flags().includes(flag)"
              [attr.aria-pressed]="flags().includes(flag)"
              [attr.data-tip]="i18n.t('regex.flagHints.' + flag)"
              [attr.aria-describedby]="'flag-hint-' + flag"
              (click)="toggleFlag(flag)"
            >
              {{ flag }}
              <span class="font-sans opacity-70">{{ i18n.t('regex.flagNames.' + flag) }}</span>
              <span class="sr-only" [id]="'flag-hint-' + flag">{{
                i18n.t('regex.flagHints.' + flag)
              }}</span>
            </button>
          }
        </div>
      </fieldset>

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <span class="text-xs text-muted">{{ i18n.t('regex.examples') }}:</span>
        @for (ex of examples; track ex.key) {
          <button type="button" class="btn btn-ghost !h-7 !text-xs" (click)="loadExample(ex)">
            {{ i18n.t('regex.exampleNames.' + ex.key) }}
          </button>
        }
        <div class="flex-1"></div>
        <button type="button" class="btn btn-ghost !h-7" (click)="clear()">
          <app-icon name="trash" [size]="14" />{{ i18n.t('common.clear') }}
        </button>
      </div>
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <div>
        <label for="regex-text" class="label">{{ i18n.t('regex.testText') }}</label>
        <textarea
          id="regex-text"
          class="code-area"
          spellcheck="false"
          [attr.maxlength]="maxText"
          [placeholder]="i18n.t('regex.placeholderText')"
          [value]="text()"
          (input)="text.set($any($event.target).value)"
        ></textarea>
        <p class="hint">
          {{ i18n.t('regex.live') }} {{ i18n.t('regex.workerNote', { ms: timeout }) }}
        </p>
      </div>

      <div>
        <div class="mb-1.5 flex items-center justify-between">
          <h2 class="label !mb-0">{{ i18n.t('regex.highlighted') }}</h2>
          <span class="badge !py-0.5 font-mono" role="status" aria-live="polite">
            {{
              running()
                ? i18n.t('regex.running')
                : matchCount()
                  ? i18n.t('regex.matches', { count: matchCount() })
                  : i18n.t('regex.noMatches')
            }}
          </span>
        </div>
        <!-- Safe highlighting: segments are rendered via text interpolation, never innerHTML. -->
        <div
          class="min-h-64 overflow-auto rounded-md border border-border bg-subtle px-3 py-2 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap"
          tabindex="0"
        >
          @for (seg of segments(); track $index) {
            @if (seg.match) {
              <mark class="match px-px">{{ seg.text }}</mark>
            } @else {
              <span>{{ seg.text }}</span>
            }
          }
        </div>
      </div>
    </div>

    <div class="mt-4" aria-live="polite">
      @if (errorMessage(); as message) {
        <div id="regex-error" class="error-text" role="alert">
          <app-icon name="alert" class="mt-0.5" />
          <div>
            <p class="font-medium">{{ message }}</p>
            @if (errorDetail()) {
              <p class="mt-1 font-mono text-xs opacity-80">{{ errorDetail() }}</p>
            }
          </div>
        </div>
      }
      @if (truncated()) {
        <p class="text-xs text-muted">{{ i18n.t('regex.truncated', { max: maxMatches }) }}</p>
      }
    </div>

    @if (matchRows().length) {
      <section class="card mt-4 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <caption
            class="border-b border-border bg-subtle px-4 py-2 text-left text-xs font-semibold tracking-wide uppercase"
          >
            {{
              i18n.t('regex.groups')
            }}
          </caption>
          <thead class="text-xs text-muted">
            <tr>
              <th scope="col" class="px-4 py-2 font-medium">#</th>
              <th scope="col" class="px-4 py-2 font-medium">{{ i18n.t('regex.match') }}</th>
              <th scope="col" class="px-4 py-2 font-medium">{{ i18n.t('regex.index') }}</th>
              <th scope="col" class="px-4 py-2 font-medium">{{ i18n.t('regex.groups') }}</th>
              <th scope="col" class="px-2 py-2">
                <span class="sr-only">{{ i18n.t('common.copy') }}</span>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border font-mono text-xs">
            @for (row of matchRows(); track $index) {
              <tr>
                <td class="px-4 py-2 text-muted">{{ $index + 1 }}</td>
                <td class="max-w-64 truncate px-4 py-2">{{ row.value || '∅' }}</td>
                <td class="px-4 py-2 text-muted">{{ row.index }}–{{ row.end }}</td>
                <td class="px-4 py-2">
                  @for (g of row.groupLabels; track $index) {
                    <span
                      class="mr-1.5 mb-1 inline-block rounded border border-border bg-subtle px-1.5 py-0.5"
                      >{{ g }}</span
                    >
                  } @empty {
                    <span class="text-muted">—</span>
                  }
                </td>
                <td class="px-2 py-1">
                  <app-copy-button
                    [value]="row.value"
                    [iconOnly]="true"
                    [label]="i18n.t('common.copy') + ' ' + ($index + 1)"
                    [what]="i18n.t('regex.match')"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </section>
    }
  `,
})
export class RegexTesterComponent {
  protected readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastService);
  private readonly runner = new RegexRunner();

  protected readonly supportedFlags = SUPPORTED_FLAGS;
  protected readonly examples = EXAMPLES;
  protected readonly maxPattern = MAX_REGEX_PATTERN;
  protected readonly maxText = MAX_REGEX_TEXT;
  protected readonly maxMatches = MAX_REGEX_MATCHES;
  protected readonly timeout = REGEX_TIMEOUT_MS;

  protected readonly pattern = signal(EXAMPLES[0].pattern);
  protected readonly patternTokens = computed(() => tokenizeRegex(this.pattern()));
  protected readonly flags = signal(EXAMPLES[0].flags);
  protected readonly text = signal(EXAMPLES[0].text);
  protected readonly running = signal(false);
  private readonly result = signal<RegexResult>({ ok: true, matches: [], truncated: false });
  /** Text the current result was computed for (keeps segments consistent while typing). */
  private readonly resultText = signal('');

  protected readonly isError = computed(() => !this.result().ok);
  protected readonly errorMessage = computed(() => {
    const r = this.result();
    return r.ok ? '' : this.i18n.t(`regex.errors.${r.error}`);
  });
  protected readonly errorDetail = computed(() => {
    const r = this.result();
    return r.ok ? '' : (r.detail ?? '');
  });
  protected readonly matches = computed(() => {
    const r = this.result();
    return r.ok ? r.matches : [];
  });
  protected readonly truncated = computed(() => {
    const r = this.result();
    return r.ok && r.truncated;
  });
  protected readonly matchCount = computed(() => this.matches().length);
  protected readonly segments = computed(() => buildSegments(this.resultText(), this.matches()));
  protected readonly matchRows = computed(() =>
    this.matches()
      .slice(0, 200)
      .map((m) => ({
        ...m,
        groupLabels: [
          ...m.groups.map((g, i) => `$${i + 1}: ${g ?? 'undefined'}`),
          ...Object.entries(m.named).map(([k, v]) => `${k}: ${v ?? 'undefined'}`),
        ],
      })),
  );

  constructor() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(timer);
      this.runner.dispose();
    });
    effect(() => {
      const pattern = this.pattern();
      const flags = this.flags();
      const text = this.text();
      clearTimeout(timer);
      timer = setTimeout(async () => {
        this.running.set(true);
        const result = await this.runner.run(pattern, flags, text);
        // Only apply if inputs have not changed meanwhile.
        if (pattern === this.pattern() && flags === this.flags() && text === this.text()) {
          // Toast only for a timeout, and only when it starts (never on each keystroke).
          if (!result.ok && result.error === 'timeout' && this.result().ok) {
            this.toast.warning(this.i18n.t('regex.timeoutToast'), {
              description: this.i18n.t('regex.errors.timeout'),
            });
          }
          this.result.set(result);
          this.resultText.set(text);
          this.running.set(false);
        }
      }, 200);
    });
  }

  protected toggleFlag(flag: string): void {
    this.flags.update((f) => {
      const next = f.includes(flag) ? f.replace(flag, '') : f + flag;
      return SUPPORTED_FLAGS.filter((x) => next.includes(x)).join('');
    });
  }

  protected loadExample(ex: RegexExample): void {
    this.pattern.set(ex.pattern);
    this.flags.set(ex.flags);
    this.text.set(ex.text);
  }

  protected clear(): void {
    this.pattern.set('');
    this.text.set('');
  }
}
