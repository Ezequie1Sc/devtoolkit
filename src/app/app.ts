import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ThemeService } from './core/services/theme.service';
import { ShellComponent } from './layouts/shell/shell.component';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ShellComponent],
  template: '<app-shell />',
})
export class App {
  // Instantiated eagerly so the persisted theme is applied on startup.
  protected readonly theme = inject(ThemeService);
}
