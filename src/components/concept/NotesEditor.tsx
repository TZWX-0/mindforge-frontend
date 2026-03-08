import { useState, useEffect, useCallback } from 'react';
import { FileEdit, Save } from 'lucide-react';
import { useLearningStore } from '../../stores/learningStore';

interface Props {
  conceptId: number;
}

export default function NotesEditor({ conceptId }: Props) {
  const { getProgress, updateNotes } = useLearningStore();
  const progress = getProgress(conceptId);
  const [text, setText] = useState(progress.notes);
  const [saved, setSaved] = useState(true);

  // Sync when conceptId changes
  useEffect(() => {
    setText(getProgress(conceptId).notes);
    setSaved(true);
  }, [conceptId, getProgress]);

  // Auto-save with debounce
  const save = useCallback(() => {
    updateNotes(conceptId, text);
    setSaved(true);
  }, [conceptId, text, updateNotes]);

  useEffect(() => {
    if (saved) return;
    const timer = setTimeout(save, 1000);
    return () => clearTimeout(timer);
  }, [text, saved, save]);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <FileEdit size={16} className="text-[var(--accent)]" />
        <span className="text-sm font-medium">学习笔记</span>
        <span className="ml-auto text-xs text-[var(--text-muted)] flex items-center gap-1">
          {saved ? (
            <>
              <Save size={10} /> 已保存
            </>
          ) : (
            '编辑中...'
          )}
        </span>
      </div>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        onBlur={save}
        placeholder="在这里记录你的学习心得、关键要点、疑问..."
        className="w-full h-48 p-3 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-sm leading-relaxed resize-y focus:outline-none focus:border-[var(--accent)] placeholder:text-[var(--text-muted)]"
      />
    </div>
  );
}
