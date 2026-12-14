import { inject, Injectable, signal } from '@angular/core';
import { TOOL_IDS, ToolId } from '../models/tool.model';
import { StorageService } from './storage.service';

const MAX_RECENT = 4;

/** Stores only tool identifiers (non-sensitive metadata). */
@Injectable({ providedIn: 'root' })
export class RecentToolsService {
  private readonly storage = inject(StorageService);
  readonly recent = signal<ToolId[]>(this.read());

  track(id: ToolId): void {
    this.recent.update((list) => [id, ...list.filter((x) => x !== id)].slice(0, MAX_RECENT));
    this.storage.set('recent', this.recent());
  }

  private read(): ToolId[] {
    const value = this.storage.get<unknown>('recent', []);
    if (!Array.isArray(value)) return [];
    return value
      .filter((x): x is ToolId => (TOOL_IDS as readonly unknown[]).includes(x))
      .slice(0, MAX_RECENT);
  }
}
