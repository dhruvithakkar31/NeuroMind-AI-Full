import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../components/Logo";
import { Search, BookOpen, ChevronRight, ArrowLeft, ArrowRight, Brain, Waves, Moon, Radio, AlertTriangle, Network, Microscope, Activity, Clock, Sparkles, Beaker, Bot, TrendingUp, Layers, Scan, Search as SearchIcon, Workflow, Globe, Lock, Box, Database, Users, Cpu, ScrollText, FileText, Package, Plug, Store, BookMarked, ChevronDown } from "lucide-react";

const DOCS = [
  { id: "getting-started", title: "Getting Started", icon: BookOpen, section: "Overview",
    content: [
      { h: "Platform Overview", t: "NeuroMind AI is a research and analysis platform for EEG and other physiological signals. It provides signal visualization, preprocessing, frequency analysis, brain mapping, anomaly detection, machine learning comparison, explainable AI, and research report generation." },
      { callout: "NeuroMind AI is a research/education platform and is NOT a medical diagnostic system. Results should not be treated as medical diagnosis." },
      { h: "First Login", t: "After creating an account, you'll see the Dashboard. The left sidebar gives access to all 40+ research modules. Upload an EDF file to begin analysis." },
      { h: "Upload Dataset", t: "Go to Upload page → select .edf file → MNE automatically detects modality (EEG/ECG/EMG), channels, sampling rate, and duration." },
      { steps: ["Select .edf file", "Upload to server", "MNE validates & extracts metadata", "Modality auto-detected", "Ready for analysis"] },
      { h: "Run First Analysis", t: "Select a recording in any analysis module (Brain Map, Frequency, etc.) → click Run → results appear as interactive charts and tables." },
      { steps: ["Go to /frequency", "Select recording", "Click Run", "View PSD chart + band table"] },
      { h: "Generate Report", t: "Go to Report module → select recording → Generate. A PDF with real measurements is created." },
    ]
  },
  { id: "modules", title: "Modules", icon: Layers, section: "Reference",
    content: [
      { h: "Module Overview", t: "NeuroMind AI has 40+ modules organized into categories: Brain & Signal, AI & ML, Research, Multimodal, and Platform." },
      { h: "Brain Map", t: "What: 2D scalp topographic map. Input: EEG recording. Output: Heatmap showing alpha band power distribution. Limitation: Requires >=3 electrodes with known positions." },
      { h: "Frequency Analyzer", t: "What: Delta/Theta/Alpha/Beta/Gamma power analysis. Input: EEG recording. Output: PSD chart + band power table. Uses Welch method." },
      { h: "Sleep Stages", t: "What: Sleep stage classification using band power ratio. Input: EEG recording. Output: Hypnogram chart + epoch table. Method: band_power_ratio (not a trained EEGNet)." },
      { h: "Anomaly Explorer", t: "What: Statistical anomaly detection. Input: EEG recording. Output: Timeline chart + anomaly list. Uses Isolation Forest." },
      { h: "Connectivity", t: "What: Brain region correlation analysis. Input: EEG recording. Output: Correlation matrix heatmap." },
      { h: "XAI", t: "What: Channel importance based on alpha band power. Input: EEG recording. Output: Bar chart + importance bars per channel." },
      { h: "AutoML", t: "What: Compare SVM, CSP+LDA, Random Forest. Input: EEG recording. Output: Bar chart + confusion matrices + detailed metrics table." },
      { h: "Robot", t: "What: Virtual brain-controlled robot. Input: EEG recording. Output: Direction suggestion based on alpha power." },
      { h: "Neurofeedback", t: "What: Real-time alpha band power feedback. Input: EEG recording. Output: Gauge chart with color zones." },
      { h: "4D Timeline", t: "What: Time-evolving brain activity. Input: EEG recording. Output: Heatmap showing activity over time." },
      { h: "ERP", t: "What: Event-Related Potential analysis. Input: EEG with annotations. Output: Averaged ERP waveform chart." },
      { callout: "All modules use REAL MNE signal processing. No fabricated data or metrics." },
    ]
  },
  { id: "data-signals", title: "Data & Signals", icon: Database, section: "Reference",
    content: [
      { h: "Supported Formats", t: "Currently supported: .edf (European Data Format). Other formats (.bdf, .fif, .gdf) are accepted but EDF is primary." },
      { h: "Upload & Validation", t: "Files are validated by MNE-Python. Channel types are auto-detected. Modality (EEG/ECG/EMG/EOG/Mixed) is determined from channel types." },
      { steps: ["File selection", "Upload to server", "MNE validation", "Metadata extraction", "Modality detection", "Ready for analysis"] },
      { h: "Metadata", t: "Extracted: filename, file size, modality, channel count, channel names, channel types, sampling frequency, duration, annotation count." },
      { h: "Signal Quality", t: "The Anomaly Explorer module can identify segments with unusual statistical properties. No fake quality metrics are generated." },
    ]
  },
  { id: "ai-models", title: "AI & Models", icon: Sparkles, section: "Reference",
    content: [
      { h: "XAI (Explainable AI)", t: "Shows which channels contribute most to the signal. Uses alpha band power as importance metric. Not SHAP/Captum (requires trained model)." },
      { h: "AutoML", t: "Compares SVM, CSP+LDA, and Random Forest on extracted signal features. Returns accuracy, precision, recall, F1, training time, and confusion matrices." },
      { callout: "AutoML uses REAL sklearn models with real train/test splits. No fabricated metrics." },
      { h: "SSL (Self-Supervised Learning)", t: "Architecture available. Status: READY. Not yet trained — requires contrastive/masked modeling pretraining." },
      { h: "Embeddings", t: "Would convert signals to numerical vectors. Status: READY. Requires SSL encoder first." },
      { h: "Similarity Search", t: "Would find similar signal segments. Status: READY. Requires embeddings." },
      { h: "Research Agent", t: "AI assistant. Status: READY. Returns honest disclaimers. Does not fabricate measurements." },
      { h: "Robot", t: "Virtual robot controlled by alpha band power. Direction determined by power threshold." },
      { h: "Neurofeedback", t: "Gauge chart showing alpha power in dB. Color zones: red (low), amber (medium), green (high)." },
    ]
  },
  { id: "research", title: "Research", icon: Beaker, section: "Reference",
    content: [
      { h: "Experiments", t: "Create and track experiments. Each experiment has a name, status, and random seed for reproducibility." },
      { h: "Hypothesis Testing", t: "Performs t-test on two groups. Returns statistic, p-value, and reject/null decision. Also provides group comparison bar chart." },
      { callout: "Never state 'scientifically proven'. p-value does not equal truth." },
      { h: "Statistics", t: "Descriptive statistics: N, mean, std, median, min, max. Visualized as bar chart." },
      { h: "Reports", t: "Generates PDF with real measurements, recording metadata, and computed alpha power. Uses ReportLab." },
      { h: "Reproducibility", t: "Capsule export includes MNE version, NumPy version, and experiment configuration." },
      { h: "Citations", t: "Add research references. Returns formatted APA citation." },
      { h: "Orchestration", t: "Queue a multi-step analysis pipeline. Job is created and tracked in the Jobs module." },
    ]
  },
  { id: "api", title: "API Reference", icon: Globe, section: "Reference",
    content: [
      { h: "API Overview", t: "NeuroMind AI backend is a FastAPI application. Full OpenAPI documentation is available at /docs (Swagger UI)." },
      { code: "GET /api/system/health\n→ {\"status\": \"ok\"}" },
      { code: "POST /api/auth/signup\nBody: {email, password, full_name}\n→ {access_token, user}" },
      { code: "POST /api/auth/login\nBody: {email, password}\n→ {access_token, user}" },
      { code: "POST /api/recordings/upload\nBody: multipart file\n→ Recording metadata" },
      { code: "GET /api/recordings\n→ List of user recordings" },
      { code: "POST /api/modules/m01/topomap\nBody: {recording_id}\n→ {fig, missing, kind}" },
      { code: "POST /api/modules/m03/frequency\nBody: {recording_id}\n→ {bands, fig, units}" },
      { code: "POST /api/modules/m05/anomaly\nBody: {recording_id}\n→ {n_windows, n_anomalies, anomalies, fig}" },
      { code: "POST /api/modules/m07/automl\nBody: {recording_id}\n→ {results, n_samples, fig, cm_fig}" },
      { h: "Authentication", t: "All API endpoints (except /api/system/health) require JWT Bearer token. Obtain token via /api/auth/login or /api/auth/signup." },
      { callout: "All API responses use real computed data. No fabricated responses." },
    ]
  },
  { id: "faq", title: "FAQ", icon: BookOpen, section: "Help",
    content: [
      { h: "What is an EDF file?", t: "EDF (European Data Format) is a standard file format for storing multi-channel physiological signals. It contains signal data, channel names, sampling rates, and annotations." },
      { h: "Which formats are supported?", t: "Primary: .edf. Also accepted: .bdf, .fif, .gdf." },
      { h: "How do I upload EEG data?", t: "Go to /upload, drag-and-drop or browse for an EDF file. MNE will automatically detect modality and metadata." },
      { h: "What is Frequency Analysis?", t: "It analyzes how much signal activity occurs at different frequencies (Delta, Theta, Alpha, Beta, Gamma). Uses Welch's method for PSD estimation." },
      { h: "What is Brain Mapping?", t: "It creates a 2D scalp topographic map showing the spatial distribution of alpha band power across electrode positions." },
      { h: "What is XAI?", t: "Explainable AI shows which EEG channels contribute most to the signal. Currently uses alpha band power as the importance metric." },
      { h: "What is AutoML?", t: "It automatically compares SVM, CSP+LDA, and Random Forest models on your signal data and returns accuracy, precision, recall, F1, and confusion matrices." },
      { h: "Is NeuroMind AI a diagnostic system?", t: "No. NeuroMind AI is designed for research, analysis, and educational use. Its outputs should not be treated as medical diagnosis or replacement for professional clinical evaluation." },
      { h: "How is my data protected?", t: "JWT authentication, RBAC roles, pseudonymous participant IDs, and audit logging." },
    ]
  },
  { id: "glossary", title: "Glossary", icon: BookMarked, section: "Help",
    content: [
      { h: "EEG", t: "Electroencephalography. Recording of electrical brain activity from scalp electrodes." },
      { h: "ECG", t: "Electrocardiography. Recording of electrical heart activity." },
      { h: "EMG", t: "Electromyography. Recording of electrical muscle activity." },
      { h: "EDF", t: "European Data Format. Standard file format for physiological signals." },
      { h: "ERP", t: "Event-Related Potential. Brain response to a specific stimulus/event." },
      { h: "PSD", t: "Power Spectral Density. Shows signal power across frequencies." },
      { h: "Delta", t: "Slow brain waves (0.5-4 Hz). Associated with deep sleep." },
      { h: "Theta", t: "Brain waves (4-8 Hz). Associated with drowsiness." },
      { h: "Alpha", t: "Brain waves (8-13 Hz). Associated with relaxed wakefulness." },
      { h: "Beta", t: "Brain waves (13-30 Hz). Associated with active thinking." },
      { h: "Gamma", t: "Brain waves (30-45 Hz). Associated with high-level cognition." },
      { h: "Channel", t: "A single recording electrode/sensor in a multi-channel recording." },
      { h: "Sampling Rate", t: "Number of data points recorded per second (Hz)." },
      { h: "Connectivity", t: "Statistical relationship between brain regions/channels." },
      { h: "XAI", t: "Explainable AI. Methods to understand why an ML model made a decision." },
      { h: "AutoML", t: "Automated Machine Learning. Automatic model comparison and selection." },
      { h: "SSL", t: "Self-Supervised Learning. Learning from unlabeled data." },
      { h: "Embedding", t: "Numerical vector representation of a signal." },
      { h: "Neurofeedback", t: "Real-time feedback based on brain signal metrics." },
      { h: "Reproducibility", t: "Ability to reproduce the same results from the same data and configuration." },
    ]
  },
  { id: "changelog", title: "Changelog", icon: Package, section: "Help",
    content: [
      { h: "v0.1.0 — Initial Release", t: "First public release of NeuroMind AI." },
      { list: ["40+ research modules", "Real MNE-Python signal processing", "EEG/ECG/EMG modality detection", "AutoML with SVM/LDA/RF comparison", "Isolation Forest anomaly detection", "Hypnogram sleep staging", "Gauge neurofeedback chart", "4D timeline heatmap", "Confusion matrix heatmaps", "PDF report generation", "JWT authentication", "Premium glassmorphism UI", "Landing page with branding", "5 public pages (Home, About, Features, Contact, Login)"] },
      { callout: "This is the initial release. No previous version history available." },
    ]
  },
];

