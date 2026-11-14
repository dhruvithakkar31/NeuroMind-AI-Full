import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { PageHeader, EmptyState, Loading, ErrorBox, MetricCard, StatusBadge, RunBar, PlotCard, ResearchDisclaimer } from '../../components/common';
import Plot from 'react-plotly.js';

function SmartCard(d) {
  var data = d.data;
  if (!data) return null;
  if (data.error) return <div className='card p-6 mt-4 text-center'><p className='text-sm text-rose-600'>{data.error}</p></div>;
  
  // AutoML: bar chart + confusion matrix + table
  if (data.results) return <div className='mt-4'>{data.fig && <PlotCard fig={data.fig} title='Model Comparison' kind={data.kind} />}{data.cm_fig && <PlotCard fig={data.cm_fig} title='Confusion Matrices' kind={data.kind} />}<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Detailed Results ({data.n_samples} samples)</h3><table className='w-full text-xs'><thead><tr className='border-b border-slate-800'><th className='text-left py-2'>Model</th><th className='text-right'>Accuracy</th><th className='text-right'>Precision</th><th className='text-right'>Recall</th><th className='text-right'>F1</th><th className='text-right'>Time(s)</th></tr></thead><tbody>{data.results.map(function(r,i){return <tr key={i} className='border-b border-slate-800'><td className='py-2 font-semibold text-violet-700'>{r.model}</td><td className='text-right font-mono text-green-600'>{(r.accuracy*100).toFixed(1)}%</td><td className='text-right font-mono'>{(r.precision*100).toFixed(1)}%</td><td className='text-right font-mono'>{(r.recall*100).toFixed(1)}%</td><td className='text-right font-mono'>{(r.f1*100).toFixed(1)}%</td><td className='text-right font-mono text-slate-500'>{r.train_time}s</td></tr>;})}</tbody></table></div></div>;
  
  var els = [];
  
  // Chart
  if (data.fig) els.push(<PlotCard fig={data.fig} title="Chart" kind={data.kind} />);
  
  // Sleep stages
  if (data.stages) els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Sleep Stages</h3>{data.stages.map(function(s,i){return <div key={i} className='flex justify-between py-2 px-3 rounded bg-slate-900/80 mb-1'><span className='text-sm'>Epoch {s.epoch}</span><span className='px-2 py-0.5 rounded-full bg-blue-500 text-white text-[10px]'>{s.stage}</span></div>;})}</div>);
  
  // Frequency bands
  if (data.bands) els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Band Power</h3><table className='w-full text-xs'><tbody>{data.bands.map(function(b,i){return <tr key={i} className='border-b border-slate-800'><td className='py-2 font-semibold text-violet-700 capitalize'>{b.band}</td><td className='text-right font-mono'>{b.abs_db?b.abs_db.toFixed(2):'-'}</td></tr>;})}</tbody></table></div>);
  
  // Anomaly metrics
  if (data.n_windows!==undefined) els.push(<div className='grid grid-cols-3 gap-4 mt-4'><MetricCard label='Windows' value={data.n_windows}/><MetricCard label='Anomalies' value={data.n_anomalies}/><MetricCard label='Method' value={data.method}/></div>);
  
  // XAI channels
  if (data.channels) els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Channel Importance</h3><div className='space-y-2'>{data.channels.map(function(c,i){return <div key={i} className='flex items-center gap-3'><span className='text-xs w-16 text-slate-300'>{c.channel}</span><div className='flex-1 h-5 rounded-full bg-slate-800 overflow-hidden'><div className='h-full rounded-full' style={{width:Math.abs(c.importance)+'%',background:'linear-gradient(90deg,#6D28FF,#00D4FF)'}}></div></div><span className='text-xs font-mono w-10 text-right'>{c.importance}</span></div>;})}</div></div>);
  
  // Neurofeedback value
  if (data.value_db!==undefined && !data.fig) els.push(<div className='card p-8 mt-4 text-center'><p className='text-4xl font-bold gradient-text'>{data.value_db.toFixed(2)} dB</p></div>);
  
  // Report
  if (data.pdf_path) els.push(<div className='card p-6 mt-4 text-center'><p className='text-sm text-slate-300'>PDF Generated: {data.size_kb} KB</p></div>);
  
  // Command center stats
  if (data.stats) els.push(<div className='grid grid-cols-3 gap-4 mt-4'><MetricCard label='Recordings' value={data.stats.recordings}/><MetricCard label='Experiments' value={data.stats.experiments}/><MetricCard label='Jobs' value={data.stats.running_jobs}/></div>);
  
  // Source localization dependencies
  if (data.dependencies) els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Dependency Checker</h3><div className='space-y-2'>{Object.keys(data.dependencies).map(function(k,i){return <div key={i} className='flex justify-between text-sm py-2 border-b border-slate-800'><span className='capitalize text-slate-300'>{k}</span><span className={data.dependencies[k]?'text-green-600 font-medium':'text-rose-500 font-medium'}>{data.dependencies[k]?'✓ Available':'✗ Required'}</span></div>;})}</div></div>);
  
  // Robot controls
  if (data.controls && data.direction) els.push(<div className='mt-4'><div className='grid grid-cols-2 gap-4'><MetricCard label='Mode' value={data.mode||'N/A'}/><MetricCard label='Alpha' value={data.alpha_db!==undefined?data.alpha_db+' dB':'N/A'}/></div><div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Robot Controls</h3><div className='flex gap-2 mb-3'>{data.controls.map(function(c,i){return <span key={i} className={'px-4 py-2 rounded-lg text-xs font-medium '+(c===data.direction?'bg-violet-600 text-white shadow-lg':'bg-slate-800 text-slate-300')}>{c}</span>;})}</div><p className='text-sm text-slate-500'>Suggested Direction: <b className='text-violet-700 text-lg'>{data.direction}</b></p></div><div className='card p-3 mt-2 text-xs text-amber-700 bg-amber-50 border-amber-200'>Virtual research visualization only. No physical or medical device control.</div></div>);  

  // Privacy/Security controls
  if (data.controls && !data.direction && data.controls.length > 0 && data.controls[0] && data.controls[0].name) {
  els.push(<div className='grid grid-cols-1 md:grid-cols-2 gap-3 mt-4'>{data.controls.map(function(c,i){var enabled=c.status==='Enabled'||c.status==='Available';return <div key={i} className='card p-4'><div className='flex items-start justify-between mb-2'><div><h4 className='text-sm font-semibold text-white'>{c.name}</h4>{c.description&&<p className='text-xs text-slate-500 mt-1'>{c.description}</p>}</div><span className={'text-[10px] font-bold px-2 py-0.5 rounded-full '+(enabled?'bg-green-100 text-green-700':'bg-slate-800 text-slate-400')}>{c.status}</span></div></div>;})}</div>);
  if (data.user_role) els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Your Role & Permissions</h3><div className='flex items-center gap-2 mb-4'><span className='px-3 py-1 rounded-full bg-violet-100 text-violet-700 text-xs font-semibold capitalize'>{data.user_role}</span></div>{data.permissions&&<div className='space-y-2'>{data.permissions.map(function(p,i){return <div key={i} className='flex items-center justify-between text-sm py-2 border-b border-slate-800'><span className='text-slate-300'>{p.name}</span><span className={p.granted?'text-green-600':'text-slate-300'}>{p.granted?'✓ Granted':'✕ Not granted'}</span></div>;})}</div>}</div>);
}
  // Multimodal
  if (data.modalities) els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Available Modalities</h3><div className='space-y-2'>{['eeg','ecg','emg','eog'].map(function(m,i){var has=data.modalities.includes(m);return <div key={i} className='flex items-center justify-between py-2 border-b border-slate-800'><span className='text-sm text-white capitalize'>{m.toUpperCase()}</span><span className={has?'text-green-600 text-xs font-medium':'text-slate-400 text-xs'}>{has?'✓ Available':'○ Not available'}</span></div>;})}</div></div>);
  
  // Events with distribution chart
  if (data.events!==undefined && data.n_events!==undefined) {
    var counts = data.counts || {};
    if (Object.keys(counts).length > 0) {
      els.push(<PlotCard fig={{data:[{type:'bar',x:Object.keys(counts),y:Object.values(counts),marker:{color:'#6D28FF'}}],layout:{title:'Event Distribution',height:300,plot_bgcolor:'transparent',paper_bgcolor:'transparent'}}} title='Event Distribution' kind={data.kind} />);
    }
    els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Events ({data.n_events})</h3>{data.events.length===0?<p className='text-sm text-slate-500'>No events detected.</p>:<div className='max-h-60 overflow-auto'>{data.events.map(function(e,i){return <div key={i} className='flex justify-between text-xs py-1.5 px-2 border-b border-slate-800'><span>{e.description}</span><span className='text-slate-500'>t={e.onset_sec?e.onset_sec.toFixed(1):'?'}s</span></div>;})}</div>}</div>);
  }
  
  // 4D Timeline
  if (data.frames) els.push(<div className='card p-5 mt-4'><div className='grid grid-cols-6 gap-2'>{data.frames.map(function(f,i){return <div key={i} className='rounded bg-slate-900/80 p-2 text-center'><p className='text-[10px]'>t={f.t.toFixed(1)}s</p></div>;})}</div></div>);
  
  // Model hub
  if (data.models!==undefined) els.push(<div className='card p-5 mt-4'>{data.models.length===0?<p className='text-sm text-slate-500'>No trained models registered.</p>:data.models.map(function(m,i){return <div key={i} className='text-sm py-1'>{m.name} ({m.size_kb}KB)</div>;})}</div>);
  
  // Plugins (clickable cards)
  if (data.plugins) {
    var pluginLinks = {"Analysis Plugin":"/anomaly","Model Plugin":"/automl","Visualization Plugin":"/brain-map"};
    els.push(<div className='space-y-3 mt-4'>{data.plugins.map(function(p,i){return <Link key={i} to={pluginLinks[p.name]||'#'} className='card p-5 block hover:shadow-lg transition group'><div className='flex items-start justify-between mb-3'><div><h3 className='text-sm font-semibold text-white group-hover:text-violet-700 transition'>{p.name}</h3><p className='text-xs text-slate-500 mt-0.5'>{p.purpose}</p></div><span className='px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-medium'>{p.status}</span></div><div className='flex items-center gap-2'><span className='text-xs text-violet-700 font-medium'>Open Module</span><span className='text-violet-700'>→</span></div></Link>;})}</div>);
  }
  
  // Reproducibility environment
  if (data.environment) els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Reproducibility Capsule</h3><div className='grid grid-cols-2 gap-3'>{Object.keys(data.environment).map(function(k,i){return <div key={i} className='rounded bg-slate-900/80 p-3'><p className='text-[10px] uppercase text-slate-400'>{k}</p><p className='text-sm font-mono mt-0.5'>{data.environment[k]}</p></div>;})}</div></div>);
  
  // Participants
  if (data.participants!==undefined&&!data.fig) els.push(<div className='card p-5 mt-4'>{data.participants.length===0?<p className='text-sm text-slate-500'>No participants created yet.</p>:data.participants.map(function(p,i){return <div key={i} className='text-sm py-1'>{p.pseudonym}</div>;})}</div>);
  
  // Experiments
  if (data.experiments!==undefined&&!data.fig) els.push(<div className='card p-5 mt-4'>{data.experiments.length===0?<p className='text-sm text-slate-500'>No experiments created yet.</p>:data.experiments.map(function(e,i){return <div key={i} className='text-sm py-1'>{e.name} - {e.status}</div>;})}</div>);
  
  // Jobs
  if (data.jobs!==undefined) els.push(<div className='card p-5 mt-4'>{data.jobs.length===0?<p className='text-sm text-slate-500'>No jobs running.</p>:data.jobs.map(function(j,i){return <div key={i} className='text-sm py-1'>{j.id} {j.type} - {j.status}</div>;})}</div>);
  
  // Audit logs
  if (data.logs!==undefined&&!data.stats) els.push(<div className='card p-5 mt-4'>{data.logs.length===0?<p className='text-sm text-slate-500'>No audit events recorded.</p>:<div className='max-h-60 overflow-auto'>{data.logs.map(function(l,i){return <div key={i} className='text-xs py-1 border-b border-slate-800'>{l.actor_id||'?'} {l.action}</div>;})}</div>}</div>);
  
  // Datasets
  if (data.registered) els.push(<div className='space-y-3 mt-4'>{data.registered.map(function(d,i){return <div key={i} className='card p-5'><p className='text-sm font-semibold'>{d.name}</p>{d.task&&<p className='text-xs text-slate-500 mt-1'>Task: {d.task}</p>}<a href={d.url} target='_blank' className='text-xs text-violet-700 mt-1 inline-block'>{d.url}</a></div>;})}</div>);
  
  // Citations
  if (data.citations!==undefined) els.push(<div className='mt-4'><div className='card p-5'><h3 className='text-sm font-semibold text-white mb-3'>Citation Manager</h3>{data.citations.length===0?<p className='text-sm text-slate-500 mb-4'>No citations linked to this workspace.</p>:<div className='space-y-2 mb-4'>{data.citations.map(function(c,i){return <div key={i} className='flex justify-between text-sm py-2 border-b border-slate-800'><span>{c.title||c}</span><span className='text-slate-400'>{c.year||''}</span></div>;})}</div>}{data.fields&&<div><p className='text-xs font-semibold text-slate-500 mb-2'>Citation Fields</p><div className='flex flex-wrap gap-2'>{data.fields.map(function(f,i){return <span key={i} className='px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs text-slate-300'>{f}</span>;})}</div></div>}<Link to='/experiments' className='btn-primary text-sm mt-4 inline-flex'>Add Citation</Link></div></div>);  
  
  // Architecture (federated)
  if (data.architecture) els.push(<div className='card p-5 mt-4'><p className='text-xs font-mono text-slate-300'>{data.architecture}</p></div>);
  if (data.parameters) els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Simulation Parameters</h3><div className='space-y-2'>{Object.keys(data.parameters).map(function(k,i){return <div key={i} className='flex justify-between text-sm py-2 border-b border-slate-800'><span className='text-slate-300'>{k}</span><span className='text-slate-400'>{data.parameters[k]}</span></div>;})}</div></div>);
  if (data.requirements) els.push(<div className='card p-5 mt-4'><h3 className='text-sm font-semibold text-white mb-3'>Requirements</h3><div className='space-y-2'>{data.requirements.map(function(r,i){return <div key={i} className='flex items-center gap-2 text-sm py-1'><span className='w-4 h-4 rounded-full bg-amber-100 text-amber-700 text-[10px] grid place-items-center'>!</span><span className='text-slate-300'>{r}</span></div>;})}</div></div>);
 
  // Pipeline (similarity)
  if (data.pipeline) els.push(<div className='card p-5 mt-4'><p className='text-xs font-mono text-slate-300'>{data.pipeline}</p></div>);
  
  // Hypothesis
  if (data.statistic!==undefined) els.push(<div className='grid grid-cols-3 gap-4 mt-4'><MetricCard label='Statistic' value={data.statistic.toFixed(4)}/><MetricCard label='P-value' value={data.p_value.toFixed(4)}/><MetricCard label='Reject H0' value={data.reject_null?'Yes':'No'}/></div>);
  
  // Statistics
  if (data.mean!==undefined) els.push(<div className='grid grid-cols-3 gap-4 mt-4'><MetricCard label='N' value={data.n}/><MetricCard label='Mean' value={data.mean.toFixed(3)}/><MetricCard label='Std' value={data.std.toFixed(3)}/></div>);
  
  // API gateway
  if (data.openapi_url) els.push(<div className='card p-6 mt-4 text-center'><a href={data.openapi_url} target='_blank' className='btn-primary text-sm'>OpenAPI</a></div>);
  
  // Job ID
  if (data.job_id) els.push(<div className='card p-6 mt-4 text-center'><p className='text-sm text-green-600'>Job {data.job_id} queued!</p></div>);
  
  // Methods
  if (data.methods) els.push(<div className='card p-5 mt-4'><div className='flex flex-wrap gap-2'>{data.methods.map(function(m,i){return <span key={i} className='px-2 py-1 rounded bg-slate-800 text-slate-300 text-xs'>{m}</span>;})}</div></div>);
  
  if (els.length > 0) return <div>{els.map(function(el, i) { return <React.Fragment key={i}>{el}</React.Fragment>; })}</div>;
  
  // Default: status + message
  return <div className='card p-6 mt-4'>
    <div className='flex items-center gap-2 mb-2 flex-wrap'>
      <StatusBadge status={data.kind} />
      {data.status && data.status !== data.kind && <StatusBadge status={data.status} />}
  </div>
    {data.message && <p className='text-sm text-slate-300 mt-2'>{data.message}</p>}
    {data.disclaimer && <p className='text-xs text-rose-600 mt-2'>{data.disclaimer}</p>}
  </div>;
}

