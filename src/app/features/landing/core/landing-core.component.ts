import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TOOLS } from '../../../core/models/tool.model';
import { I18nService } from '../../../core/services/i18n.service';
import { HexadStageComponent } from '../hero/hexad-stage.component';

const SHORT: Record<string, string> = {
  json: 'JSON',
  base64: 'Base64',
  uuid: 'UUID',
  hash: 'Hash',
  jwt: 'JWT',
  regex: 'Regex',
};

/**
 * Section 02 — The Developer Core. Hexad (six modules, one per tool) separates as the
 * section crosses the viewport while the six real tools appear around it as links.
 */
@Component({
  selector: 'app-landing-core',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, HexadStageComponent],
  templateUrl: './landing-core.component.html',
  styleUrl: './landing-core.component.css',
})
export class LandingCoreComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly tools = TOOLS.map((t) => ({ ...t, short: SHORT[t.id] ?? t.id }));
}
