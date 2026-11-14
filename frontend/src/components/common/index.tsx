import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import Plot from 'react-plotly.js';
import { AlertTriangle, Database, Info, Loader2 } from 'lucide-react';

export function ResearchDisclaimer() {
  return (
    <div className='rounded-2xl bg-slate-900/60 border border-slate-800 p-4 text-xs text-slate-400 mt-6 flex items-start gap-3 backdrop-blur-md'>
      <Info size={16} className='text-cyan-400 shrink-0 mt-0.5' />
      <div>
        <strong className='text-slate-200 font-semibold'>Clinical Research Disclaimer:</strong>
        <p className='mt-0.5 text-slate-400 leading-relaxed'>
          NeuroMind AI is an advanced neurological research and decision-support intelligence platform. Not intended as an autonomous medical diagnostic device without licensed physician oversight.
        </p>
      </div>
    </div>
  );
}

export function EmptyState(p: { icon?: any; title: string; desc: string; action?: React.ReactNode }) {
  return (
    <div className='card p-10 text-center bg-slate-900/70 border border-slate-800 rounded-2xl'>
      <div className='w-14 h-14 rounded-2xl bg-slate-800/80 border border-slate-700/60 grid place-items-center mx-auto mb-4 text-cyan-400 shadow-inner'>
        {p.icon || <Database size={24} />}
      </div>
      <h3 className='text-base font-bold text-white'>{p.title}</h3>
      <p className='text-xs text-slate-400 mt-1 max-w-md mx-auto leading-relaxed'>{p.desc}</p>
      {p.action && <div className='mt-6'>{p.action}</div>}
    </div>
  );
}

export function Loading(p: { msg?: string }) {
  return (
    <div className='card p-10 text-center bg-slate-900/70 border border-slate-800 rounded-2xl'>
      <div className='inline-flex items-center justify-center p-3 rounded-full bg-cyan-500/10 text-cyan-400 mb-2'>
        <Loader2 size={26} className='animate-spin' />
      </div>
      <p className='text-xs font-semibold text-slate-300 mt-2'>{p.msg || 'Processing neural telemetry...'}</p>
    </div>
  );
}

export function ErrorBox(p: { msg: string }) {
  return (
    <div className='card p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center gap-2.5 my-3'>
      <AlertTriangle size={16} className='shrink-0 text-rose-400' />
      <span>{p.msg}</span>
    </div>
  );
}

export function MetricCard(p: { label: string; value: any; sub?: string }) {
  return (
    <div className='card p-5 bg-slate-900/80 border border-slate-800 rounded-2xl'>
      <p className='label text-[11px] font-bold text-slate-400 uppercase tracking-wider'>{p.label}</p>
      <p className='mt-1 text-2xl font-extrabold text-white tracking-tight'>{p.value}</p>
      {p.sub && <p className='text-[11px] text-cyan-400 mt-1 font-medium'>{p.sub}</p>}
    </div>
  );
}

var STATUS_MAP: Record<string, string> = {
  MEASURED: 'Measured', COMPUTED: 'Computed', MODEL_OUTPUT: 'Model Output',
  SIMULATION: 'Simulation', AI_GENERATED: 'AI Generated',
  NOT_CONFIGURED: 'Not Configured', NOT_COMPUTED: 'Not Computed', NOT_TRAINED: 'Not Trained',
  REQUIRES_DEPENDENCY: 'Requires Dependency', REQUIRES_INPUT: 'Requires Input',
  NO_DATA: 'No Data', READY: 'Ready', AVAILABLE: 'Available',
  LIMITED: 'Limited', ARCHITECTURE_ONLY: 'Architecture Only',
  QUEUED: 'Queued', RUNNING: 'Running', COMPLETED: 'Completed',
  FAILED: 'Failed', ERROR: 'Error', PARTIAL: 'Partial'
};

var STATUS_CLS: Record<string, string> = {
  MEASURED: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  COMPUTED: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  MODEL_OUTPUT: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
  SIMULATION: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  AI_GENERATED: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
  NOT_CONFIGURED: 'bg-slate-800 text-slate-400 border border-slate-700',
  NOT_COMPUTED: 'bg-slate-800 text-slate-400 border border-slate-700',
  NOT_TRAINED: 'bg-slate-800 text-slate-400 border border-slate-700',
  REQUIRES_DEPENDENCY: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  REQUIRES_INPUT: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  NO_DATA: 'bg-slate-800 text-slate-400 border border-slate-700',
  READY: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  AVAILABLE: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  LIMITED: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  ARCHITECTURE_ONLY: 'bg-slate-800 text-slate-400 border border-slate-700',
  QUEUED: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  RUNNING: 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 animate-pulse',
  COMPLETED: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  FAILED: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
  ERROR: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
  PARTIAL: 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
};

export function StatusBadge(p: { status?: string }) {
  if (!p.status) return null;
  var label = STATUS_MAP[p.status] || p.status;
  var cls = STATUS_CLS[p.status] || 'bg-slate-800 text-slate-400 border border-slate-700';
  return <span className={'text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap ' + cls}>{label}</span>;
}

export function KindBadge(p: { kind?: string }) {
  if (!p || !p.kind) return null;
  return <StatusBadge status={p.kind} />;
}

