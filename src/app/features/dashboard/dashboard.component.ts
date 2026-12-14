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
      <div class="border-b border-border pb-8">
        <span class="badge">
          <span class="size-1.5 rounded-full bg-success" aria-hidden="true"></span>
          v1.0.0 · {{ i18n.t('dashboard.eyebrow') }}
        </span>
        <h1 class="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {{ i18n.t('dashboard.heading') }}
        </h1>
        <p class="mt-3 max-w-2xl text-[15px] text-muted text-pretty">
          {{ i18n.t('dashboard.lead') }}
        </p>
        <p class="mt-5 inline-flex items-center gap-2 text-sm font-medium">
          <app-icon name="shield" />
          {{ i18n.t('app.privacy') }}
        </p>

        <dl
          class="mt-8 grid max-w-xl grid-cols-3 divide-x divide-border rounded-xl border border-border bg-subtle"
        >
          <div class="px-4 py-3">
            <dt class="text-xs text-muted">{{ i18n.t('dashboard.stats.tools') }}</dt>
            <dd class="mt-0.5 font-mono text-xl font-semibold">6</dd>
          </div>
          <div class="px-4 py-3">
            <dt class="text-xs text-muted">{{ i18n.t('dashboard.stats.server') }}</dt>
            <dd class="mt-0.5 font-mono text-xl font-semibold">0</dd>
          </div>
          <div class="px-4 py-3">
            <dt class="text-xs text-muted">{{ i18n.t('dashboard.stats.languages') }}</dt>
            <dd class="mt-0.5 font-mono text-xl font-semibold">EN · ES</dd>
          </div>
        </dl>
      </div>

      <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 class="text-sm font-semibold">{{ i18n.t('dashboard.allTools') }}</h2>
        <div class="relative w-full sm:w-72">
          <label for="tool-search" class="sr-only">{{ i18n.t('dashboard.searchLabel') }}</label>
          <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            <app-icon name="search" [size]="15" />
          </span>
          <input
            id="tool-search"
            type="search"
            class="field pl-9"
            autocomplete="off"
            maxlength="80"
            [placeholder]="i18n.t('dashboard.searchPlaceholder')"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
          />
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
              class="group card flex h-full flex-col p-5 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[0_6px_20px_-12px_rgb(0_0_0/0.25)]"
            >
              <div class="flex items-center justify-between">
                <span
                  class="grid size-9 place-items-center rounded-lg border border-border bg-subtle transition-colors group-hover:bg-fg group-hover:text-inverse"
                >
                  <app-icon [name]="tool.icon" [size]="18" />
                </span>
                <span
                  class="text-muted opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  <app-icon name="arrowRight" />
                </span>
              </div>
              <h3 class="mt-4 text-[15px] font-semibold tracking-tight">
                {{ i18n.t('tools.' + tool.id + '.name') }}
              </h3>
              <p class="mt-1 text-sm text-muted">
                {{ i18n.t('tools.' + tool.id + '.description') }}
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
