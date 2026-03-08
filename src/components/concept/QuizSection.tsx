import { useState, useEffect, useRef } from 'react';
import { HelpCircle, ChevronDown, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { chatStream } from '../../api/client';
import type { LearningMode } from '../../types';

interface QuizItem {
  question: string;
  answer: string;
}

interface Props {
  conceptId: number;
  conceptName: string;
  mode: LearningMode;
  autoGenerate?: boolean;
}

const PROMPTS: Record<LearningMode, (name: string) => string> = {
  technical: (name) =>
    `请为"${name}"这个技术概念生成3道自检问题，侧重于原理理解和实际应用。请严格按照以下JSON格式返回，不要添加任何其他文字：
[{"question": "问题1", "answer": "答案1"}, {"question": "问题2", "answer": "答案2"}, {"question": "问题3", "answer": "答案3"}]`,
  reading: (name) =>
    `请为"${name}"这个概念生成3道反思问题，侧重于个人理解、生活应用和价值观思考。请严格按照以下JSON格式返回，不要添加任何其他文字：
[{"question": "问题1", "answer": "答案1"}, {"question": "问题2", "answer": "答案2"}, {"question": "问题3", "answer": "答案3"}]`,
};

export default function QuizSection({ conceptId, conceptName, mode, autoGenerate }: Props) {
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const autoTriggered = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  // Abort on unmount
  useEffect(() => {
    return () => { abortRef.current?.abort(); };
  }, []);

  // Auto-generate on mount if requested
  useEffect(() => {
    if (autoGenerate && !autoTriggered.current && quizzes.length === 0) {
      autoTriggered.current = true;
      const timer = setTimeout(() => generateQuiz(), 500);
      return () => clearTimeout(timer);
    }
  }, [autoGenerate]);

  const generateQuiz = () => {
    abortRef.current?.abort();
    setLoading(true);
    setQuizzes([]);
    setExpandedIdx(null);

    let buffer = '';

    abortRef.current = chatStream(
      conceptId,
      PROMPTS[mode](conceptName),
      null,
      (token) => {
        buffer += token;
      },
      () => {
        try {
          const match = buffer.match(/\[[\s\S]*\]/);
          if (match) {
            const parsed = JSON.parse(match[0]) as QuizItem[];
            setQuizzes(parsed);
          }
        } catch {
          setQuizzes([{ question: '生成的问题', answer: buffer }]);
        }
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <HelpCircle size={16} className="text-[var(--accent)]" />
        <span className="text-sm font-medium">{mode === 'technical' ? '自检问题' : '反思问题'}</span>
        <button
          onClick={generateQuiz}
          disabled={loading}
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white transition-colors"
        >
          {loading ? (
            <>
              <Loader2 size={12} className="animate-spin" />
              生成中...
            </>
          ) : quizzes.length > 0 ? (
            <>
              <RefreshCw size={12} />
              重新生成
            </>
          ) : (
            '生成问题'
          )}
        </button>
      </div>

      {quizzes.length > 0 && (
        <div className="space-y-2">
          {quizzes.map((q, i) => (
            <div key={i} className="border border-[var(--border)] rounded-lg overflow-hidden">
              <button
                onClick={() => setExpandedIdx(expandedIdx === i ? null : i)}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-[var(--bg-secondary)] transition-colors"
              >
                {expandedIdx === i ? (
                  <ChevronDown size={14} className="text-[var(--text-secondary)] shrink-0" />
                ) : (
                  <ChevronRight size={14} className="text-[var(--text-secondary)] shrink-0" />
                )}
                <span className="text-sm">
                  <span className="text-[var(--accent)] font-medium mr-1.5">Q{i + 1}.</span>
                  {q.question}
                </span>
              </button>
              {expandedIdx === i && (
                <div className="px-3 py-2.5 border-t border-[var(--border)] bg-[var(--bg-secondary)] text-sm text-[var(--text-secondary)] leading-relaxed">
                  <span className="text-green-500 font-medium mr-1.5">A.</span>
                  {q.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!loading && quizzes.length === 0 && (
        <p className="text-xs text-[var(--text-muted)]">
          {mode === 'technical'
            ? '点击「生成问题」来检验你对这个概念的理解'
            : '点击「生成问题」来反思这个概念对你的启发'}
        </p>
      )}
    </div>
  );
}
