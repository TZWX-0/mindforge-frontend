import { useState } from 'react';
import { ListChecks, Plus, X, Square, CheckSquare } from 'lucide-react';
import { useLearningStore } from '../../stores/learningStore';
import type { ActionItem } from '../../stores/learningStore';

interface Props {
  conceptId: number;
}

export default function ActionChecklist({ conceptId }: Props) {
  const { getProgress, updateActions } = useLearningStore();
  const progress = getProgress(conceptId);

  const [actions, setActions] = useState<ActionItem[]>(progress.actions);
  const [newText, setNewText] = useState('');

  const save = (updated: ActionItem[]) => {
    setActions(updated);
    updateActions(conceptId, updated);
  };

  const addAction = () => {
    const text = newText.trim();
    if (!text) return;
    save([...actions, { text, done: false }]);
    setNewText('');
  };

  const toggleAction = (idx: number) => {
    const updated = actions.map((a, i) => (i === idx ? { ...a, done: !a.done } : a));
    save(updated);
  };

  const removeAction = (idx: number) => {
    save(actions.filter((_, i) => i !== idx));
  };

  const doneCount = actions.filter((a) => a.done).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <ListChecks size={16} className="text-[var(--accent)]" />
        <span className="text-sm font-medium">行动清单</span>
        {actions.length > 0 && (
          <span className="text-xs text-[var(--text-muted)]">
            {doneCount}/{actions.length}
          </span>
        )}
      </div>

      {/* Progress bar */}
      {actions.length > 0 && (
        <div className="h-1.5 rounded-full bg-[var(--bg-tertiary)] overflow-hidden">
          <div
            className="h-full rounded-full bg-green-500 transition-all duration-300"
            style={{ width: `${(doneCount / actions.length) * 100}%` }}
          />
        </div>
      )}

      {/* Items */}
      <div className="space-y-1">
        {actions.map((action, i) => (
          <div
            key={i}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--bg-secondary)] group"
          >
            <button onClick={() => toggleAction(i)} className="shrink-0">
              {action.done ? (
                <CheckSquare size={16} className="text-green-500" />
              ) : (
                <Square size={16} className="text-[var(--text-muted)]" />
              )}
            </button>
            <span
              className={`text-sm flex-1 ${action.done ? 'line-through text-[var(--text-muted)]' : ''}`}
            >
              {action.text}
            </span>
            <button
              onClick={() => removeAction(i)}
              className="shrink-0 opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-red-400 transition-opacity"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Add new */}
      <div className="flex gap-2">
        <input
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addAction()}
          placeholder="添加行动项..."
          className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--accent)] placeholder:text-[var(--text-muted)]"
        />
        <button
          onClick={addAction}
          disabled={!newText.trim()}
          className="px-2 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white"
        >
          <Plus size={16} />
        </button>
      </div>

      {actions.length === 0 && (
        <p className="text-xs text-[var(--text-muted)]">
          将书中的方法论转化为具体行动，从阅读到实践
        </p>
      )}
    </div>
  );
}
