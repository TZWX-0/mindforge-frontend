import { RotateCcw } from 'lucide-react';
import { useGraphSettings, GRAPH_DEFAULTS } from '../../stores/graphSettingsStore';
import type { GraphSettings } from '../../stores/graphSettingsStore';

function Slider({
  label,
  value,
  min,
  max,
  step,
  field,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  field: keyof GraphSettings;
}) {
  const update = useGraphSettings((s) => s.update);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--text-secondary)]">{label}</span>
        <span className="text-xs font-mono text-[var(--text-muted)] w-10 text-right">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => update({ [field]: parseFloat(e.target.value) })}
        className="w-full h-1 rounded-full appearance-none bg-[var(--bg-tertiary)] accent-[var(--accent)] cursor-pointer"
      />
    </div>
  );
}

function ColorInput({
  label,
  value,
  placeholder,
  field,
}: {
  label: string;
  value: string;
  placeholder: string;
  field: keyof GraphSettings;
}) {
  const update = useGraphSettings((s) => s.update);
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-[var(--text-secondary)] flex-1">{label}</span>
      <input
        type="color"
        value={value || placeholder}
        onChange={(e) => update({ [field]: e.target.value })}
        className="w-6 h-6 rounded border border-[var(--border)] cursor-pointer bg-transparent p-0"
      />
      {value && (
        <button
          onClick={() => update({ [field]: '' })}
          className="text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          title="恢复默认"
        >
          ×
        </button>
      )}
    </div>
  );
}

export default function GraphSettingsPanel() {
  const s = useGraphSettings();

  return (
    <div className="w-56 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border)] shadow-lg overflow-hidden text-[var(--text-primary)]">
      {/* Header */}
      <div className="px-3 py-2 border-b border-[var(--border)] flex items-center justify-between">
        <span className="text-xs font-semibold">图谱外观</span>
        <button
          onClick={s.reset}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          title="恢复默认"
        >
          <RotateCcw size={12} />
        </button>
      </div>

      <div className="p-3 space-y-4 max-h-[420px] overflow-y-auto">
        {/* Node section */}
        <section className="space-y-2">
          <h4 className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">节点</h4>
          <Slider label="基础大小" value={s.nodeBaseSize} min={1} max={10} step={0.5} field="nodeBaseSize" />
          <Slider label="重要性缩放" value={s.nodeScale} min={0} max={20} step={1} field="nodeScale" />
          <Slider label="描边粗细" value={s.nodeBorderWidth} min={0} max={4} step={0.5} field="nodeBorderWidth" />
          <ColorInput label="节点颜色" value={s.nodeColor} placeholder={GRAPH_DEFAULTS.nodeColor} field="nodeColor" />
        </section>

        {/* Label section */}
        <section className="space-y-2">
          <h4 className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">文字</h4>
          <Slider label="文字大小" value={s.labelSize} min={2} max={12} step={0.5} field="labelSize" />
          <ColorInput label="文字颜色" value={s.labelColor} placeholder="#475569" field="labelColor" />
        </section>

        {/* Link section */}
        <section className="space-y-2">
          <h4 className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">连线</h4>
          <Slider label="最小粗细" value={s.linkMinWidth} min={0.1} max={3} step={0.1} field="linkMinWidth" />
          <Slider label="最大粗细" value={s.linkMaxWidth} min={1} max={6} step={0.5} field="linkMaxWidth" />
          <Slider label="默认透明度" value={s.linkOpacity} min={0.02} max={0.6} step={0.02} field="linkOpacity" />
          <Slider label="高亮透明度" value={s.linkHighlightOpacity} min={0.1} max={1} step={0.05} field="linkHighlightOpacity" />
          <ColorInput label="连线颜色" value={s.linkColor} placeholder="#cbd5e1" field="linkColor" />
          <ColorInput label="高亮颜色" value={s.linkHighlightColor} placeholder={s.nodeColor || GRAPH_DEFAULTS.nodeColor} field="linkHighlightColor" />
        </section>
      </div>
    </div>
  );
}
