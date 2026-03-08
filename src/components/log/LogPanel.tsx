import { useEffect, useRef } from 'react';
import { Terminal, X, Trash2, ChevronUp } from 'lucide-react';
import { useLogStore, type LogLevel } from '../../stores/logStore';

const LEVEL_STYLE: Record<LogLevel, { color: string; bg: string; label: string }> = {
  info:    { color: '#60a5fa', bg: 'rgba(96,165,250,0.1)',  label: 'INFO' },
  success: { color: '#4ade80', bg: 'rgba(74,222,128,0.1)',  label: ' OK ' },
  warn:    { color: '#facc15', bg: 'rgba(250,204,21,0.1)',  label: 'WARN' },
  error:   { color: '#f87171', bg: 'rgba(248,113,113,0.15)', label: 'ERR ' },
};

function formatTime(d: Date) {
  return d.toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function LogPanel() {
  const { logs, visible, toggle, clear } = useLogStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const errorCount = logs.filter((l) => l.level === 'error').length;

  useEffect(() => {
    if (visible && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, visible]);

  return (
    <>
      {/* Toggle button - bottom left */}
      <button
        onClick={toggle}
        className="fixed bottom-4 left-4 z-50 flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e1e2e] text-white/80 hover:text-white text-xs font-mono shadow-lg border border-white/10 transition-colors"
      >
        <Terminal size={14} />
        <span>日志</span>
        {errorCount > 0 && (
          <span className="ml-1 px-1.5 py-0.5 rounded-full bg-red-500/90 text-white text-[10px] leading-none font-bold">
            {errorCount}
          </span>
        )}
        {!visible && logs.length > 0 && (
          <ChevronUp size={12} className="ml-0.5 opacity-50" />
        )}
      </button>

      {/* Log panel */}
      {visible && (
        <div className="fixed bottom-14 left-4 z-50 w-[560px] max-h-[360px] rounded-xl bg-[#1e1e2e] border border-white/10 shadow-2xl flex flex-col font-mono text-xs overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
            <span className="text-white/60 text-[11px]">
              运行日志 · {logs.length} 条
              {errorCount > 0 && (
                <span className="text-red-400 ml-2">{errorCount} 个错误</span>
              )}
            </span>
            <div className="flex items-center gap-2">
              <button onClick={clear} className="text-white/40 hover:text-white/80" title="清空日志">
                <Trash2 size={13} />
              </button>
              <button onClick={toggle} className="text-white/40 hover:text-white/80" title="关闭">
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Log entries */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-1 py-1">
            {logs.length === 0 && (
              <p className="text-white/30 text-center py-6">暂无日志</p>
            )}
            {logs.map((entry) => {
              const style = LEVEL_STYLE[entry.level];
              return (
                <div
                  key={entry.id}
                  className="flex items-start gap-2 px-2 py-1 rounded hover:bg-white/5 group"
                >
                  <span className="text-white/25 shrink-0 pt-px">{formatTime(entry.timestamp)}</span>
                  <span
                    className="shrink-0 px-1 rounded text-[10px] font-bold leading-[18px]"
                    style={{ color: style.color, backgroundColor: style.bg }}
                  >
                    {style.label}
                  </span>
                  <span className="text-white/80 break-all">
                    {entry.message}
                    {entry.detail && (
                      <span className="text-white/40 ml-1.5">{entry.detail}</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
