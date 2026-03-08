import { create } from 'zustand';

export interface ActionItem {
  text: string;
  done: boolean;
}

interface ConceptProgress {
  level: 'overview' | 'detail' | 'deep';
  completedSections: string[];
  notes: string;
  actions: ActionItem[];
  bookmarked: boolean;
  lastVisitedAt: string;
}

interface LearningState {
  progress: Record<number, ConceptProgress>;
  getProgress: (conceptId: number) => ConceptProgress;
  markSectionComplete: (conceptId: number, section: string) => void;
  setLevel: (conceptId: number, level: ConceptProgress['level']) => void;
  updateNotes: (conceptId: number, notes: string) => void;
  updateActions: (conceptId: number, actions: ActionItem[]) => void;
  toggleBookmark: (conceptId: number) => void;
}

const STORAGE_KEY = 'mindforge-learning-progress';

function loadFromStorage(): Record<number, ConceptProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveToStorage(progress: Record<number, ConceptProgress>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

const defaultProgress: ConceptProgress = {
  level: 'overview',
  completedSections: [],
  notes: '',
  actions: [],
  bookmarked: false,
  lastVisitedAt: '',
};

export const useLearningStore = create<LearningState>((set, get) => ({
  progress: loadFromStorage(),

  getProgress: (conceptId) => {
    return get().progress[conceptId] || { ...defaultProgress };
  },

  markSectionComplete: (conceptId, section) => {
    set((state) => {
      const current = state.progress[conceptId] || { ...defaultProgress };
      if (current.completedSections.includes(section)) return state;
      const updated = {
        ...state.progress,
        [conceptId]: {
          ...current,
          completedSections: [...current.completedSections, section],
          lastVisitedAt: new Date().toISOString(),
        },
      };
      saveToStorage(updated);
      return { progress: updated };
    });
  },

  setLevel: (conceptId, level) => {
    set((state) => {
      const current = state.progress[conceptId] || { ...defaultProgress };
      const updated = {
        ...state.progress,
        [conceptId]: {
          ...current,
          level,
          lastVisitedAt: new Date().toISOString(),
        },
      };
      saveToStorage(updated);
      return { progress: updated };
    });
  },

  updateNotes: (conceptId, notes) => {
    set((state) => {
      const current = state.progress[conceptId] || { ...defaultProgress };
      const updated = {
        ...state.progress,
        [conceptId]: {
          ...current,
          notes,
          lastVisitedAt: new Date().toISOString(),
        },
      };
      saveToStorage(updated);
      return { progress: updated };
    });
  },

  updateActions: (conceptId, actions) => {
    set((state) => {
      const current = state.progress[conceptId] || { ...defaultProgress };
      const updated = {
        ...state.progress,
        [conceptId]: {
          ...current,
          actions,
          lastVisitedAt: new Date().toISOString(),
        },
      };
      saveToStorage(updated);
      return { progress: updated };
    });
  },

  toggleBookmark: (conceptId) => {
    set((state) => {
      const current = state.progress[conceptId] || { ...defaultProgress };
      const updated = {
        ...state.progress,
        [conceptId]: {
          ...current,
          bookmarked: !current.bookmarked,
          lastVisitedAt: new Date().toISOString(),
        },
      };
      saveToStorage(updated);
      return { progress: updated };
    });
  },
}));