function useRec(ep) {
  var s = useState(null); var recId = s[0]; var setR = s[1];
  var d = useState(null); var data = d[0]; var setD = d[1];
  var l = useState(false); var loading = l[0]; var setL = l[1];
  var e = useState(null); var err = e[0]; var setE = e[1];
  var run = async function() {
    if (!recId) return;
    setL(true); setE(null);
    try { var r = await api.post(ep, { recording_id: recId }); setD(r.data); }
    catch (x) { setE(x.response && x.response.data && x.response.data.detail || x.message); }
    finally { setL(false); }
  };
  return { recId, setR, data, loading, err, run };
}

function GG(t, ep) {
  return function() {
    var s = useState(null); var d = s[0]; var setD = s[1];
    var l = useState(true); var loading = l[0]; var setL = l[1];
    useEffect(function() { api.get(ep).then(function(r) { setD(r.data); setL(false); }).catch(function() { setL(false); }); }, []);
    return <div><PageHeader title={t} />{loading ? <Loading /> : d ? <SmartCard data={d} /> : <EmptyState title='No data available' desc='Backend service may not be connected.' />}<ResearchDisclaimer /></div>;
  };
}

function GP(t, ep) {
  return function() {
    var a = useRec(ep);
    return <div><PageHeader title={t} /><RunBar recId={a.recId} setRecId={a.setR} onRun={a.run} loading={a.loading} />{a.loading && <Loading />}{a.err && <ErrorBox msg={a.err} />}{a.data && <SmartCard data={a.data} />}{!a.data && !a.loading && !a.err && <EmptyState title='No analysis run yet' desc='Select a recording and click Run.' />}<ResearchDisclaimer /></div>;
  };
}

