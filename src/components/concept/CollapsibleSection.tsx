import { useState } from 'react';
import { ChevronDown, ChevronRight, CheckCircle2 } from 'lucide-react';

interface Props {
  title: string;
  preview?: string;
  completed?: boolean;
  defaultOpen?: boolean;
  onToggleComplete?: () => void;
  children: React.ReactNode;
}

export default function CollapsibleSection({
  title,
  preview,
  completed,
  defaultOpen = false,
  onToggleComplete,
  children,
}: Props) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-[var(--border)] rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-3 bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] transition-colors text-left"
      >
        {open ? (
          <ChevronDown size={16} className="text-[var(--text-secondary)] shrink-0" />
        ) : (
          <ChevronRight size={16} className="text-[var(--text-secondary)] shrink-0" />
        )}
        <span className="text-sm font-medium flex-1">{title}</span>
        {completed !== undefined && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleComplete?.();
            }}
            className={`shrink-0 ${completed ? 'text-green-500' : 'text-[var(--text-muted)]'}`}
            title={completed ? '已完成' : '标记完成'}
          >
            <CheckCircle2 size={16} />
          </button>
        )}
      </button>

      {!open && preview && (
        <div className="px-4 py-2 text-xs text-[var(--text-muted)] border-t border-[var(--border)] bg-[var(--bg-primary)]">
          {preview}
        </div>
      )}

      {open && (
        <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--bg-primary)]">
          {children}
        </div>
      )}
    </div>
  );
}
