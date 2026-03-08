import { create } from 'zustand';

export interface GraphSettings {
  // Node
  nodeBaseSize: number;      // min radius
  nodeScale: number;         // importance multiplier
  nodeColor: string;
  nodeBorderWidth: number;
  // Label
  labelSize: number;         // world-space font size
  labelColor: string;
  // Link
  linkMinWidth: number;
  linkMaxWidth: number;
  linkColor: string;
  linkHighlightColor: string;
  linkOpacity: number;
  linkHighlightOpacity: number;
}

interface GraphSettingsState extends GraphSettings {
  update: (partial: Partial<GraphSettings>) => void;
  reset: () => void;
}

const STORAGE_KEY = 'mindforge-graph-settings';

const DEFAULTS: GraphSettings = {
  nodeBaseSize: 3,
  nodeScale: 8,
  nodeColor: '#4a6cf7',
  nodeBorderWidth: 1,
  labelSize: 5.5,
  labelColor: '',          // empty = use theme textPrimary
  linkMinWidth: 0.6,
  linkMaxWidth: 2.5,
  linkColor: '',            // empty = use theme border
  linkHighlightColor: '',   // empty = use nodeColor
  linkOpacity: 0.12,
  linkHighlightOpacity: 0.5,
};

function load(): GraphSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}

function save(s: GraphSettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

export const useGraphSettings = create<GraphSettingsState>((set, get) => ({
  ...load(),

  update: (partial) => {
    set(partial);
    const { update: _, reset: __, ...settings } = get();
    save(settings);
  },

  reset: () => {
    set({ ...DEFAULTS });
    save({ ...DEFAULTS });
  },
}));

export { DEFAULTS as GRAPH_DEFAULTS };