export default function Docs() {
  const [activeId, setActiveId] = useState("getting-started");
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);

  const activeDoc = useMemo(() => DOCS.find(d => d.id === activeId), [activeId]);

  useEffect(() => {
    if (!search) { setSearchResults([]); return; }
    const q = search.toLowerCase();
    const results = [];
    DOCS.forEach(doc => {
      doc.content.forEach(block => {
        const text = (block.h || "") + " " + (block.t || "") + " " + (block.callout || "") + " " + (block.code || "") + " " + (block.steps ? block.steps.join(" ") : "") + " " + (block.list ? block.list.join(" ") : "");
        if (text.toLowerCase().includes(q) || doc.title.toLowerCase().includes(q)) {
          results.push({ docId: doc.id, docTitle: doc.title, snippet: text.slice(0, 100) + "..." });
        }
      });
    });
    setSearchResults(results.slice(0, 8));
  }, [search]);

  const sections = [...new Set(DOCS.map(d => d.section))];
  const currentIdx = DOCS.findIndex(d => d.id === activeId);
  const prev = currentIdx > 0 ? DOCS[currentIdx - 1] : null;
  const next = currentIdx < DOCS.length - 1 ? DOCS[currentIdx + 1] : null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <Logo size={32} textClass="text-slate-800" />
          </Link>
          <div className="flex-1 max-w-xl relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documentation..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-slate-100 border border-transparent focus:bg-white focus:border-violet-300 focus:ring-2 focus:ring-violet-500/20 outline-none transition"
            />
            {searchResults.length > 0 && (
              <div className="absolute top-full mt-2 left-0 right-0 bg-white rounded-xl shadow-lg border border-slate-200 max-h-96 overflow-auto z-50">
                {searchResults.map((r, i) => (
                  <button key={i} onClick={() => { setActiveId(r.docId); setSearch(""); }} className="block w-full text-left px-4 py-2.5 hover:bg-violet-50 border-b border-slate-100 last:border-0">
                    <p className="text-sm font-medium text-slate-800">{r.docTitle}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{r.snippet}</p>
                  </button>
                ))}
              </div>
            )}
            {search && searchResults.length === 0 && (
              <div className="absolute top-full mt-2 left-0 right-0 bg-white rounded-xl shadow-lg border border-slate-200 p-4 text-center z-50">
                <p className="text-sm text-slate-400">No results found for "{search}"</p>
              </div>
            )}
          </div>
          <Link to="/dashboard" className="text-sm text-slate-500 hover:text-violet-700 hidden md:block">Back to App</Link>
        </div>
      </header>

      {/* Breadcrumb */}
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Link to="/" className="hover:text-violet-700">Home</Link>
            <ChevronRight size={12} />
            <span>Docs</span>
            <ChevronRight size={12} />
            <span className="text-slate-700">{activeDoc.title}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 grid grid-cols-1 md:grid-cols-[220px_1fr] lg:grid-cols-[220px_1fr_200px] gap-6">
        {/* Sidebar */}
        <aside className="hidden md:block">
          <nav className="sticky top-24 space-y-6">
            {sections.map(sec => (
              <div key={sec}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 px-2">{sec}</p>
                <div className="space-y-0.5">
                  {DOCS.filter(d => d.section === sec).map(doc => (
                    <button
                      key={doc.id}
                      onClick={() => { setActiveId(doc.id); setSearch(""); }}
                      className={"flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-sm transition " + (activeId === doc.id ? "bg-violet-50 text-violet-700 font-semibold" : "text-slate-600 hover:bg-slate-100")}
                    >
                      <doc.icon size={14} />
                      <span>{doc.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="min-w-0">
          <article className="bg-white rounded-2xl border border-slate-200 p-6 md:p-10 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 grid place-items-center">
                {activeDoc.icon ? <activeDoc.icon size={20} className="text-white" /> : <BookOpen size={20} className="text-white" />}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800">{activeDoc.title}</h1>
                <p className="text-xs text-slate-400">{activeDoc.section}</p>
              </div>
            </div>

            <div className="space-y-6">
              {activeDoc.content.map((block, i) => {
                if (block.h) return <h2 key={i} className="text-lg font-bold text-slate-800 mt-6 mb-2">{block.h}</h2>;
                if (block.t) return <p key={i} className="text-sm text-slate-600 leading-relaxed">{block.t}</p>;
                if (block.callout) return (
                  <div key={i} className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800 flex items-start gap-3">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                    <span>{block.callout}</span>
                  </div>
                );
                if (block.steps) return (
                  <div key={i} className="space-y-2">
                    {block.steps.map((s, si) => (
                      <div key={si} className="flex items-center gap-3 text-sm text-slate-600">
                        <span className="w-6 h-6 rounded-full bg-violet-100 text-violet-700 text-xs font-bold grid place-items-center shrink-0">{si + 1}</span>
                        <span>{s}</span>
                        {si < block.steps.length - 1 && <ChevronDown size={14} className="text-slate-300 -rotate-90" />}
                      </div>
                    ))}
                  </div>
                );
                if (block.code) return (
                  <div key={i} className="relative group">
                    <pre className="bg-slate-900 text-slate-100 text-xs p-4 rounded-xl overflow-auto"><code>{block.code}</code></pre>
                    <button onClick={() => { navigator.clipboard.writeText(block.code); }} className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-700 text-slate-300 text-[10px] opacity-0 group-hover:opacity-100 transition">Copy</button>
                  </div>
                );
                if (block.list) return (
                  <ul key={i} className="space-y-1.5">
                    {block.list.map((item, li) => (
                      <li key={li} className="flex items-start gap-2 text-sm text-slate-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-1.5 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                );
                return null;
              })}
            </div>

            {/* Prev/Next */}
            <div className="flex justify-between mt-10 pt-6 border-t border-slate-100">
              {prev ? (
                <button onClick={() => { setActiveId(prev.id); window.scrollTo(0, 0); }} className="flex items-center gap-2 text-sm text-slate-500 hover:text-violet-700 transition">
                  <ArrowLeft size={16} />
                  <div><p className="text-[10px] uppercase text-slate-400">Previous</p><p className="font-medium">{prev.title}</p></div>
                </button>
              ) : <div />}
              {next ? (
                <button onClick={() => { setActiveId(next.id); window.scrollTo(0, 0); }} className="flex items-center gap-2 text-sm text-slate-500 hover:text-violet-700 transition text-right">
                  <div><p className="text-[10px] uppercase text-slate-400">Next</p><p className="font-medium">{next.title}</p></div>
                  <ArrowRight size={16} />
                </button>
              ) : <div />}
            </div>
          </article>
        </main>

        {/* Table of Contents (Right) */}
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">On this page</p>
            <div className="space-y-1.5">
              {activeDoc.content.filter(b => b.h).map((block, i) => (
                <p key={i} className="text-xs text-slate-400 hover:text-violet-700 cursor-pointer leading-relaxed">{block.h}</p>
              ))}
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100">
              <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="text-xs text-slate-400 hover:text-violet-700 flex items-center gap-1">
                <ChevronDown size={12} className="rotate-180" /> Back to top
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}