export var M01 = GP('Brain Mapping', '/api/modules/m01/topomap');
export var M02 = GP('Sleep Stages', '/api/modules/m02/sleep-stages');
export var M03 = GP('Frequency Analyzer', '/api/modules/m03/frequency');
export function M04() {
  var s = useState(null); var data = s[0]; var setD = s[1];
  var l = useState(true); var loading = l[0]; var setL = l[1];
  var p = useState(false); var playing = p[0]; var setP = p[1];
  var wf = useState([]); var waveData = wf[0]; var setWave = wf[1];
  useEffect(function() { api.get('/api/modules/m04/live-status').then(function(r) { setD(r.data); setL(false); }).catch(function() { setL(false); }); }, []);
  useEffect(function() {
    if (playing) {
      var t = 0;
      var interval = setInterval(function() {
        t += 0.1;
        var pts = [];
        for (var i = 0; i < 50; i++) { var x = i * 0.1; var y = Math.sin(x * 5 + t * 3) * 0.5 + Math.sin(x * 10 + t * 2) * 0.3 + (Math.random() - 0.5) * 0.1; pts.push(y); }
        setWave(pts);
      }, 100);
      return function() { clearInterval(interval); };
    }
  }, [playing]);
  return <div><PageHeader title='Live EEG Monitoring' sub='Real-time EEG stream (REPLAY mode)' />{loading ? <Loading /> : <div><div className='grid grid-cols-2 gap-4 mt-4'><MetricCard label='Mode' value={data && data.mode ? data.mode : 'N/A'} /><MetricCard label='Kind' value={data && data.kind ? data.kind : 'N/A'} /></div><div className='card p-5 mt-4'><div className='flex items-center justify-between mb-4'><h3 className='text-sm font-semibold text-white'>EEG Stream</h3><button onClick={function() { setP(!playing); }} className='btn-primary text-sm' style={{ padding: '8px 16px', opacity: playing ? 0.6 : 1 }}>{playing ? 'Stop' : 'Start Replay'}</button></div>{playing && <div className='bg-slate-900 rounded-lg p-4 h-[200px] flex items-end gap-0.5'>{waveData.map(function(pt, i) { return <div key={i} className='flex-1 rounded-t' style={{ height: Math.abs(pt * 100) + 20 + 'px', background: 'linear-gradient(180deg, #00D4FF, #6D28FF)' }}></div>; })}</div>}{!playing && <p className='text-sm text-slate-500 text-center py-8'>Click "Start Replay" to simulate EEG stream</p>}</div></div>}<ResearchDisclaimer /></div>;
}
export var M05 = GP('Anomaly Explorer', '/api/modules/m05/anomaly');
export var M06 = GP('Explainable AI', '/api/modules/m06/xai');
export var M07 = GP('AutoML Lab', '/api/modules/m07/automl');
export var M08 = GP('Brain Robot', '/api/modules/m08/robot-status');
export var M09 = GG('Research Workspace', '/api/modules/m09/participants');
export var M10 = GP('Report Generator', '/api/modules/m10/report');
export var M11 = GG('Experiments', '/api/modules/m11/experiments');
export var M12 = GG('Datasets', '/api/modules/m12/datasets');


