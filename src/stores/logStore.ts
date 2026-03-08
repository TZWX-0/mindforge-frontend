import { create } from 'zustand';

export type LogLevel = 'info' | 'success' | 'warn' | 'error';

export interface LogEntry {
  id: number;
  level: LogLevel;
  message: string;
  detail?: string;
  timestamp: Date;
}

interface LogState {
  logs: LogEntry[];
  nextId: number;
  visible: boolean;
  add: (level: LogLevel, message: string, detail?: string) => void;
  clear: () => void;
  setVisible: (v: boolean) => void;
  toggle: () => void;
}

const MAX_LOGS = 200;

export const useLogStore = create<LogState>((set) => ({
  logs: [],
  nextId: 1,
  visible: false,

  add: (level, message, detail) =>
    set((s) => {
      const entry: LogEntry = { id: s.nextId, level, message, detail, timestamp: new Date() };
      const logs = [...s.logs, entry].slice(-MAX_LOGS);
      return { logs, nextId: s.nextId + 1 };
    }),

  clear: () => set({ logs: [] }),
  setVisible: (v) => set({ visible: v }),
  toggle: () => set((s) => ({ visible: !s.visible })),
}));

/** Convenience helpers */
export const log = {
  info: (msg: string, detail?: string) => useLogStore.getState().add('info', msg, detail),
  success: (msg: string, detail?: string) => useLogStore.getState().add('success', msg, detail),
  warn: (msg: string, detail?: string) => useLogStore.getState().add('warn', msg, detail),
  error: (msg: string, detail?: string) => useLogStore.getState().add('error', msg, detail),
};
