import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ToolDefinition, TOOLS } from '../../core/models/tool.model';
import { I18nService } from '../../core/services/i18n.service';
import { RecentToolsService } from '../../core/services/recent-tools.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

/** Pure filter used by the dashboard search (exported for tests). */
export function filterTools(
  tools: readonly ToolDefinition[],
  query: string,
  label: (tool: ToolDefinition) => string,
): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...tools];
  return tools.filter((t) => `${label(t)} ${t.keywords}`.toLowerCase().includes(q));
}

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    <section class="fade-in">
      <div
        class="flex flex-col gap-5 border-b border-border pb-6 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <h1 class="text-[28px] leading-tight font-semibold tracking-[-0.03em] sm:text-[32px]">
            {{ i18n.t('dashboard.heading') }}
          </h1>
          <p class="mt-1.5 text-[15px] text-secondary">{{ i18n.t('dashboard.lead') }}</p>
          <p class="mt-3 inline-flex items-center gap-1.5 text-[13px] text-muted">
            <app-icon name="shield" [size]="14" />{{ i18n.t('dashboard.leadDetail') }}
          </p>
        </div>
        <div class="relative w-full md:w-80">
          <label for="tool-search" class="sr-only">{{ i18n.t('dashboard.searchLabel') }}</label>
          <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            <app-icon name="search" [size]="15" />
          </span>
          <input
            id="tool-search"
            type="search"
            class="field !h-9 pr-16 pl-9"
            autocomplete="off"
            maxlength="80"
            [placeholder]="i18n.t('dashboard.searchPlaceholder')"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
          />
          <kbd class="kbd pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2"
            >Ctrl K</kbd
          >
        </div>
      </div>

      @if (recentTools().length && !query()) {
        <div class="mt-6">
          <h3
            class="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted uppercase"
          >
            <app-icon name="clock" [size]="13" />
            {{ i18n.t('dashboard.recent') }}
          </h3>
          <ul class="flex flex-wrap gap-2">
            @for (tool of recentTools(); track tool.id) {
              <li>
                <a [routerLink]="tool.route" class="btn">
                  <app-icon [name]="tool.icon" [size]="14" />
                  {{ i18n.t('tools.' + tool.id + '.name') }}
                </a>
              </li>
            }
          </ul>
        </div>
      }

      <ul class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        @for (tool of filtered(); track tool.id) {
          <li>
            <a
              [routerLink]="tool.route"
              class="group card flex h-full flex-col p-5 transition-[border-color,background-color] duration-150 hover:border-border-strong hover:bg-surface"
            >
              <div class="flex items-center justify-between">
                <span
                  class="grid size-9 place-items-center rounded-lg border border-border bg-surface transition-colors duration-150 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-fg"
                >
                  <app-icon [name]="tool.icon" [size]="18" />
                </span>
                <span
                  class="text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-fg"
                  aria-hidden="true"
                >
                  <app-icon name="arrowRight" />
                </span>
              </div>
              <h3 class="mt-4 text-[15px] font-semibold tracking-tight">
                {{ i18n.t('tools.' + tool.id + '.name') }}
              </h3>
              <p class="mt-1 flex-1 text-sm text-secondary">
                {{ i18n.t('tools.' + tool.id + '.description') }}
              </p>
              <p class="mt-4 border-t border-border pt-3 font-mono text-xs text-muted">
                {{ i18n.t('dashboard.actions.' + tool.id) }}
              </p>
              <span class="sr-only">{{ i18n.t('dashboard.open') }}</span>
            </a>
          </li>
        } @empty {
          <li
            class="col-span-full rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted"
          >
            {{ i18n.t('dashboard.noResults', { query: query() }) }}
          </li>
        }
      </ul>
    </section>
  `,
})
export class DashboardComponent {
  protected readonly i18n = inject(I18nService);
  private readonly recent = inject(RecentToolsService);

  protected readonly query = signal('');
  protected readonly filtered = computed(() =>
    filterTools(TOOLS, this.query(), (t) => this.i18n.t(`tools.${t.id}.name`)),
  );
  protected readonly recentTools = computed(() =>
    this.recent
      .recent()
      .map((id) => TOOLS.find((t) => t.id === id))
      .filter((t): t is ToolDefinition => !!t),
  );
}
