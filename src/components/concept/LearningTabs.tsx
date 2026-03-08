import { Circle, CircleDot, CheckCircle2 } from 'lucide-react';

export type TabKey = 'overview' | 'detail' | 'deep';

interface TabDef {
  key: TabKey;
  label: string;
  status: 'idle' | 'active' | 'done';
}

interface Props {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  completedSections: string[];
}

const TABS: { key: TabKey; label: string; sections: string[] }[] = [
  { key: 'overview', label: '概览', sections: ['overview-summary'] },
  { key: 'detail', label: '详情', sections: ['detail-description', 'detail-excerpts'] },
  { key: 'deep', label: '深入', sections: ['deep-chat', 'deep-quiz', 'deep-notes'] },
];

function getStatus(tab: (typeof TABS)[number], completedSections: string[], activeTab: TabKey): TabDef['status'] {
  if (tab.sections.some((s) => completedSections.includes(s))) return 'done';
  if (activeTab === tab.key) return 'active';
  return 'idle';
}

export default function LearningTabs({ activeTab, onTabChange, completedSections }: Props) {
  return (
    <div className="flex items-center gap-1 border-b border-[var(--border)]">
      {TABS.map((tab, i) => {
        const status = getStatus(tab, completedSections, activeTab);
        const isActive = activeTab === tab.key;

        return (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-colors relative ${
              isActive
                ? 'text-[var(--accent)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {/* Step number connector */}
            <span className="text-xs text-[var(--text-muted)] mr-0.5">{i + 1}.</span>

            {/* Status icon */}
            {status === 'done' ? (
              <CheckCircle2 size={14} className="text-green-500" />
            ) : status === 'active' ? (
              <CircleDot size={14} />
            ) : (
              <Circle size={14} />
            )}

            {tab.label}

            {/* Active indicator */}
            {isActive && (
              <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-[var(--accent)] rounded-full" />
            )}
          </button>
        );
      })}
    </div>
  );
}
