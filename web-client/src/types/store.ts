import { Word, WordList } from './models';

// Individual slice states
export interface ListStats {
  due: number;
  total: number;
  /**
   * The questions of the Everything session, on the `__all__` entry only. It is
   * smaller than `due` when the plan leaves due words out.
   */
  questions?: number;
}

export interface AddWordsState {
  lists: WordList[];
  activeListId: string;
  words: Word[];
  listStats: Record<string, ListStats>;
  error: boolean;
  loading: boolean;
}

export interface AuthState {
  userId: string | null;
  loading: boolean;
  error: string | null;
  newSignUp: boolean;
  initialized: boolean;
  modalOpen: boolean;
  modalMode: 'login' | 'register' | 'forgot-password';
  resetEmailSent: boolean;
}

export interface SettingsState {
  speechAvailable: boolean;
  synthAvailable: boolean;
  voice?: SpeechSynthesisVoice;
  lang?: string;
}

export interface Notification {
  id: string;
  message: string;
  severity: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
}

export interface NotificationsState {
  queue: Notification[];
}

// Root state combining all slices
export interface RootState {
  addWords: AddWordsState;
  auth: AuthState;
  settings: SettingsState;
  notifications: NotificationsState;
}
