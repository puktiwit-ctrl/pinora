import { createSeedState } from '../data/seedData';
import { PinoraWorkspaceState } from '../types/pinora';

const STORAGE_KEY = 'pinora.workspace.v1';

/**
 * Storage repository interface designed so LocalStorage can later be swapped
 * cleanly for a Supabase or Firebase Firestore adapter without rewriting UI code.
 */
export interface PinoraRepository {
  loadWorkspace(): PinoraWorkspaceState;
  saveWorkspace(state: PinoraWorkspaceState): void;
  resetWorkspace(): PinoraWorkspaceState;
  exportWorkspaceJson(state: PinoraWorkspaceState): string;
  importWorkspaceJson(rawJson: string): PinoraWorkspaceState | null;
}

class LocalStoragePinoraRepository implements PinoraRepository {
  loadWorkspace(): PinoraWorkspaceState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedState();
        this.saveWorkspace(seed);
        return seed;
      }
      const parsed = JSON.parse(raw) as PinoraWorkspaceState;
      if (!parsed || !Array.isArray(parsed.boards)) {
        const seed = createSeedState();
        this.saveWorkspace(seed);
        return seed;
      }
      if ((parsed.version ?? 1) < 2) {
        const migrated: PinoraWorkspaceState = {
          version: 2,
          boards: parsed.boards,
          notifications: parsed.notifications || [],
          storageLimitGB: parsed.user?.plan === 'Pro' ? 50 : 1,
          user: parsed.user,
        };
        this.saveWorkspace(migrated);
        return migrated;
      }
      return parsed;
    } catch {
      return createSeedState();
    }
  }

  saveWorkspace(state: PinoraWorkspaceState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Handle localStorage quota gracefully without crashing UI
      console.warn('Pinora storage quota reached; unable to persist latest snapshot.');
    }
  }

  resetWorkspace(): PinoraWorkspaceState {
    const seed = createSeedState();
    this.saveWorkspace(seed);
    return seed;
  }

  exportWorkspaceJson(state: PinoraWorkspaceState): string {
    return JSON.stringify(state, null, 2);
  }

  importWorkspaceJson(rawJson: string): PinoraWorkspaceState | null {
    try {
      const parsed = JSON.parse(rawJson) as PinoraWorkspaceState;
      if (!parsed || !Array.isArray(parsed.boards)) {
        return null;
      }
      this.saveWorkspace(parsed);
      return parsed;
    } catch {
      return null;
    }
  }
}

export const pinoraRepository: PinoraRepository = new LocalStoragePinoraRepository();