export function PageHeader(p: { title: string; sub?: string }) {
  return (
    <div className='mb-6'>
      <h1 className='text-2xl font-extrabold text-white tracking-tight'>{p.title}</h1>
      {p.sub && <p className='text-xs text-slate-400 mt-1 leading-relaxed'>{p.sub}</p>}
    </div>
  );
}

// ----------------------------------------------------------------------------
// UNIVERSAL DARK THEME PLOT CARD
// Automatically overrides white backgrounds, axes, legends & fonts for all charts
// ----------------------------------------------------------------------------
export function PlotCard(p: { fig: any; title?: string; kind?: string }) {
  if (!p.fig) return null;

  const rawLayout = p.fig.layout || {};
  const darkLayout = {
    ...rawLayout,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    autosize: true,
    margin: { t: 40, r: 20, b: 40, l: 45, ...(rawLayout.margin || {}) },
    font: {
      color: '#e2e8f0',
      family: 'Plus Jakarta Sans, system-ui, sans-serif',
      size: 11,
      ...(rawLayout.font || {})
    },
    title: rawLayout.title ? {
      text: typeof rawLayout.title === 'string' ? rawLayout.title : rawLayout.title.text,
      font: { color: '#f8fafc', size: 13, weight: 600 }
    } : undefined,
    xaxis: {
      gridcolor: 'rgba(255, 255, 255, 0.06)',
      linecolor: 'rgba(255, 255, 255, 0.15)',
      zerolinecolor: 'rgba(255, 255, 255, 0.1)',
      tickfont: { color: '#94a3b8', size: 10 },
      title: rawLayout.xaxis?.title ? {
        text: typeof rawLayout.xaxis.title === 'string' ? rawLayout.xaxis.title : rawLayout.xaxis.title.text,
        font: { color: '#cbd5e1', size: 11 }
      } : undefined,
      ...(rawLayout.xaxis || {})
    },
    yaxis: {
      gridcolor: 'rgba(255, 255, 255, 0.06)',
      linecolor: 'rgba(255, 255, 255, 0.15)',
      zerolinecolor: 'rgba(255, 255, 255, 0.1)',
      tickfont: { color: '#94a3b8', size: 10 },
      title: rawLayout.yaxis?.title ? {
        text: typeof rawLayout.yaxis.title === 'string' ? rawLayout.yaxis.title : rawLayout.yaxis.title.text,
        font: { color: '#cbd5e1', size: 11 }
      } : undefined,
      ...(rawLayout.yaxis || {})
    },
    legend: {
      font: { color: '#cbd5e1', size: 10 },
      bgcolor: 'rgba(15, 23, 42, 0.7)',
      bordercolor: 'rgba(255, 255, 255, 0.1)',
      borderwidth: 1,
      ...(rawLayout.legend || {})
    }
  };

  return (
    <div className='card p-5 mt-4 bg-slate-900/80 border border-slate-800 rounded-2xl shadow-xl'>
      {p.title && (
        <div className='flex items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-800'>
          <h3 className='text-sm font-bold text-white'>{p.title}</h3>
          {p.kind && <StatusBadge status={p.kind} />}
        </div>
      )}
      <div className='w-full overflow-hidden'>
        <Plot
          data={p.fig.data}
          layout={darkLayout}
          style={{ width: '100%', height: rawLayout.height || 380 }}
          useResizeHandler
          config={{
            responsive: true,
            displayModeBar: false,
            toImageButtonOptions: { format: 'png', filename: 'neuromind_plot' }
          }}
        />
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// DARK STYLED RUN BAR & RECORDING DROPDOWN
// ----------------------------------------------------------------------------
export function RunBar(props: { recId?: number | null; setRecId: (id: number) => void; onRun: () => void; loading?: boolean }) {
  const [recs, setRecs] = useState<any[]>([]);

  useEffect(() => {
    api.get('/api/recordings')
      .then((r) => setRecs(r.data))
      .catch(() => {});
  }, []);

  return (
    <div className='glass-card p-4 mb-5 border border-slate-800 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end'>
      <div className='flex-1'>
        <label className='label text-[11px] font-bold text-slate-300 uppercase tracking-wider block mb-1.5'>
          Select Recording Dataset (EDF / BDF)
        </label>
        <select
          className='w-full bg-slate-900 border border-slate-700 hover:border-cyan-500/50 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-cyan-400 transition cursor-pointer shadow-inner'
          value={props.recId || ''}
          onChange={(e) => props.setRecId(+e.target.value)}
        >
          <option value='' className='bg-slate-900 text-slate-400'>-- Select an EEG/ECG recording --</option>
          {recs.map((r) => (
            <option key={r.id} value={r.id} className='bg-slate-900 text-white'>
              #{r.id} - {r.filename} ({r.modality ? r.modality.toUpperCase() : 'EEG'} | {r.n_channels || 32} ch)
            </option>
          ))}
        </select>
      </div>

      <button
        onClick={props.onRun}
        disabled={!props.recId || props.loading}
        className='btn-primary text-xs py-2.5 px-6 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap h-[42px]'
      >
        {props.loading ? (
          <span className='flex items-center gap-1.5'>
            <Loader2 size={14} className='animate-spin' /> Processing...
          </span>
        ) : (
          'Execute Module'
        )}
      </button>
    </div>
  );
}
