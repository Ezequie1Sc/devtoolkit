import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TOOLS } from '../../../core/models/tool.model';
import { I18nService } from '../../../core/services/i18n.service';

/**
 * Typographic specimens for each tool. All values are real outputs:
 * "Hola" → Base64, a valid UUID v4, SHA-256 of the empty string.
 */
export const SPECIMENS = {
  base64: { from: 'Hola', to: 'SG9sYQ==' },
  uuid: '3f2b8c1e-7d4a-4c9b-a8e2-5b1f6d0c9e47',
  sha256Empty: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
} as const;

@Component({
  selector: 'app-landing-toolkit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './landing-toolkit.component.html',
  styleUrl: './landing-toolkit.component.css',
})
export class LandingToolkitComponent {
  protected readonly i18n = inject(I18nService);
  protected readonly tools = TOOLS;
  protected readonly specimens = SPECIMENS;
  protected readonly hashRows = SPECIMENS.sha256Empty.match(/.{16}/g) ?? [];
}
