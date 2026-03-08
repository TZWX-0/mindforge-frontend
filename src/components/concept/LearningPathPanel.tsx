import { Link } from 'react-router-dom';
import { Compass, ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import type { RelatedConcept } from '../../types';
import { useLearningStore } from '../../stores/learningStore';

interface Props {
  relatedConcepts: RelatedConcept[];
}

const PREREQUISITE_RELS = ['prerequisite', 'depends_on', '前置', '依赖'];

export default function LearningPathPanel({ relatedConcepts }: Props) {
  const { progress } = useLearningStore();

  const prerequisites = relatedConcepts.filter((rc) =>
    PREREQUISITE_RELS.some((r) => rc.rel_type.toLowerCase().includes(r)),
  );
  const others = relatedConcepts.filter(
    (rc) => !PREREQUISITE_RELS.some((r) => rc.rel_type.toLowerCase().includes(r)),
  );

  // Recommend unvisited concepts sorted by id (as proxy for order)
  const recommended = others.filter((rc) => !progress[rc.id]);

  return (
    <aside className="w-72 border-l border-[var(--border)] overflow-y-auto bg-[var(--bg-secondary)] flex flex-col">
      <div className="p-3 border-b border-[var(--border)] flex items-center gap-2">
        <Compass size={16} className="text-[var(--accent)]" />
        <span className="text-sm font-semibold">学习路径</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Prerequisites */}
        {prerequisites.length > 0 && (
          <PathSection title="前置知识" concepts={prerequisites} progress={progress} />
        )}

        {/* Recommended Next */}
        {recommended.length > 0 && (
          <section>
            <h4 className="text-xs font-semibold text-[var(--text-secondary)] mb-2 flex items-center gap-1.5">
              <ArrowRight size={12} />
              推荐下一步
            </h4>
            <div className="space-y-1">
              {recommended.map((rc) => (
                <ConceptLink key={rc.id} concept={rc} visited={!!progress[rc.id]} />
              ))}
            </div>
          </section>
        )}

        {/* All Related */}
        {others.length > 0 && (
          <PathSection title="相关概念" concepts={others} progress={progress} />
        )}

        {relatedConcepts.length === 0 && (
          <p className="text-xs text-[var(--text-muted)] py-4 text-center">暂无相关概念</p>
        )}
      </div>
    </aside>
  );
}

function PathSection({
  title,
  concepts,
  progress,
}: {
  title: string;
  concepts: RelatedConcept[];
  progress: Record<number, unknown>;
}) {
  return (
    <section>
      <h4 className="text-xs font-semibold text-[var(--text-secondary)] mb-2">{title}</h4>
      <div className="space-y-1">
        {concepts.map((rc) => (
          <ConceptLink key={rc.id} concept={rc} visited={!!progress[rc.id]} />
        ))}
      </div>
    </section>
  );
}

function ConceptLink({ concept, visited }: { concept: RelatedConcept; visited: boolean }) {
  return (
    <Link
      to={`/concept/${concept.id}`}
      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--bg-tertiary)] transition-colors group"
    >
      {visited ? (
        <CheckCircle2 size={12} className="text-green-500 shrink-0" />
      ) : (
        <Circle size={12} className="text-[var(--text-muted)] shrink-0" />
      )}
      <span className="text-xs truncate flex-1 group-hover:text-[var(--accent)]">
        {concept.name}
      </span>
      <span className="text-[10px] text-[var(--text-muted)] shrink-0">{concept.rel_type}</span>
    </Link>
  );
}
