import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { APP_INFO } from '../../core/models/app-info';
import { findToolByUrl, TOOLS } from '../../core/models/tool.model';
import { I18nService, Language, LANGUAGES } from '../../core/services/i18n.service';
import { RecentToolsService } from '../../core/services/recent-tools.service';
import { ThemePreference, ThemeService } from '../../core/services/theme.service';
import { CommandPaletteComponent } from '../../shared/components/command-palette/command-palette.component';
import { IconComponent, IconName } from '../../shared/components/icon/icon.component';
import { IsotypeComponent } from '../../shared/components/isotype/isotype.component';
import { ToastContainerComponent } from '../../shared/components/toast-container/toast-container.component';

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    IconComponent,
    IsotypeComponent,
    ToastContainerComponent,
    CommandPaletteComponent,
  ],
  host: { '(document:keydown.escape)': 'menuOpen.set(false)' },
  templateUrl: './shell.component.html',
})
export class ShellComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly theme = inject(ThemeService);
  private readonly recent = inject(RecentToolsService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  protected readonly tools = TOOLS;
  protected readonly languages = LANGUAGES;
  protected readonly info = APP_INFO;
  protected readonly year = new Date().getFullYear();
  protected readonly menuOpen = signal(false);
  protected readonly themeOptions: { value: ThemePreference; icon: IconName }[] = [
    { value: 'light', icon: 'sun' },
    { value: 'dark', icon: 'moon' },
    { value: 'system', icon: 'monitor' },
  ];

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly currentTool = computed(() => findToolByUrl(this.url()));
  protected readonly pageTitle = computed(() => {
    const tool = this.currentTool();
    return tool ? this.i18n.t(`tools.${tool.id}.name`) : this.i18n.t('dashboard.title');
  });

  constructor() {
    effect(() => {
      const tool = this.currentTool();
      this.title.setTitle(`${this.pageTitle()} · DevToolkit`);
      if (tool) this.recent.track(tool.id);
    });
    // Close the mobile drawer after navigating.
    effect(() => {
      this.url();
      this.menuOpen.set(false);
    });
  }

  protected setLanguage(lang: Language): void {
    this.i18n.setLanguage(lang);
  }
}
