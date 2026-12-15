import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { TOOLS } from '../../../core/models/tool.model';
import { I18nService } from '../../../core/services/i18n.service';
import { ThemeService } from '../../../core/services/theme.service';
import { IconComponent, IconName } from '../icon/icon.component';

interface Command {
  id: string;
  group: 'tools' | 'actions';
  label: string;
  hint: string;
  icon: IconName;
  run: () => void;
}

/**
 * Command palette (Ctrl/⌘ + K). An accessible combobox over a listbox: arrows move,
 * Enter runs, Escape closes and focus returns to where it was.
 */
@Component({
  selector: 'app-command-palette',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  host: { '(document:keydown)': 'onGlobalKey($event)' },
  template: `
    @if (open()) {
      <div
        class="fade-in fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px]"
        (click)="close()"
        aria-hidden="true"
      ></div>
      <div
        class="palette toast-enter"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="i18n.t('palette.title')"
        (keydown)="onKey($event)"
      >
        <div class="flex items-center gap-2.5 border-b border-border px-4">
          <app-icon name="search" class="text-muted" />
          <input
            #search
            class="h-12 min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-muted focus:outline-none focus-visible:shadow-none"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-autocomplete="list"
            [attr.aria-activedescendant]="
              results().length ? 'cmd-' + results()[active()]?.id : null
            "
            [placeholder]="i18n.t('palette.placeholder')"
            [value]="query()"
            (input)="setQuery($any($event.target).value)"
          />
          <kbd class="kbd">Esc</kbd>
        </div>
        <ul
          id="palette-list"
          role="listbox"
          class="max-h-[min(420px,60vh)] overflow-y-auto p-2"
          [attr.aria-label]="i18n.t('palette.title')"
        >
          @for (cmd of results(); track cmd.id; let i = $index) {
            @if (i === 0 || results()[i - 1].group !== cmd.group) {
              <li
                role="presentation"
                class="px-2 pt-2 pb-1 text-[11px] font-medium tracking-wide text-muted uppercase"
              >
                {{ i18n.t('palette.' + cmd.group) }}
              </li>
            }
            <li
              role="option"
              [id]="'cmd-' + cmd.id"
              [attr.aria-selected]="i === active()"
              class="flex h-10 cursor-pointer items-center gap-3 rounded-md px-2.5 text-sm"
              [class.bg-hover]="i === active()"
              (mousemove)="active.set(i)"
              tabindex="-1"
              (click)="execute(cmd)"
              (keydown.enter)="execute(cmd)"
            >
              <span
                class="grid size-6 place-items-center rounded border border-border bg-surface text-secondary"
              >
                <app-icon [name]="cmd.icon" [size]="14" />
              </span>
              <span class="flex-1 truncate">{{ cmd.label }}</span>
              <span class="truncate text-xs text-muted">{{ cmd.hint }}</span>
            </li>
          } @empty {
            <li class="px-3 py-8 text-center text-sm text-muted">
              {{ i18n.t('palette.empty', { query: query() }) }}
            </li>
          }
        </ul>
        <div
          class="flex items-center gap-4 border-t border-border bg-surface px-4 py-2 text-xs text-muted"
        >
          <span
            ><kbd class="kbd">↑</kbd> <kbd class="kbd">↓</kbd> {{ i18n.t('palette.hint') }}</span
          >
          <span><kbd class="kbd">↵</kbd> {{ i18n.t('palette.select') }}</span>
        </div>
      </div>
    }
  `,
  styles: `
    .palette {
      position: fixed;
      top: min(14vh, 120px);
      left: 50%;
      z-index: 61;
      width: min(620px, calc(100vw - 24px));
      transform: translateX(-50%);
      overflow: hidden;
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      background: var(--elevated);
      box-shadow: var(--shadow-lg);
    }
  `,
})
export class CommandPaletteComponent {
  protected readonly i18n = inject(I18nService);
  private readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  readonly open = model(false);
  protected readonly query = signal('');
  protected readonly active = signal(0);
  private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
  private returnFocus: HTMLElement | null = null;

  private readonly commands = computed<Command[]>(() => {
    const t = (k: string) => this.i18n.t(k);
    const tools: Command[] = TOOLS.map((tool) => ({
      id: tool.id,
      group: 'tools',
      label: t(`tools.${tool.id}.name`),
      hint: t(`dashboard.actions.${tool.id}`),
      icon: tool.icon as IconName,
      run: () => void this.router.navigateByUrl(tool.route),
    }));
    const actions: Command[] = [
      {
        id: 'dashboard',
        group: 'actions',
        label: t('palette.dashboard'),
        hint: '/tools',
        icon: 'dashboard',
        run: () => void this.router.navigateByUrl('/tools'),
      },
      {
        id: 'theme',
        group: 'actions',
        label: t('palette.theme'),
        hint: t('nav.' + this.theme.preference()),
        icon: 'sun',
        run: () => this.theme.cycle(),
      },
      {
        id: 'language',
        group: 'actions',
        label: t('palette.language'),
        hint: this.i18n.language() === 'es' ? 'EN' : 'ES',
        icon: 'globe',
        run: () => this.i18n.setLanguage(this.i18n.language() === 'es' ? 'en' : 'es'),
      },
      {
        id: 'landing',
        group: 'actions',
        label: t('palette.landing'),
        hint: '/',
        icon: 'arrow-left',
        run: () => void this.router.navigateByUrl('/'),
      },
    ];
    return [...tools, ...actions];
  });

  protected readonly results = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.commands();
    return this.commands().filter((c) => `${c.label} ${c.hint}`.toLowerCase().includes(q));
  });

  constructor() {
    afterRenderEffect(() => {
      if (this.open()) this.search()?.nativeElement.focus();
    });
  }

  /** Only Ctrl/⌘ + K is intercepted; every other browser shortcut is left alone. */
  protected onGlobalKey(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.open()) this.close();
      else this.show();
    }
  }

  show(): void {
    this.returnFocus = document.activeElement as HTMLElement | null;
    this.query.set('');
    this.active.set(0);
    this.open.set(true);
  }

  protected close(): void {
    this.open.set(false);
    this.returnFocus?.focus?.();
  }

  protected setQuery(value: string): void {
    this.query.set(value);
    this.active.set(0);
  }

  protected onKey(event: KeyboardEvent): void {
    const count = this.results().length;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    } else if (event.key === 'ArrowDown' && count) {
      event.preventDefault();
      this.active.update((i) => (i + 1) % count);
    } else if (event.key === 'ArrowUp' && count) {
      event.preventDefault();
      this.active.update((i) => (i - 1 + count) % count);
    } else if (event.key === 'Enter') {
      const cmd = this.results()[this.active()];
      if (cmd) {
        event.preventDefault();
        this.execute(cmd);
      }
    } else if (event.key === 'Tab') {
      event.preventDefault(); // keep focus inside the dialog
    }
  }

  protected execute(cmd: Command): void {
    this.open.set(false);
    cmd.run();
  }
}