export function M13() {
  var j = useState([]); var jobs = j[0]; var setJobs = j[1];
  var c = useState({}); var counts = c[0]; var setCounts = c[1];
  var tc = useState({}); var typeCounts = tc[0]; var setTypeCounts = tc[1];
  var l = useState(true); var ld = l[0]; var setLd = l[1];
  var mn = useState(null); var monitoring = mn[0]; var setMon = mn[1];
  var fl = useState('ALL'); var filter = fl[0]; var setFilter = fl[1];
  var er = useState(null); var err = er[0]; var setErr = er[1];

  var load = function() {
    api.get('/api/modules/m13/jobs').then(function(r) {
      var data = r.data || {};
      setJobs(data.jobs || []);
      setCounts(data.counts || {});
      setTypeCounts(data.type_counts || {});
      setLd(false);
      setErr(null);
    }).catch(function(e) {
      setLd(false);
      setErr(e.response?.data?.detail || e.message || 'Backend error');
    });
  };

  var loadMon = function() {
    api.get('/api/system/monitoring').then(function(r) { setMon(r.data); }).catch(function() {});
  };

  useEffect(function() {
    load(); loadMon();
    var ji = setInterval(load, 5000);
    var mi = setInterval(loadMon, 10000);
    return function() { clearInterval(ji); clearInterval(mi); };
  }, []);

  var filtered = jobs.filter(function(job) {
    if (filter === 'ALL') return true;
    return job.status === filter.toLowerCase();
  });

  var typeKeys = Object.keys(typeCounts);
  var typeFig = typeKeys.length > 0 ? {
    data: [{ type: 'bar', x: typeKeys, y: typeKeys.map(function(k) { return typeCounts[k]; }), marker: { color: '#6D28FF' } }],
    layout: { title: 'Jobs by Type', height: 300, plot_bgcolor: 'white', paper_bgcolor: 'white', font: { color: '#1e293b' }, margin: { l: 40, r: 20, t: 40, b: 40 } }
  } : null;

  var statusColors = {
    running: 'bg-blue-100 text-blue-700',
    queued: 'bg-amber-100 text-amber-700',
    completed: 'bg-green-100 text-green-700',
    failed: 'bg-rose-100 text-rose-700',
    cancelled: 'bg-slate-800 text-slate-400'
  };

  return <div>
    <PageHeader title='Job Center' sub='Background processing & system monitoring' />
    {ld ? <Loading msg='Loading jobs...' /> : <div>

      {/* KPI Cards */}
      <div className='grid grid-cols-2 md:grid-cols-5 gap-4 mb-6'>
        <div className='card p-4'>
          <p className='text-[10px] font-bold uppercase text-slate-400'>Total Jobs</p>
          <p className='mt-1 text-2xl font-bold text-white'>{counts.total || jobs.length}</p>
        </div>
        <div className='card p-4'>
          <p className='text-[10px] font-bold uppercase text-slate-400'>Running</p>
          <p className='mt-1 text-2xl font-bold text-blue-600'>{counts.running || 0}</p>
        </div>
        <div className='card p-4'>
          <p className='text-[10px] font-bold uppercase text-slate-400'>Queued</p>
          <p className='mt-1 text-2xl font-bold text-amber-600'>{counts.queued || 0}</p>
        </div>
        <div className='card p-4'>
          <p className='text-[10px] font-bold uppercase text-slate-400'>Completed</p>
          <p className='mt-1 text-2xl font-bold text-green-600'>{counts.completed || 0}</p>
        </div>
        <div className='card p-4'>
          <p className='text-[10px] font-bold uppercase text-slate-400'>Failed</p>
          <p className='mt-1 text-2xl font-bold text-rose-600'>{counts.failed || 0}</p>
        </div>
      </div>

      {/* Jobs by Type Chart */}
      {typeFig && (
        <div className='card p-5 mb-6'>
          <div className='flex items-center gap-2 mb-3'>
            <h3 className='text-sm font-semibold text-white'>Jobs by Type</h3>
            <StatusBadge status='COMPUTED' />
          </div>
          <Plot data={typeFig.data} layout={typeFig.layout} style={{ width: '100%', height: 300 }} useResizeHandler />
        </div>
      )}

      {/* System Monitoring */}
      <div className='card p-5 mb-6'>
        <h3 className='text-sm font-semibold text-white mb-3'>System Monitoring</h3>
        {monitoring ? (
          <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
            <div className='rounded-lg bg-slate-900/80 p-3'>
              <p className='text-[10px] uppercase text-slate-400'>CPU</p>
              <p className='text-lg font-bold text-white'>{monitoring.cpu_percent ? monitoring.cpu_percent.toFixed(1) : '—'}%</p>
            </div>
            <div className='rounded-lg bg-slate-900/80 p-3'>
              <p className='text-[10px] uppercase text-slate-400'>Memory</p>
              <p className='text-lg font-bold text-white'>{monitoring.ram_percent ? monitoring.ram_percent.toFixed(1) : '—'}%</p>
            </div>
            <div className='rounded-lg bg-slate-900/80 p-3'>
              <p className='text-[10px] uppercase text-slate-400'>RAM Used</p>
              <p className='text-lg font-bold text-white'>{monitoring.ram_used_gb || '—'} GB</p>
            </div>
            <div className='rounded-lg bg-slate-900/80 p-3'>
              <p className='text-[10px] uppercase text-slate-400'>RAM Total</p>
              <p className='text-lg font-bold text-white'>{monitoring.ram_total_gb || '—'} GB</p>
            </div>
          </div>
        ) : (
          <p className='text-sm text-slate-400'>Monitoring unavailable</p>
        )}
      </div>

      {/* Filters */}
      <div className='card p-5 mb-4'>
        <div className='flex flex-wrap gap-2'>
          {['ALL', 'RUNNING', 'QUEUED', 'COMPLETED', 'FAILED'].map(function(ft) {
            return <button key={ft} onClick={function() { setFilter(ft); }} className={'px-3 py-1.5 rounded-lg text-xs font-medium transition ' + (filter === ft ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-200')}>{ft}</button>;
          })}
        </div>
      </div>

      {/* Jobs Table */}
      {filtered.length === 0 ? (
        <div className='card p-10 text-center'>
          <h3 className='text-base font-semibold text-white'>No Jobs Found</h3>
          <p className='text-sm text-slate-500 mt-1'>Jobs will appear here when experiments or pipelines are executed.</p>
        </div>
      ) : (
        <div className='card p-5'>
          <table className='w-full text-xs'>
            <thead>
              <tr className='border-b border-slate-800'>
                <th className='text-left py-2'>ID</th>
                <th className='text-left'>Type</th>
                <th className='text-left'>Status</th>
                <th className='text-left'>Progress</th>
                <th className='text-left'>Created</th>
                <th className='text-right'>Duration</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(function(job) {
                return <tr key={job.id} className='border-b border-slate-800'>
                  <td className='py-2 font-mono text-slate-300'>{job.id}</td>
                  <td className='font-medium text-white'>{job.type || '—'}</td>
                  <td><span className={'px-2 py-0.5 rounded-full text-[10px] font-bold ' + (statusColors[job.status] || 'bg-slate-800 text-slate-400')}>{job.status}</span></td>
                  <td className='font-mono'>{job.progress ? job.progress.toFixed(0) + '%' : '—'}</td>
                  <td className='text-slate-400'>{job.created_at ? job.created_at.slice(11, 19) : '—'}</td>
                  <td className='text-right font-mono text-slate-400'>{job.duration_sec ? job.duration_sec + 's' : '—'}</td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      {/* Recent Activity */}
      {jobs.length > 0 && (
        <div className='card p-5 mt-4'>
          <h3 className='text-sm font-semibold text-white mb-3'>Recent Activity</h3>
          <div className='space-y-2'>
            {jobs.slice(0, 5).map(function(job) {
              return <div key={job.id} className='flex items-center gap-3 text-sm py-2 border-b border-slate-800'>
                <span className={'w-2 h-2 rounded-full ' + (job.status === 'running' ? 'bg-blue-500' : job.status === 'queued' ? 'bg-amber-500' : job.status === 'completed' ? 'bg-green-500' : 'bg-rose-500')}></span>
                <span className='flex-1'>{job.type} <span className='text-slate-400'>(ID: {job.id})</span></span>
                <span className='text-slate-400 text-xs'>{job.status}</span>
                <span className='text-slate-400 text-xs'>{job.created_at ? job.created_at.slice(11, 19) : '—'}</span>
              </div>;
            })}
          </div>
        </div>
      )}
    </div>}
    <ResearchDisclaimer />
  </div>;
}

export function M14() {
  var s = useState([]); var allLogs = s[0]; var setLogs = s[1];
  var t = useState(0); var totalCount = t[0]; var setTotal = t[1];
  var l = useState(true); var ld = l[0]; var setLd = l[1];
  var er = useState(null); var error = er[0]; var setErr = er[1];
  var f = useState('ALL'); var flt = f[0]; var setFlt = f[1];
  var sr = useState(''); var srch = sr[0]; var setSearch = sr[1];
  var ex = useState(null); var exp = ex[0]; var setExp = ex[1];

  var EVENT_LABELS = {
    AUTH_LOGIN: 'Auth Login', AUTH_SIGNUP: 'Auth Signup', AUTH_LOGOUT: 'Auth Logout',
    DATA_UPLOADED: 'Data Uploaded', DATA_DELETED: 'Data Deleted',
    EXPERIMENT_CREATED: 'Experiment Created', EXPERIMENT_STARTED: 'Experiment Started',
    MODEL_TRAINING_STARTED: 'Model Training Started', MODEL_TRAINING_COMPLETED: 'Model Training Completed',
    JOB_CREATED: 'Job Created', JOB_COMPLETED: 'Job Completed',
    NODE_REGISTERED: 'Node Registered', NODE_CONNECTED: 'Node Connected', NODE_DISCONNECTED: 'Node Disconnected',
    FEDERATED_ROUND_CREATED: 'Federated Round Created', FEDERATED_ROUND_STARTED: 'Federated Round Started',
    ROUND_CREATED: 'Round Created', ROUND_STARTED: 'Round Started', ROUND_COMPLETED: 'Round Completed', ROUND_FAILED: 'Round Failed',
    MODEL_UPDATE_RECEIVED: 'Model Update Received', AGGREGATION_STARTED: 'Aggregation Started', AGGREGATION_COMPLETED: 'Aggregation Completed',
    GLOBAL_MODEL_CREATED: 'Global Model Created', REPORT_GENERATED: 'Report Generated', SETTINGS_CHANGED: 'Settings Changed'
  };

  var getLabel = function(action) { return EVENT_LABELS[action] || (action || '').replace(/_/g, ' '); };

  var getCategory = function(action) {
    if (!action) return 'OTHER';
    if (action.startsWith('AUTH')) return 'AUTH';
    if (action.startsWith('DATA')) return 'DATA';
    if (action.startsWith('EXPERIMENT')) return 'EXPERIMENT';
    if (action.startsWith('MODEL') || action.startsWith('GLOBAL_MODEL')) return 'MODEL';
    if (action.startsWith('JOB')) return 'JOB';
    if (action.startsWith('NODE') || action.startsWith('ROUND') || action.startsWith('AGGREGATION') || action.startsWith('FEDERATED') || action.startsWith('GLOBAL')) return 'FEDERATED';
    if (action.startsWith('REPORT')) return 'REPORT';
    if (action.startsWith('SETTINGS')) return 'SETTINGS';
    return 'OTHER';
  };

  var CAT_ICONS = {
    AUTH: '🔐', DATA: '📊', EXPERIMENT: '🔬', MODEL: '🧠', JOB: '⚙️',
    FEDERATED: '🌐', REPORT: '📄', SETTINGS: '🔧', OTHER: '📌', ALL: '📋'
  };

  var load = function() {
    setLd(true); setErr(null);
    api.get('/api/modules/m14/audit').then(function(r) {
      var data = r.data || {};
      setLogs(data.logs || []);
      setTotal(data.total || (data.logs ? data.logs.length : 0));
      setLd(false);
    }).catch(function(e) {
      setErr(e.response ? (e.response.data ? e.response.data.detail || e.message : e.message) : 'Network error');
      setLd(false);
    });
  };
  useEffect(function() { load(); }, []);

  var filtered = allLogs.filter(function(log) {
    if (flt !== 'ALL') {
      var cat = getCategory(log.action);
      if (flt === 'MODEL' && cat !== 'MODEL') return false;
      if (flt === 'FEDERATED' && cat !== 'FEDERATED') return false;
      if (flt !== 'MODEL' && flt !== 'FEDERATED' && cat !== flt) return false;
    }
    if (srch) {
      var q = srch.toLowerCase();
      var label = getLabel(log.action).toLowerCase();
      var action = (log.action || '').toLowerCase();
      var entity = (log.entity_type || '').toLowerCase();
      var actor = log.actor_id ? String(log.actor_id) : '';
      var entityId = log.entity_id ? String(log.entity_id) : '';
      if (!label.includes(q) && !action.includes(q) && !entity.includes(q) && !actor.includes(q) && !entityId.includes(q)) return false;
    }
    return true;
  });

  var categoryCounts = {};
  allLogs.forEach(function(log) {
    var cat = getCategory(log.action);
    if (!categoryCounts[cat]) categoryCounts[cat] = 0;
    categoryCounts[cat]++;
  });

  var federatedCount = categoryCounts['FEDERATED'] || 0;

  var exportData = function(format) {
    var data = filtered.map(function(log) {
      return {
        id: log.id, event: getLabel(log.action), event_type: log.action,
        actor_id: log.actor_id || '', entity_type: log.entity_type || '',
        entity_id: log.entity_id || '', timestamp: log.time || '', ip: log.ip || ''
      };
    });
    var blob;
    if (format === 'json') {
      blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    } else {
      var csv = 'ID,Event,EventType,ActorID,EntityType,EntityID,Timestamp,IP\n';
      data.forEach(function(d) { csv += [d.id, d.event, d.event_type, d.actor_id, d.entity_type, d.entity_id, d.timestamp, d.ip].join(',') + '\n'; });
      blob = new Blob([csv], { type: 'text/csv' });
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = 'audit_logs.' + format; a.click();
  };

  var categories = ['ALL', 'AUTH', 'DATA', 'EXPERIMENT', 'MODEL', 'JOB', 'FEDERATED', 'REPORT', 'SETTINGS'];

  return <div>
    <PageHeader title='Audit Logs' sub='Security & Activity Event Intelligence' />
    {ld ? <Loading msg='Loading audit events...' /> : error ? <ErrorBox msg={error} /> : <div>

      <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-6'>
        <div className='card p-5'>
          <div className='flex items-start justify-between'>
            <div><p className='text-[10px] font-bold uppercase text-slate-400'>Total Events</p><p className='mt-1 text-3xl font-bold text-white'>{totalCount}</p></div>
            <span className='text-2xl'>📋</span>
          </div>
        </div>
        <div className='card p-5'>
          <div className='flex items-start justify-between'>
            <div><p className='text-[10px] font-bold uppercase text-slate-400'>Categories</p><p className='mt-1 text-3xl font-bold text-white'>{Object.keys(categoryCounts).length}</p></div>
            <span className='text-2xl'>📊</span>
          </div>
        </div>
        <div className='card p-5'>
          <div className='flex items-start justify-between'>
            <div><p className='text-[10px] font-bold uppercase text-slate-400'>Federated Activity</p><p className='mt-1 text-3xl font-bold text-violet-700'>{federatedCount}</p></div>
            <span className='text-2xl'>🌐</span>
          </div>
        </div>
        <div className='card p-5'>
          <div className='flex items-start justify-between'>
            <div><p className='text-[10px] font-bold uppercase text-slate-400'>Recent</p><p className='mt-1 text-2xl font-bold text-white'>{allLogs.length > 0 ? allLogs.length + ' loaded' : 'None'}</p></div>
            <span className='text-2xl'>🔄</span>
          </div>
        </div>
      </div>

      {Object.keys(categoryCounts).length > 0 && (
        <div className='card p-5 mb-6'>
          <h3 className='text-sm font-semibold text-white mb-3'>Event Categories</h3>
          <div className='grid grid-cols-3 md:grid-cols-6 gap-2'>
            {Object.keys(categoryCounts).map(function(cat) {
              return <div key={cat} className='rounded-lg bg-slate-900/80 p-3 text-center'>
                <p className='text-2xl mb-1'>{CAT_ICONS[cat] || '📌'}</p>
                <p className='text-xs font-semibold text-white'>{cat}</p>
                <p className='text-lg font-bold text-violet-700'>{categoryCounts[cat]}</p>
              </div>;
            })}
          </div>
        </div>
      )}

      <div className='card p-5 mb-4'>
        <div className='flex flex-wrap gap-2 mb-3'>
          {categories.map(function(ft) {
            return <button key={ft} onClick={function() { setFlt(ft); }} className={'px-3 py-1.5 rounded-lg text-xs font-medium transition ' + (flt === ft ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-200')}>{CAT_ICONS[ft] || '📌'} {ft}</button>;
          })}
        </div>
        <div className='flex gap-2'>
          <input className='input flex-1' placeholder='Search events, actors, resources...' value={srch} onChange={function(e) { setSearch(e.target.value); }} />
          <button onClick={function() { setFlt('ALL'); setSearch(''); }} className='btn-ghost text-sm'>Reset</button>
        </div>
      </div>

      {filtered.length > 0 && (
        <div className='flex gap-2 mb-4'>
          <button onClick={function() { exportData('csv'); }} className='btn-ghost text-sm'>Export CSV</button>
          <button onClick={function() { exportData('json'); }} className='btn-ghost text-sm'>Export JSON</button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className='card p-10 text-center'>
          <div className='w-12 h-12 rounded-xl bg-slate-800 grid place-items-center mx-auto mb-3 text-slate-400'>📋</div>
          <h3 className='text-base font-semibold text-white'>No Audit Events</h3>
          <p className='text-sm text-slate-500 mt-1'>Audit events will appear here when actions are performed.</p>
          <p className='text-xs text-slate-400 mt-2'>Tracked: Login, Upload, Experiments, Models, Jobs, Federated Learning, Reports, Settings</p>
          <button onClick={load} className='btn-primary text-sm mt-4'>Refresh</button>
        </div>
      ) : (
        <div className='card p-5'>
          <table className='w-full text-xs'>
            <thead>
              <tr className='border-b border-slate-800'>
                <th className='text-left py-2'>Event</th>
                <th className='text-left'>Category</th>
                <th className='text-left'>Actor</th>
                <th className='text-left'>Resource</th>
                <th className='text-right'>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(function(log) {
                var cat = getCategory(log.action);
                var label = getLabel(log.action);
                var isExpanded = exp === log.id;
                return <React.Fragment key={log.id}>
                  <tr className={'border-b border-slate-800 hover:bg-slate-900/80 cursor-pointer ' + (isExpanded ? 'bg-violet-50' : '')} onClick={function() { setExp(isExpanded ? null : log.id); }}>
                    <td className='py-2'>
                      <div className='flex items-center gap-2'>
                        <span className='text-sm'>{CAT_ICONS[cat] || '📌'}</span>
                        <span className='font-semibold text-white'>{label}</span>
                      </div>
                    </td>
                    <td><span className='px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px]'>{cat}</span></td>
                    <td className='text-slate-500'>{log.actor_id || '—'}</td>
                    <td className='text-slate-500'>{log.entity_type || '—'} {log.entity_id ? '#' + log.entity_id : ''}</td>
                    <td className='text-right text-slate-400'>{log.time ? log.time.slice(11, 19) : '—'}</td>
                  </tr>
                  {isExpanded && (
                    <tr className='bg-slate-900/80'>
                      <td colSpan='5' className='p-4'>
                        <div className='grid grid-cols-2 md:grid-cols-3 gap-3'>
                          <div className='rounded-lg bg-slate-900 text-white p-3 border border-slate-800'>
                            <p className='text-[10px] uppercase text-slate-400'>Event ID</p>
                            <p className='text-sm font-mono mt-0.5'>{log.id}</p>
                          </div>
                          <div className='rounded-lg bg-slate-900 text-white p-3 border border-slate-800'>
                            <p className='text-[10px] uppercase text-slate-400'>Event Type (Original)</p>
                            <p className='text-sm font-mono mt-0.5 text-violet-700'>{log.action}</p>
                          </div>
                          <div className='rounded-lg bg-slate-900 text-white p-3 border border-slate-800'>
                            <p className='text-[10px] uppercase text-slate-400'>Timestamp</p>
                            <p className='text-sm mt-0.5'>{log.time || '—'}</p>
                          </div>
                          <div className='rounded-lg bg-slate-900 text-white p-3 border border-slate-800'>
                            <p className='text-[10px] uppercase text-slate-400'>Actor ID</p>
                            <p className='text-sm font-mono mt-0.5'>{log.actor_id || '—'}</p>
                          </div>
                          <div className='rounded-lg bg-slate-900 text-white p-3 border border-slate-800'>
                            <p className='text-[10px] uppercase text-slate-400'>Entity Type</p>
                            <p className='text-sm mt-0.5'>{log.entity_type || '—'}</p>
                          </div>
                          <div className='rounded-lg bg-slate-900 text-white p-3 border border-slate-800'>
                            <p className='text-[10px] uppercase text-slate-400'>Entity ID</p>
                            <p className='text-sm font-mono mt-0.5'>{log.entity_id || '—'}</p>
                          </div>
                          {log.ip && (
                            <div className='rounded-lg bg-slate-900 text-white p-3 border border-slate-800'>
                              <p className='text-[10px] uppercase text-slate-400'>IP Address</p>
                              <p className='text-sm font-mono mt-0.5'>{log.ip}</p>
                            </div>
                          )}
                          {log.before && (
                            <div className='rounded-lg bg-slate-900 text-white p-3 border border-slate-800 md:col-span-3'>
                              <p className='text-[10px] uppercase text-slate-400'>Before</p>
                              <pre className='text-xs bg-slate-900 text-slate-100 p-2 rounded mt-1 overflow-auto'>{JSON.stringify(log.before, null, 2)}</pre>
                            </div>
                          )}
                          {log.after && (
                            <div className='rounded-lg bg-slate-900 text-white p-3 border border-slate-800 md:col-span-3'>
                              <p className='text-[10px] uppercase text-slate-400'>After</p>
                              <pre className='text-xs bg-slate-900 text-slate-100 p-2 rounded mt-1 overflow-auto'>{JSON.stringify(log.after, null, 2)}</pre>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>;
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className='mt-4 text-center'>
        <button onClick={load} className='btn-ghost text-sm'>Refresh</button>
      </div>
    </div>}
    <ResearchDisclaimer />
  </div>;
}


export function M15() {
  var s = useState(null); var stats = s[0]; var setSt = s[1];
  var l = useState(true); var loading = l[0]; var setL = l[1];
  var recs = useState([]); var recList = recs[0]; var setRecs = recs[1];
  var exps = useState([]); var expList = exps[0]; var setExps = exps[1];
  var jobs = useState([]); var jobList = jobs[0]; var setJobs = jobs[1];

  var load = function() {
    setL(true);
    Promise.all([
      api.get('/api/modules/m15/command-center'),
      api.get('/api/recordings'),
      api.get('/api/modules/m11/experiments'),
      api.get('/api/modules/m13/jobs')
    ]).then(function(res) {
      setSt(res[0].data);
      setRecs(res[1].data || []);
      setExps(res[2].data.experiments || []);
      setJobs(res[3].data.jobs || []);
      setL(false);
    }).catch(function() { setL(false); });
  };
  useEffect(function() { load(); }, []);

  if (loading) return <div><PageHeader title='Command Center' sub='Research mission control dashboard' /><Loading /></div>;

  var queuedJobs = jobs.filter(function(j) { return j.status === 'queued'; }).length;
  var runningJobs = jobs.filter(function(j) { return j.status === 'running'; }).length;

  return <div>
    <PageHeader title='Command Center' sub='Research mission control dashboard' />

    {/* Top Metrics */}
    <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-6'>
      <div className='card p-5'>
        <div className='flex items-start justify-between'>
          <div>
            <p className='text-[10px] font-bold uppercase text-slate-400'>Recordings</p>
            <p className='mt-1 text-3xl font-bold text-white'>{recList.length}</p>
          </div>
          <div className='w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 grid place-items-center'>
            <span className='text-white text-sm'>📊</span>
          </div>
        </div>
      </div>
      <div className='card p-5'>
        <div className='flex items-start justify-between'>
          <div>
            <p className='text-[10px] font-bold uppercase text-slate-400'>Processing Jobs</p>
            <p className='mt-1 text-3xl font-bold text-white'>{queuedJobs + runningJobs}</p>
            <p className='text-[10px] text-slate-400 mt-1'>Currently queued or running</p>
          </div>
          <div className='w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 grid place-items-center'>
            <span className='text-white text-sm'>⚙️</span>
          </div>
        </div>
      </div>
      <div className='card p-5'>
        <div className='flex items-start justify-between'>
          <div>
            <p className='text-[10px] font-bold uppercase text-slate-400'>Experiments</p>
            <p className='mt-1 text-3xl font-bold text-white'>{expList.length}</p>
          </div>
          <div className='w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 grid place-items-center'>
            <span className='text-white text-sm'>🔬</span>
          </div>
        </div>
      </div>
      <div className='card p-5'>
        <div className='flex items-start justify-between'>
          <div>
            <p className='text-[10px] font-bold uppercase text-slate-400'>Trained Models</p>
            <p className='mt-1 text-3xl font-bold text-white'>{stats ? stats.stats.models : 0}</p>
          </div>
          <div className='w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 grid place-items-center'>
            <span className='text-white text-sm'>🧠</span>
          </div>
        </div>
      </div>
    </div>

    {/* Research Pipeline */}
    <div className='card p-5 mb-6'>
      <h3 className='text-sm font-semibold text-white mb-4'>Research Pipeline</h3>
      <div className='flex items-center justify-between flex-wrap gap-2'>
        {[
          { label: 'Data', icon: '📥', status: recList.length > 0 ? 'active' : 'empty' },
          { label: 'Processing', icon: '⚙️', status: runningJobs > 0 ? 'active' : 'empty' },
          { label: 'Analysis', icon: '📊', status: 'empty' },
          { label: 'AI / ML', icon: '🤖', status: 'empty' },
          { label: 'Experiment', icon: '🔬', status: expList.length > 0 ? 'active' : 'empty' },
          { label: 'Reports', icon: '📄', status: 'empty' },
        ].map(function(stage, i) {
          return <div key={i} className='flex items-center gap-2'>
            <div className={'w-10 h-10 rounded-xl grid place-items-center ' + (stage.status === 'active' ? 'bg-violet-100' : 'bg-slate-800')}>
              <span className='text-sm'>{stage.icon}</span>
            </div>
            <div>
              <p className='text-xs font-medium text-white'>{stage.label}</p>
              <p className={'text-[9px] ' + (stage.status === 'active' ? 'text-green-600' : 'text-slate-400')}>{stage.status === 'active' ? '● Active' : '○ Waiting'}</p>
            </div>
            {i < 5 && <span className='text-slate-300 ml-1'>→</span>}
          </div>;
        })}
      </div>
    </div>

    {/* Recent Activity Timeline */}
    <div className='card p-5 mb-6'>
      <h3 className='text-sm font-semibold text-white mb-4'>Research Activity Timeline</h3>
      <div className='space-y-3'>
        {recList.length > 0 && <div className='flex items-center gap-3'>
          <div className='w-8 h-8 rounded-full bg-green-100 text-green-700 grid place-items-center text-xs'>✓</div>
          <div className='flex-1'>
            <p className='text-sm font-medium text-white'>Recording uploaded</p>
            <p className='text-xs text-slate-400'>Read actual upload history</p>
          </div>
        </div>}
        {expList.length > 0 && <div className='flex items-center gap-3'>
          <div className='w-8 h-8 rounded-full bg-amber-100 text-amber-700 grid place-items-center text-xs'>○</div>
          <div className='flex-1'>
            <p className='text-sm font-medium text-white'>Experiment status</p>
            <p className='text-xs text-slate-400'>Read current experiment state</p>
          </div>
        </div>}
        <div className='flex items-center gap-3'>
          <div className='w-8 h-8 rounded-full bg-violet-100 text-violet-700 grid place-items-center text-xs'>→</div>
          <div className='flex-1'>
            <p className='text-sm font-medium text-white'>Model evaluation</p>
            <p className='text-xs text-slate-400'>Show when real results exist</p>
          </div>
        </div>
      </div>
    </div>

    {/* Recent Recordings */}
    {recList.length > 0 && <div className='card p-5 mb-6'>
      <h3 className='text-sm font-semibold text-white mb-3'>Recent Recordings</h3>
      <table className='w-full text-xs'>
        <thead><tr className='border-b border-slate-800'><th className='text-left py-2'>Filename</th><th className='text-left'>Modality</th><th className='text-right'>Channels</th></tr></thead>
        <tbody>
          {recList.slice(0, 5).map(function(r) {
            return <tr key={r.id} className='border-b border-slate-800'>
              <td className='py-2'>{r.filename}</td>
              <td><span className='px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px]'>{r.modality}</span></td>
              <td className='text-right'>{r.n_channels}</td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>}

    {/* Recent Experiments */}
    {expList.length > 0 && <div className='card p-5 mb-6'>
      <h3 className='text-sm font-semibold text-white mb-3'>Recent Experiments</h3>
      <div className='space-y-2'>
        {expList.slice(0, 5).map(function(e) {
          return <div key={e.id} className='flex justify-between text-sm py-2 border-b border-slate-800'>
            <span className='font-medium text-white'>{e.name}</span>
            <span className='text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700'>{e.status}</span>
          </div>;
        })}
      </div>
    </div>}

    {/* Job Monitor */}
    {jobs.length > 0 && <div className='card p-5 mb-6'>
      <h3 className='text-sm font-semibold text-white mb-3'>Job Monitor</h3>
      <div className='grid grid-cols-4 gap-3 text-center'>
        <div className='rounded-lg bg-amber-50 p-3'><p className='text-lg font-bold text-amber-600'>{queuedJobs}</p><p className='text-[10px] text-slate-400'>Queued</p></div>
        <div className='rounded-lg bg-blue-50 p-3'><p className='text-lg font-bold text-blue-600'>{runningJobs}</p><p className='text-[10px] text-slate-400'>Running</p></div>
        <div className='rounded-lg bg-green-50 p-3'><p className='text-lg font-bold text-green-600'>{jobs.filter(function(j){return j.status==='completed';}).length}</p><p className='text-[10px] text-slate-400'>Completed</p></div>
        <div className='rounded-lg bg-rose-50 p-3'><p className='text-lg font-bold text-rose-600'>{jobs.filter(function(j){return j.status==='failed';}).length}</p><p className='text-[10px] text-slate-400'>Failed</p></div>
      </div>
    </div>}

    {/* Quick Actions */}
    <div className='flex flex-wrap gap-3'>
      <Link to='/upload' className='btn-primary text-sm'>Upload Recording</Link>
      <Link to='/experiments' className='btn-ghost text-sm'>Create Experiment</Link>
      <Link to='/brain-map' className='btn-ghost text-sm'>Run Analysis</Link>
      <Link to='/report' className='btn-ghost text-sm'>Generate Report</Link>
    </div>

    <ResearchDisclaimer />
  </div>;
}

export var M16 = GP('Neurofeedback', '/api/modules/m16/neurofeedback');
export var M17 = GP('Connectivity', '/api/modules/m17/connectivity');
export var M18 = GG('Source Localization', '/api/modules/m18/source-localization');
export var M19 = GG('Brain Profile', '/api/modules/m19/profile/1');
export var M20 = GG('Longitudinal', '/api/modules/m20/longitudinal/1');
export var M21 = GG('Hypothesis Testing', '/api/modules/m21/hypothesis');
export var M22 = GG('Statistics', '/api/modules/m22/statistics');
export var M23 = GG('Multimodal', '/api/modules/m23/multimodal/1');
export var M24 = GG('Events', '/api/modules/m24/events/1');
export var M25 = GP('ERP Studio', '/api/modules/m25/erp');
export var M26 = GG('Self-Supervised Learning', '/api/modules/m26/ssl');
export var M27 = GG('Embeddings', '/api/modules/m27/embeddings');
export var M28 = GG('Similarity Search', '/api/modules/m28/similarity');
export var M29 = GG('AI Research Agent', '/api/modules/m29/agent');
export var M30 = GP('Orchestration', '/api/modules/m30/orchestrate');

export function M31() {
  var s = useState(null); var status = s[0]; var setSt = s[1];
  var n = useState([]); var nodes = n[0]; var setN = n[1];
  var r = useState([]); var rounds = r[0]; var setR = r[1];
  var loading = useState(true); var ld = loading[0]; var setLd = loading[1];
  var running = useState(false); var isRunning = running[0]; var setRunning = running[1];
  var regName = useState(''); var regN = regName[0]; var setRegN = regName[1];
  var error = useState(null); var err = error[0]; var setErr = error[1];

  var load = function() {
    setLd(true);
    Promise.all([
      api.get('/api/federated/status'),
      api.get('/api/federated/nodes'),
      api.get('/api/federated/rounds')
    ]).then(function(res) {
      setSt(res[0].data); setN(res[1].data.nodes); setR(res[2].data.rounds); setLd(false);
    }).catch(function(e) { setErr(e.message); setLd(false); });
  };
  useEffect(function() { load(); }, []);

  var registerNode = function() {
    if (!regN.trim()) return;
    api.post('/api/federated/nodes/register', { node_name: regN, node_type: 'local', modality: 'EEG' }).then(function() { setRegN(''); load(); }).catch(function(e) { setErr(e.message); });
  };
  var createRound = function() {
    api.post('/api/federated/rounds', {}).then(function(res) {
      setRunning(true);
      api.post('/api/federated/rounds/' + res.data.id + '/start').then(function() { setRunning(false); load(); }).catch(function(e) { setRunning(false); setErr(e.message); });
    }).catch(function(e) { setErr(e.message); });
  };

  return <div>
    <PageHeader title='Federated Learning' sub='Distributed EEG model training with FedAvg aggregation' />
    {ld ? <Loading /> : <div>
      <div className='flex items-center gap-2 mb-4 flex-wrap'>
        <StatusBadge status={status && status.online_nodes > 0 ? 'AVAILABLE' : 'NOT_CONFIGURED'} />
        {status && status.completed_rounds > 0 && <StatusBadge status='COMPLETED' />}
      </div>

      {/* Coordinator Panel */}
      <div className='card p-5 mb-4'>
        <h3 className='text-sm font-semibold text-white mb-3'>NeuroMind Coordinator</h3>
        <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
          <div className='rounded-lg bg-slate-900/80 p-3'><p className='text-[10px] uppercase text-slate-400'>Connected Nodes</p><p className='text-lg font-bold text-white'>{status ? status.online_nodes : 0}</p></div>
          <div className='rounded-lg bg-slate-900/80 p-3'><p className='text-[10px] uppercase text-slate-400'>Completed Rounds</p><p className='text-lg font-bold text-white'>{status ? status.completed_rounds : 0}</p></div>
          <div className='rounded-lg bg-slate-900/80 p-3'><p className='text-[10px] uppercase text-slate-400'>Global Model</p><p className='text-lg font-bold text-white'>{status ? status.global_model_version : 'None'}</p></div>
          <div className='rounded-lg bg-slate-900/80 p-3'><p className='text-[10px] uppercase text-slate-400'>Aggregation</p><p className='text-sm font-bold text-white'>FedAvg</p></div>
        </div>
        <div className='flex gap-2 mt-4'>
          <button onClick={createRound} disabled={isRunning || !status || status.online_nodes === 0} className='btn-primary text-sm' style={{ padding: '8px 16px', opacity: (isRunning || !status || status.online_nodes === 0) ? 0.5 : 1 }}>
            {isRunning ? 'Training...' : 'Create & Start Round'}
          </button>
        </div>
      </div>

      {/* Node Registration */}
      <div className='card p-5 mb-4'>
        <h3 className='text-sm font-semibold text-white mb-3'>Register New Node</h3>
        <div className='flex gap-2'>
          <input className='input flex-1' placeholder='Node name (e.g., Lab-PC-01)' value={regN} onChange={function(e) { setRegN(e.target.value); }} />
          <button onClick={registerNode} className='btn-primary text-sm' style={{ padding: '8px 16px' }}>Register</button>
        </div>
      </div>

      {/* Nodes Grid */}
      {nodes.length > 0 && <div className='grid grid-cols-1 md:grid-cols-3 gap-3 mb-4'>
        {nodes.map(function(node, i) {
          var nodeStatus = node.status || 'OFFLINE';
          var statusCls = nodeStatus === 'COMPLETED' ? 'bg-green-100 text-green-700' : nodeStatus === 'ONLINE' ? 'bg-blue-100 text-blue-700' : nodeStatus === 'TRAINING' ? 'bg-amber-100 text-amber-700' : 'bg-slate-800 text-slate-400';
          return <div key={i} className='card p-4'>
            <div className='flex items-start justify-between mb-2'>
              <div><h4 className='text-sm font-semibold text-white'>{node.node_name}</h4><p className='text-[10px] text-slate-400'>{node.node_type} · {node.modality}</p></div>
              <span className={'text-[10px] font-bold px-2 py-0.5 rounded-full ' + statusCls}>{nodeStatus}</span>
            </div>
            <div className='space-y-1 text-xs'>
              <div className='flex justify-between py-1 border-b border-slate-800'><span className='text-slate-400'>Samples</span><span className='font-mono text-slate-300'>{node.local_samples}</span></div>
              <div className='flex justify-between py-1 border-b border-slate-800'><span className='text-slate-400'>Round</span><span className='font-mono text-slate-300'>{node.current_round}</span></div>
              <div className='flex justify-between py-1'><span className='text-slate-400'>Model</span><span className='font-mono text-slate-300'>{node.model_version}</span></div>
            </div>
          </div>;
        })}
      </div>}

      {nodes.length === 0 && <div className='card p-8 text-center mb-4'><p className='text-sm text-slate-500'>No nodes connected. Register a node above to begin.</p></div>}

      {/* Round History */}
      {rounds.length > 0 && <div className='card p-5 mb-4'>
        <h3 className='text-sm font-semibold text-white mb-3'>Round History</h3>
        <table className='w-full text-xs'>
          <thead><tr className='border-b border-slate-800'>
            <th className='text-left py-2'>Round</th><th className='text-left'>Nodes</th><th className='text-right'>Samples</th><th className='text-left'>Model</th><th className='text-left'>Status</th><th className='text-right'>Duration</th>
          </tr></thead>
          <tbody>
            {rounds.map(function(rd, i) {
              var rdStatusCls = rd.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : rd.status === 'RUNNING' ? 'bg-blue-100 text-blue-700' : rd.status === 'FAILED' ? 'bg-rose-100 text-rose-700' : 'bg-slate-800 text-slate-400';
              return <tr key={i} className='border-b border-slate-800'>
                <td className='py-2 font-semibold'>{rd.round_number}</td>
                <td>{rd.successful_nodes}/{rd.participating_nodes}</td>
                <td className='text-right font-mono'>{rd.total_samples}</td>
                <td className='font-mono text-violet-700'>{rd.global_model_version || '—'}</td>
                <td><span className={'text-[10px] font-bold px-2 py-0.5 rounded-full ' + rdStatusCls}>{rd.status}</span></td>
                <td className='text-right font-mono text-slate-400'>{rd.duration_sec ? rd.duration_sec.toFixed(1) + 's' : '—'}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>}

      {/* Privacy Notice */}
      <div className='card p-4 mt-4 text-xs text-slate-300 bg-slate-900/80 border-slate-800'>
        <strong>Privacy Model:</strong> Raw EEG data remains on local nodes. The coordinator receives only model updates and training metadata. Secure aggregation is not currently implemented.
      </div>

      {err && <ErrorBox msg={err} />}
    </div>}
    <ResearchDisclaimer />
  </div>;
}


export var M32 = GG('Privacy & Security', '/api/modules/m32/privacy-ml');

export function M33() {
  var s = useState(null); var data = s[0]; var setD = s[1];
  var l = useState(true); var loading = l[0]; var setL = l[1];
  var p = useState(false); var playing = p[0]; var setP = p[1];
  var wf = useState([]); var waveData = wf[0]; var setWave = wf[1];
  useEffect(function() { api.get('/api/modules/m33/digital-twin').then(function(r) { setD(r.data); setL(false); }).catch(function() { setL(false); }); }, []);
  useEffect(function() {
    if (playing) {
      var t = 0;
      var interval = setInterval(function() {
        t += 0.1;
        var pts = [];
        for (var i = 0; i < 50; i++) { var x = i * 0.1; var y = Math.sin(x * 3 + t * 2) * 0.4 + Math.sin(x * 8 + t) * 0.3 + (Math.random() - 0.5) * 0.1; pts.push(y); }
        setWave(pts);
      }, 200);
      return function() { clearInterval(interval); };
    }
  }, [playing]);
  var bands = data && data.bands ? data.bands : [];
  var params = data && data.parameters ? data.parameters : {};
  var reqs = data && data.requirements ? data.requirements : [];
  return <div>
    <PageHeader title='Digital Twin' sub='Brain Activity Simulation (RESEARCH ONLY)' />
    {loading ? <Loading /> : <div>
      <div className='flex items-center gap-2 mb-4 flex-wrap'>
        <StatusBadge status='SIMULATION' />
        <StatusBadge status='ARCHITECTURE_ONLY' />
      </div>
      <div className='card p-5 mb-4'>
        <div className='flex items-center justify-between mb-4'>
          <div><h3 className='text-sm font-semibold text-white'>Simulation Engine</h3><p className='text-xs text-slate-500 mt-0.5'>Start simulated brain activity</p></div>
          <button onClick={function() { setP(!playing); }} className='btn-primary text-sm' style={{ padding: '8px 16px', opacity: playing ? 0.6 : 1 }}>{playing ? 'Stop Simulation' : 'Start Simulation'}</button>
        </div>
        {playing && <div className='mb-4'><div className='flex items-center gap-2 mb-2'><span className='text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700'>SIMULATION</span><span className='text-xs text-slate-500'>Simulated EEG Activity</span></div><div className='bg-slate-900 rounded-lg p-4 h-[160px] flex items-end gap-0.5'>{waveData.map(function(pt, i) { return <div key={i} className='flex-1 rounded-t' style={{ height: Math.abs(pt * 100) + 20 + 'px', background: 'linear-gradient(180deg, #00D4FF, #6D28FF)' }}></div>; })}</div></div>}
        {playing && bands.length > 0 && <div className='mb-4'><p className='text-xs font-semibold text-slate-300 mb-2'>Frequency Bands</p><div className='grid grid-cols-5 gap-2'>{bands.map(function(b, i) { return <div key={i} className='rounded-lg p-2 text-center' style={{ background: b.color + '15', border: '1px solid ' + b.color + '30' }}><div className='w-4 h-4 rounded-full mx-auto mb-1' style={{ background: b.color }}></div><p className='text-[10px] font-semibold text-white'>{b.name}</p><p className='text-[9px] text-slate-400'>{b.range}</p><p className='text-[10px] font-mono mt-1' style={{ color: b.color }}>{(Math.random() * 30 + 10).toFixed(1)} dB</p></div>; })}</div></div>}
        {!playing && <p className='text-sm text-slate-500 text-center py-6'>Click "Start Simulation" to view simulated brain activity</p>}
      </div>
      <div className='card p-5 mb-4'>
        <h3 className='text-sm font-semibold text-white mb-3'>Simulation Parameters</h3>
        <div className='space-y-2'>
          {Object.keys(params).map(function(k, i) {
            var val = params[k];
            if (playing) {
              if (k === 'Input Source') val = 'Simulated EEG (64ch)';
              else if (k === 'Simulation Model') val = 'Neural Mass Model v1.0';
              else if (k === 'Brain Regions') val = 'Cortex (64 regions)';
              else if (k === 'Last Update') val = new Date().toLocaleTimeString();
              else if (k === 'Timeline') val = 'Active (' + bands.length + ' bands)';
            }
            return <div key={i} className='flex justify-between text-sm py-2 border-b border-slate-800'>
              <span className='text-slate-300'>{k}</span>
              <span className={playing ? 'text-violet-700 font-medium font-mono' : 'text-slate-400'}>{val}</span>
            </div>;
          })}
        </div>
      </div>
      <div className='card p-5 mb-4'>
        <h3 className='text-sm font-semibold text-white mb-3'>Requirements</h3>
        <div className='space-y-2'>
          {reqs.map(function(r, i) {
            return <div key={i} className='flex items-center gap-2 text-sm py-1.5'>
              <span className={'w-5 h-5 rounded-full text-[10px] grid place-items-center ' + (playing ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700')}>{playing ? '✓' : '!'}</span>
              <span className='text-slate-300'>{r}</span>
              {playing && <span className='text-xs text-green-600 ml-auto'>Active</span>}
            </div>;
          })}
        </div>
      </div>
      <div className='card p-4 mt-4 text-xs text-rose-700 bg-rose-50 border-rose-200'><strong>⚠ Scientific Notice:</strong> {data.disclaimer || 'This is a computational research simulation.'}</div>
    </div>}
    <ResearchDisclaimer />
  </div>;
}



export var M34 = GP('4D Timeline', '/api/modules/m34/4d-timeline');
export var M35 = GG('Reproducibility', '/api/modules/m35/capsule');

export function M36() {
  var s = useState(null); var status = s[0]; var setSt = s[1];
  var o = useState(null); var openapi = o[0]; var setOp = o[1];
  var l = useState(true); var loading = l[0]; var setL = l[1];
  var sr = useState(''); var search = sr[0]; var setSearch = sr[1];
  var sel = useState(null); var selected = sel[0]; var setSelected = sel[1];
  var hd = useState(null); var health = hd[0]; var setHealth = hd[1];

  useEffect(function() {
    setL(true);
    Promise.all([
      api.get('/api/modules/m36/api-gateway'),
      api.get('/openapi.json'),
      api.get('/api/system/health')
    ]).then(function(res) {
      setSt(res[0].data);
      setOp(res[1].data);
      setHealth(res[2].data);
      setL(false);
    }).catch(function() { setL(false); });
  }, []);

  var paths = openapi && openapi.paths ? Object.keys(openapi.paths) : [];
  var filteredPaths = paths.filter(function(p) {
    if (!search) return true;
    return p.toLowerCase().includes(search.toLowerCase());
  });

  var tags = {};
  filteredPaths.forEach(function(path) {
    var methods = openapi.paths[path];
    Object.keys(methods).forEach(function(method) {
      var info = methods[method];
      var tag = info.tags && info.tags[0] ? info.tags[0] : 'Other';
      if (!tags[tag]) tags[tag] = [];
      tags[tag].push({ path: path, method: method.toUpperCase(), info: info });
    });
  });

  var methodColors = {
    GET: 'bg-green-100 text-green-700',
    POST: 'bg-blue-100 text-blue-700',
    PUT: 'bg-amber-100 text-amber-700',
    DELETE: 'bg-rose-100 text-rose-700',
    PATCH: 'bg-violet-100 text-violet-700'
  };

  var totalEndpoints = 0;
  Object.keys(tags).forEach(function(t) { totalEndpoints += tags[t].length; });

  return <div>
    <PageHeader title='API Gateway' sub='Developer integration center' />
    {loading ? <Loading /> : <div>

      {/* Top Metrics */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-6'>
        <div className='card p-5'>
          <p className='text-[10px] font-bold uppercase text-slate-400'>Total Endpoints</p>
          <p className='mt-1 text-3xl font-bold text-white'>{totalEndpoints}</p>
        </div>
        <div className='card p-5'>
          <p className='text-[10px] font-bold uppercase text-slate-400'>Backend Health</p>
          <p className='mt-1 text-2xl font-bold text-green-600'>{health ? 'Online' : 'Checking'}</p>
        </div>
        <div className='card p-5'>
          <p className='text-[10px] font-bold uppercase text-slate-400'>API Version</p>
          <p className='mt-1 text-2xl font-bold text-white'>{openapi ? openapi.info.version : '—'}</p>
        </div>
        <div className='card p-5'>
          <p className='text-[10px] font-bold uppercase text-slate-400'>Request Analytics</p>
          <p className='mt-1 text-sm font-medium text-slate-400'>Not instrumented</p>
        </div>
      </div>

      {/* Documentation Links */}
      <div className='card p-5 mb-6'>
        <h3 className='text-sm font-semibold text-white mb-3'>Documentation</h3>
        <div className='grid grid-cols-1 md:grid-cols-3 gap-3'>
          <a href='http://localhost:8000/docs' target='_blank' rel='noreferrer' className='card p-4 hover:shadow-lg transition group'>
            <div className='flex items-center gap-3'>
              <div className='w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 grid place-items-center text-white'>📘</div>
              <div><h4 className='text-sm font-semibold text-white group-hover:text-violet-700'>Swagger UI</h4><p className='text-xs text-slate-400'>Interactive API docs</p></div>
            </div>
          </a>
          <a href='http://localhost:8000/redoc' target='_blank' rel='noreferrer' className='card p-4 hover:shadow-lg transition group'>
            <div className='flex items-center gap-3'>
              <div className='w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 grid place-items-center text-white'>📖</div>
              <div><h4 className='text-sm font-semibold text-white group-hover:text-violet-700'>ReDoc</h4><p className='text-xs text-slate-400'>Structured documentation</p></div>
            </div>
          </a>
          <a href='http://localhost:8000/openapi.json' target='_blank' rel='noreferrer' className='card p-4 hover:shadow-lg transition group'>
            <div className='flex items-center gap-3'>
              <div className='w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 grid place-items-center text-white'>JSON</div>
              <div><h4 className='text-sm font-semibold text-white group-hover:text-violet-700'>OpenAPI JSON</h4><p className='text-xs text-slate-400'>Raw specification</p></div>
            </div>
          </a>
        </div>
      </div>

      {/* Search */}
      <div className='mb-4'>
        <input className='input' placeholder='Search endpoints...' value={search} onChange={function(e) { setSearch(e.target.value); }} />
      </div>

      {/* Endpoint List */}
      <div className='card p-5 mb-6'>
        <h3 className='text-sm font-semibold text-white mb-3'>API Endpoints ({totalEndpoints})</h3>
        {Object.keys(tags).length === 0 ? <p className='text-sm text-slate-500'>No endpoints found.</p> : Object.keys(tags).map(function(tag) {
          return <div key={tag} className='mb-4'>
            <p className='text-xs font-bold uppercase text-slate-400 mb-2'>{tag}</p>
            <div className='space-y-1'>
              {tags[tag].map(function(ep, i) {
                return <div key={i} className='flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-slate-900/80 cursor-pointer' onClick={function() { setSelected(ep); }}>
                  <span className={'text-[10px] font-bold px-2 py-1 rounded ' + (methodColors[ep.method] || 'bg-slate-800 text-slate-300')}>{ep.method}</span>
                  <span className='text-sm font-mono text-white flex-1'>{ep.path}</span>
                  <span className='text-xs text-slate-400 truncate hidden md:inline'>{ep.info.summary || ''}</span>
                </div>;
              })}
            </div>
          </div>;
        })}
      </div>

      {/* Endpoint Detail Modal */}
      {selected && (
        <div className='fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4' onClick={function() { setSelected(null); }}>
          <div className='bg-slate-900 text-white rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-auto' onClick={function(e) { e.stopPropagation(); }}>
            <div className='flex items-center gap-2 mb-4'>
              <span className={'text-xs font-bold px-2 py-1 rounded ' + (methodColors[selected.method] || 'bg-slate-800')}>{selected.method}</span>
              <h3 className='text-lg font-bold text-white font-mono break-all'>{selected.path}</h3>
            </div>
            {selected.info.summary && <p className='text-sm text-slate-300 mb-3'>{selected.info.summary}</p>}
            {selected.info.description && <p className='text-xs text-slate-500 mb-3'>{selected.info.description}</p>}

            {selected.info.parameters && selected.info.parameters.length > 0 && (
              <div className='mb-4'>
                <h4 className='text-xs font-semibold text-white mb-2'>Parameters</h4>
                <table className='w-full text-xs'>
                  <thead><tr className='border-b border-slate-800'><th className='text-left py-1'>Name</th><th className='text-left'>Type</th><th className='text-left'>In</th><th className='text-left'>Required</th></tr></thead>
                  <tbody>
                    {selected.info.parameters.map(function(p, i) {
                      return <tr key={i} className='border-b border-slate-800'>
                        <td className='py-1 font-mono'>{p.name}</td>
                        <td>{p.schema ? p.schema.type : '—'}</td>
                        <td>{p.in}</td>
                        <td>{p.required ? '✓' : '—'}</td>
                      </tr>;
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {selected.info.responses && (
              <div className='mb-4'>
                <h4 className='text-xs font-semibold text-white mb-2'>Responses</h4>
                <div className='space-y-1'>
                  {Object.keys(selected.info.responses).map(function(code) {
                    var resp = selected.info.responses[code];
                    return <div key={code} className='flex items-center gap-2 text-xs'>
                      <span className={'font-bold px-2 py-0.5 rounded ' + (code.startsWith('2') ? 'bg-green-100 text-green-700' : code.startsWith('4') ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700')}>{code}</span>
                      <span className='text-slate-500'>{resp.description}</span>
                    </div>;
                  })}
                </div>
              </div>
            )}

            <div className='flex gap-2 mt-4'>
              <a href={'http://localhost:8000/docs'} target='_blank' rel='noreferrer' className='btn-primary text-sm'>Try in Swagger</a>
              <button onClick={function() { setSelected(null); }} className='btn-ghost text-sm'>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Monitoring */}
      <div className='card p-5'>
        <h3 className='text-sm font-semibold text-white mb-3'>Monitoring & Diagnostics</h3>
        <div className='space-y-2'>
          <div className='flex justify-between text-sm py-2 border-b border-slate-800'><span className='text-slate-300'>Backend Connectivity</span><span className='text-green-600 font-medium'>{health ? 'Online' : 'Checking'}</span></div>
          <div className='flex justify-between text-sm py-2 border-b border-slate-800'><span className='text-slate-300'>Request Count</span><span className='text-slate-400'>Not instrumented</span></div>
          <div className='flex justify-between text-sm py-2 border-b border-slate-800'><span className='text-slate-300'>Response Latency</span><span className='text-slate-400'>Not instrumented</span></div>
          <div className='flex justify-between text-sm py-2 border-b border-slate-800'><span className='text-slate-300'>Error Rate</span><span className='text-slate-400'>Not instrumented</span></div>
          <div className='flex justify-between text-sm py-2'><span className='text-slate-300'>Uptime</span><span className='text-slate-400'>Not instrumented</span></div>
        </div>
        <p className='text-xs text-slate-400 mt-3'>Request analytics requires backend instrumentation middleware (not currently implemented).</p>
      </div>

    </div>}
    <ResearchDisclaimer />
  </div>;
}

export var M37 = GG('Plugins', '/api/modules/m37/plugins');
export var M38 = GG('Model Hub', '/api/modules/m38/model-hub');
export var M39 = GG('Citations', '/api/modules/m39/citations');
export var M40 = GG('Audit Trail', '/api/modules/m40/audit-full');

export function RecordingsList() {
  var s = useState([]); var recs = s[0]; var setR = s[1];
  var l = useState(true); var loading = l[0]; var setL = l[1];
  useEffect(function() { api.get('/api/recordings').then(function(r) { setR(r.data); setL(false); }).catch(function() { setL(false); }); }, []);
  return <div><PageHeader title='Recordings' />{loading ? <Loading /> : recs.length === 0 ? <EmptyState title='No recordings available' desc='Upload an EDF file to begin.' action={<Link to='/upload' className='btn-primary'>Upload</Link>} /> : <div className='card p-5'><table className='w-full text-xs'><thead><tr className='border-b border-slate-800'><th className='text-left py-2'>ID</th><th className='text-left'>Filename</th><th className='text-left'>Modality</th><th className='text-right'>Channels</th></tr></thead><tbody>{recs.map(function(r) { return <tr key={r.id} className='border-b border-slate-800'><td className='py-2'>{r.id}</td><td>{r.filename}</td><td><span className='px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px]'>{r.modality}</span></td><td className='text-right'>{r.n_channels}</td></tr>; })}</tbody></table></div>}<ResearchDisclaimer /></div>;
}

export function Placeholder(p) {
  return <div><PageHeader title={p.title} /><div className='card p-10 text-center'><p className='text-sm text-slate-500'>Backend endpoint is live.</p></div><ResearchDisclaimer /></div>;
}
