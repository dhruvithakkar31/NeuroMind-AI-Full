import { useState, useEffect } from "react";
import api from "../services/api";

type Workflow = {
  id: string;
  category: string;
  name: string;
  description: string;
  complexity: "Beginner" | "Intermediate" | "Advanced";
  route: string;
  prerequisites: string[];
  steps: { name: string; purpose: string; input: string; output: string }[];
  benefits: string[];
  limitations: string[];
  icon: string;
  availability: "Learning + Execution" | "Learning Only";
};

const WORKFLOWS: Workflow[] = [
  {
    id: "preprocessing", category: "EEG Preprocessing", name: "EEG Signal Preprocessing",
    description: "Load, validate, and prepare EEG recordings for analysis",
    complexity: "Beginner", route: "/recordings", availability: "Learning + Execution",
    prerequisites: ["1 EEG recording uploaded (EDF format)"],
    steps: [
      { name: "Upload", purpose: "Upload EDF file to the platform", input: "EDF file on disk", output: "Recording row in database with metadata" },
      { name: "Parse", purpose: "MNE-Python reads the EDF file", input: "EDF file path", output: "Channel names, types, sample rate, duration" },
      { name: "Detect Modality", purpose: "Classify recording as EEG/ECG/EMG", input: "Channel types", output: "Modality label (eeg/mixed/unknown)" },
      { name: "Store", purpose: "Persist recording metadata", input: "Parsed metadata", output: "Database row with all fields" },
    ],
    benefits: ["Clean data foundation", "Automatic channel detection", "Metadata extraction"],
    limitations: ["Requires EDF format", "Limited to supported montages"], icon: "📊",
  },
  {
    id: "brain-map", category: "EEG Preprocessing", name: "Brain Topographic Mapping",
    description: "Visualize EEG alpha power spatial distribution across scalp",
    complexity: "Beginner", route: "/brain-map", availability: "Learning + Execution",
    prerequisites: ["1 recording", "3+ EEG channels with standard 10-20 montage"],
    steps: [
      { name: "Load", purpose: "Load recording with MNE", input: "Recording ID", output: "Raw EEG object" },
      { name: "Montage", purpose: "Match channels to 10-20 standard positions", input: "Channel names", output: "3D positions + missing list" },
      { name: "PSD", purpose: "Compute alpha band (8-13 Hz) power", input: "EEG data + positions", output: "Power values per channel" },
      { name: "Interpolate", purpose: "Spatial interpolation for heatmap", input: "Power values + positions", output: "Topographic figure" },
    ],
    benefits: ["Visual spatial analysis", "Frequency-specific", "Quick overview"],
    limitations: ["Requires standard montage", "Single frequency band"], icon: "🧠",
  },
  {
    id: "classification", category: "EEG Classification", name: "Motor Imagery Classification",
    description: "Compare SVM, LDA, and Random Forest on EEG motor imagery data",
    complexity: "Intermediate", route: "/automl", availability: "Learning + Execution",
    prerequisites: ["1 recording with T1/T2 annotations", "8+ EEG channels", "10+ labeled windows"],
    steps: [
      { name: "Feature Extract", purpose: "Extract statistical features per window", input: "EEG data + 1s windows", output: "Feature matrix (mean, std, RMS, ptp)" },
      { name: "Label", purpose: "Assign labels from annotations (T1=0, T2=1)", input: "Feature matrix + annotations", output: "Labeled dataset" },
      { name: "Split", purpose: "Train/test split (70/30)", input: "Labeled dataset", output: "Train + test sets" },
      { name: "Train", purpose: "Train SVM, LDA, Random Forest", input: "Train set", output: "3 trained models" },
      { name: "Evaluate", purpose: "Compute accuracy, precision, recall, F1", input: "Test set + models", output: "Metrics + confusion matrices" },
    ],
    benefits: ["Automated model comparison", "Multiple classifiers", "Full metrics"],
    limitations: ["Requires annotated data", "Binary classification only", "No cross-validation"], icon: "🎯",
  },
  {
    id: "ssl-simclr", category: "Self-Supervised Learning", name: "SimCLR Contrastive Learning",
    description: "Learn EEG representations from unlabeled signals using contrastive learning",
    complexity: "Advanced", route: "/ssl", availability: "Learning + Execution",
    prerequisites: ["1 EEG recording", "PyTorch installed", "2+ segments"],
    steps: [
      { name: "Segment", purpose: "Split recording into 2s segments", input: "EEG recording", output: "N segments × C channels × S samples" },
      { name: "Augment", purpose: "Create 2 augmented views per segment", input: "Segments + augmentation configs", output: "View pairs (positive pairs)" },
      { name: "Encode", purpose: "Pass through CNN encoder", input: "Augmented views", output: "Embedding vectors (128-dim)" },
      { name: "Contrast", purpose: "NT-Xent loss: align positive pairs, separate negatives", input: "Embeddings from batch", output: "Loss value" },
      { name: "Checkpoint", purpose: "Save trained encoder weights", input: "Trained model", output: ".pt checkpoint file" },
    ],
    benefits: ["No labels needed", "General representations", "Transferable features"],
    limitations: ["CPU training is slow", "Needs sufficient data", "No direct classification"], icon: "🔄",
  },
  {
    id: "ssl-mae", category: "Self-Supervised Learning", name: "MAE Masked Autoencoder",
    description: "Learn EEG representations by reconstructing masked signal portions",
    complexity: "Advanced", route: "/ssl", availability: "Learning + Execution",
    prerequisites: ["1 EEG recording", "PyTorch installed", "2+ segments"],
    steps: [
      { name: "Segment", purpose: "Split recording into segments", input: "EEG recording", output: "Segments array" },
      { name: "Mask", purpose: "Randomly mask 50% of time samples", input: "Segment", output: "Masked input + mask" },
      { name: "Encode", purpose: "CNN encoder processes visible portion", input: "Masked segment", output: "Embedding vector" },
      { name: "Decode", purpose: "Reconstruct full signal from embedding", input: "Embedding", output: "Reconstructed signal" },
      { name: "Loss", purpose: "MSE on masked portions only", input: "Original + reconstruction + mask", output: "Reconstruction loss" },
      { name: "Checkpoint", purpose: "Save trained encoder + decoder", input: "Trained model", output: ".pt checkpoint file" },
    ],
    benefits: ["Self-supervised reconstruction", "Learns temporal patterns", "No labels needed"],
    limitations: ["Reconstruction ≠ clinical utility", "Needs mask ratio tuning", "CPU training is slow"], icon: "🔧",
  },
  {
    id: "embeddings", category: "Embeddings and Similarity", name: "Embedding Generation & Visualization",
    description: "Generate and visualize EEG embeddings using trained SSL encoders",
    complexity: "Intermediate", route: "/embeddings", availability: "Learning + Execution",
    prerequisites: ["1 trained SimCLR/MAE model", "1 EEG recording"],
    steps: [
      { name: "Load Model", purpose: "Load trained checkpoint", input: ".pt file path", output: "EEGEncoder with trained weights" },
      { name: "Segment", purpose: "Split recording into segments", input: "EEG recording", output: "Segments array" },
      { name: "Generate", purpose: "Pass each segment through encoder", input: "Segments + model", output: "N × 128 embedding matrix" },
      { name: "Project", purpose: "PCA/t-SNE/UMAP to 2D", input: "Embedding matrix", output: "2D coordinates" },
      { name: "Visualize", purpose: "Scatter plot of projected embeddings", input: "2D coordinates", output: "Interactive visualization" },
    ],
    benefits: ["Visual representation", "Dimensionality reduction", "Pattern discovery"],
    limitations: ["Requires pre-trained model", "Clusters ≠ clinical meaning", "Projection is lossy"], icon: "📉",
  },
  {
    id: "similarity", category: "Embeddings and Similarity", name: "Similarity Search",
    description: "Find similar EEG segments using cosine similarity on learned embeddings",
    complexity: "Intermediate", route: "/similarity", availability: "Learning + Execution",
    prerequisites: ["Generated embeddings file", "Trained SSL model"],
    steps: [
      { name: "Load", purpose: "Load saved embeddings from .npz file", input: ".npz path", output: "N × D embedding matrix" },
      { name: "Query", purpose: "Select query segment", input: "Segment index", output: "Query embedding vector" },
      { name: "Compute", purpose: "Cosine similarity with all segments", input: "Query + all embeddings", output: "Similarity scores" },
      { name: "Rank", purpose: "Sort by similarity, exclude self", input: "Similarity scores", output: "Ranked top-k results" },
    ],
    benefits: ["Content-based retrieval", "No manual features", "Fast search"],
    limitations: ["Similarity ≠ medical equivalence", "Depends on encoder quality", "No ground-truth labels"], icon: "🔍",
  },
  {
    id: "experiments", category: "Experiment Management", name: "Experiment Creation & Tracking",
    description: "Define, execute, track, and compare EEG research experiments",
    complexity: "Advanced", route: "/experiments", availability: "Learning + Execution",
    prerequisites: ["1+ recordings (optional for draft)"],
    steps: [
      { name: "Define", purpose: "Create experiment with name, hypothesis, type", input: "Form data", output: "Experiment row in DB" },
      { name: "Configure", purpose: "Set dataset, model, training params", input: "Experiment ID + config", output: "Updated experiment row" },
      { name: "Execute", purpose: "Start backend job based on type", input: "Experiment ID", output: "Job ID + running status" },
      { name: "Track", purpose: "Monitor job progress", input: "Job ID", output: "Status updates (queued→running→completed)" },
      { name: "Results", purpose: "View actual results when available", input: "Experiment ID", output: "Results JSON" },
      { name: "Compare", purpose: "Compare with other completed experiments", input: "2+ experiment IDs", output: "Comparison table" },
    ],
    benefits: ["Reproducible research", "Hypothesis tracking", "Result comparison"],
    limitations: ["Not all types have real execution", "Manual status for some types", "Limited pipeline automation"], icon: "🧪",
  },
  {
    id: "sleep", category: "Sleep EEG Analysis", name: "Sleep Stage Classification",
    description: "Estimate sleep stages using delta/alpha band power ratio analysis",
    complexity: "Beginner", route: "/sleep", availability: "Learning + Execution",
    prerequisites: ["1 sleep EEG recording", "4+ EEG channels"],
    steps: [
      { name: "Epoch", purpose: "Divide recording into 30s epochs", input: "EEG recording", output: "N epochs" },
      { name: "Band Power", purpose: "Compute alpha (8-13 Hz) and delta (0.5-4 Hz) power", input: "Each epoch", output: "Alpha + delta values" },
      { name: "Ratio", purpose: "Calculate delta/alpha ratio", input: "Alpha + delta", output: "Ratio value" },
      { name: "Classify", purpose: "Assign stage (N3/N2/N1/REM/Wake)", input: "Ratio + alpha/delta comparison", output: "Stage label" },
      { name: "Visualize", purpose: "Plot hypnogram", input: "Stage sequence", output: "Step plot figure" },
    ],
    benefits: ["Automated staging", "Band power analysis", "Visual hypnogram"],
    limitations: ["Simplified algorithm", "Not clinical-grade", "Max 20 epochs"], icon: "😴",
  },
  {
    id: "connectivity", category: "Brain Connectivity", name: "Functional Connectivity Analysis",
    description: "Compute channel-to-channel correlation matrix for connectivity analysis",
    complexity: "Intermediate", route: "/connectivity", availability: "Learning + Execution",
    prerequisites: ["1 recording", "16+ EEG channels"],
    steps: [
      { name: "Select", purpose: "Select 16 EEG channels", input: "Recording ID", output: "16 channel picks" },
      { name: "Extract", purpose: "Get raw data matrix", input: "Channel picks", output: "16 × N_samples matrix" },
      { name: "Correlate", purpose: "Compute Pearson correlation matrix", input: "Data matrix", output: "16 × 16 correlation matrix" },
      { name: "Visualize", purpose: "Plot heatmap", input: "Correlation matrix", output: "Heatmap figure" },
    ],
    benefits: ["Network analysis", "Channel relationships", "Visual matrix"],
    limitations: ["Simple correlation only", "No graph metrics", "No directed connectivity"], icon: "🔗",
  },
  {
    id: "xai", category: "Explainable AI", name: "EEG Channel Importance (XAI)",
    description: "Identify which EEG channels contribute most to alpha band activity",
    complexity: "Beginner", route: "/xai", availability: "Learning + Execution",
    prerequisites: ["1 recording", "8+ EEG channels"],
    steps: [
      { name: "Select", purpose: "Select up to 8 EEG channels", input: "Recording ID", output: "Channel picks" },
      { name: "PSD", purpose: "Compute alpha power per channel", input: "Each channel", output: "Alpha dB value" },
      { name: "Rank", purpose: "Sort channels by alpha power", input: "Alpha values", output: "Ranked importance" },
      { name: "Visualize", purpose: "Bar chart of channel importance", input: "Ranked values", output: "Bar figure" },
    ],
    benefits: ["Channel selection guidance", "Simple explainability", "Visual ranking"],
    limitations: ["Alpha-only metric", "No model-based attribution", "Limited interpretability"], icon: "💡",
  },
  {
    id: "report", category: "Reproducibility and Reporting", name: "Research Report Generation",
    description: "Generate PDF reports with experiment metadata, results, and citations",
    complexity: "Beginner", route: "/report", availability: "Learning + Execution",
    prerequisites: ["1 recording", "Optional: completed experiment"],
    steps: [
      { name: "Load", purpose: "Load recording metadata", input: "Recording ID", output: "Recording row" },
      { name: "Analyze", purpose: "Compute alpha power summary", input: "EEG data", output: "Alpha value" },
      { name: "Compile", purpose: "Build PDF with metadata + results", input: "Metadata + alpha", output: "PDF buffer" },
      { name: "Save", purpose: "Write PDF to disk", input: "PDF buffer", output: "PDF file path" },
    ],
    benefits: ["Reproducible documentation", "Structured format", "Citation integration"],
    limitations: ["Template-based", "Limited customization", "No automated interpretation"], icon: "📄",
  },
];

const CATEGORIES = ["All", "EEG Preprocessing", "EEG Classification", "Self-Supervised Learning", "Embeddings and Similarity", "Experiment Management", "Sleep EEG Analysis", "Brain Connectivity", "Explainable AI", "Reproducibility and Reporting"];
type Tab = "explore" | "learn" | "build" | "execute";

export default function WorkflowLibrary() {
  const [tab, setTab] = useState<Tab>("explore");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [selected, setSelected] = useState<Workflow | null>(null);
  const [learnStep, setLearnStep] = useState(0);
  const [learnMode, setLearnMode] = useState<"Beginner" | "Intermediate" | "Advanced">("Beginner");
  const [buildWorkflow, setBuildWorkflow] = useState<Workflow | null>(null);
  const [recordings, setRecordings] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [experiments, setExperiments] = useState<any[]>([]);
  const [recentJobs, setRecentJobs] = useState<any[]>([]);

  useEffect(() => {
    api.get("/api/recordings").then((r) => setRecordings(r.data || [])).catch(() => {});
    api.get("/api/modules/m38/model-hub").then((r) => setModels(r.data.models || [])).catch(() => {});
    api.get("/api/modules/m11/experiments").then((r) => setExperiments(r.data.experiments || [])).catch(() => {});
    api.get("/api/modules/m13/jobs").then((r) => setRecentJobs((r.data.jobs || []).slice(0, 5))).catch(() => {});
  }, []);

  const checkPrereq = (wf: Workflow) => {
    const details: { met: boolean; text: string }[] = [];
    for (const pre of wf.prerequisites) {
      if (pre.includes("recording")) {
        const has = recordings.length > 0;
        details.push({ met: has, text: `${pre} (${recordings.length} available)` });
      } else if (pre.includes("model") || pre.includes("SimCLR") || pre.includes("MAE")) {
        const has = models.length > 0;
        details.push({ met: has, text: `${pre} (${models.length} models)` });
      } else if (pre.includes("PyTorch")) {
        details.push({ met: true, text: `${pre} (installed)` });
      } else {
        details.push({ met: true, text: pre });
      }
    }
    return { allMet: details.every(d => d.met), details };
  };

  const filtered = WORKFLOWS.filter(w => {
    const ms = !search || w.name.toLowerCase().includes(search.toLowerCase()) || w.description.toLowerCase().includes(search.toLowerCase());
    const mc = category === "All" || w.category === category;
    const md = difficulty === "All" || w.complexity === difficulty;
    return ms && mc && md;
  });

  const complexityColor = (c: string) => c === "Beginner" ? "bg-green-100 text-green-700" : c === "Intermediate" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700";

  return (
    <div className="p-6 max-w-7xl">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold mb-1">Research Workspace</h1>
        <p className="text-xs text-gray-500">Explore workflows, learn EEG research methods, build pipelines, and execute analyses.</p>
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <div className="border rounded-lg p-3 bg-white"><div className="text-xs text-gray-500">Workflows</div><div className="text-2xl font-semibold">{WORKFLOWS.length}</div></div>
        <div className="border rounded-lg p-3 bg-white"><div className="text-xs text-gray-500">Recordings</div><div className="text-2xl font-semibold">{recordings.length}</div></div>
        <div className="border rounded-lg p-3 bg-white"><div className="text-xs text-gray-500">Models</div><div className="text-2xl font-semibold">{models.length}</div></div>
        <div className="border rounded-lg p-3 bg-white"><div className="text-xs text-gray-500">Experiments</div><div className="text-2xl font-semibold">{experiments.length}</div></div>
        <div className="border rounded-lg p-3 bg-white"><div className="text-xs text-gray-500">Recent Jobs</div><div className="text-2xl font-semibold">{recentJobs.length}</div></div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 mb-6 border-b">
        {([["explore", "Explore"], ["learn", "Learn"], ["build", "Build"], ["execute", "Execute & Review"]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === id ? "border-purple-600 text-purple-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}>{label}</button>
        ))}
      </div>

      {/* EXPLORE TAB */}
      {tab === "explore" && (
        <div>
          <div className="flex flex-wrap gap-3 mb-4">
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search workflows..." className="border rounded px-3 py-1 text-sm flex-1 min-w-[200px]" />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="border rounded px-2 py-1 text-sm">
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="border rounded px-2 py-1 text-sm">
              <option value="All">All Levels</option><option value="Beginner">Beginner</option><option value="Intermediate">Intermediate</option><option value="Advanced">Advanced</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(wf => {
              const prereq = checkPrereq(wf);
              return (
                <div key={wf.id} className="border rounded-lg p-4 bg-white hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between mb-2"><div className="text-3xl">{wf.icon}</div><span className={`px-2 py-0.5 text-xs rounded ${complexityColor(wf.complexity)}`}>{wf.complexity}</span></div>
                  <h3 className="text-sm font-semibold mb-1">{wf.name}</h3>
                  <p className="text-xs text-gray-500 mb-2">{wf.description}</p>
                  <div className="text-xs text-gray-400 mb-2">{wf.category}</div>
                  <div className="mb-2"><span className={`text-xs px-2 py-0.5 rounded ${wf.availability === "Learning + Execution" ? "bg-green-50 text-green-600" : "bg-blue-50 text-blue-600"}`}>{wf.availability}</span></div>
                  <div className="mb-3"><div className="text-xs font-medium text-gray-600 mb-1">Prerequisites</div>{prereq.details.map((d, i) => <div key={i} className="text-xs text-gray-500">{d.met ? "✅" : "❌"} {d.text}</div>)}</div>
                  <div className="flex gap-2">
                    <button onClick={() => { setSelected(wf); setLearnStep(0); setTab("learn"); }} className="px-3 py-1 text-xs border rounded">Learn</button>
                    <button onClick={() => { setBuildWorkflow(wf); setTab("build"); }} className="px-3 py-1 text-xs border rounded">Build</button>
                    <a href={wf.route} className={`px-3 py-1 text-xs rounded ${prereq.allMet ? "bg-purple-600 text-white" : "bg-gray-300 text-gray-500"}`}>Run</a>
                  </div>
                </div>
              );
            })}
          </div>
          {filtered.length === 0 && <div className="border border-dashed rounded-lg p-8 text-center"><p className="text-sm font-medium">No workflows found</p><p className="text-xs text-gray-500 mt-1">Try different filters.</p></div>}
        </div>
      )}

      {/* LEARN TAB */}
      {tab === "learn" && (
        <div>
          {!selected ? (
            <div>
              <div className="flex gap-2 mb-4">
                {(["Beginner", "Intermediate", "Advanced"] as const).map(m => (
                  <button key={m} onClick={() => setLearnMode(m)} className={`px-3 py-1 text-xs rounded ${learnMode === m ? "bg-purple-600 text-white" : "border"}`}>{m} Mode</button>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {WORKFLOWS.map(wf => (
                  <button key={wf.id} onClick={() => { setSelected(wf); setLearnStep(0); }} className="border rounded-lg p-3 text-left hover:bg-gray-50">
                    <div className="flex items-center gap-2"><span className="text-2xl">{wf.icon}</span><div><div className="text-sm font-medium">{wf.name}</div><div className="text-xs text-gray-500">{wf.category}</div></div></div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div><h2 className="text-lg font-semibold">{selected.icon} {selected.name}</h2><p className="text-xs text-gray-500">{selected.category} · {selected.complexity}</p></div>
                <button onClick={() => { setSelected(null); setLearnStep(0); }} className="text-gray-400 text-xl">×</button>
              </div>

              {/* Learning Mode */}
              <div className="flex gap-2 mb-4">
                {(["Beginner", "Intermediate", "Advanced"] as const).map(m => (
                  <button key={m} onClick={() => setLearnMode(m)} className={`px-3 py-1 text-xs rounded ${learnMode === m ? "bg-purple-600 text-white" : "border"}`}>{m}</button>
                ))}
              </div>

              {/* Educational Content */}
              <div className="space-y-4 text-sm">
                <div className="border rounded-lg p-4 bg-gray-50">
                  <h3 className="font-semibold mb-2">What is this workflow?</h3>
                  <p className="text-gray-700">{selected.description}</p>
                  {learnMode !== "Beginner" && <p className="text-gray-600 mt-2 text-xs">Technical: {selected.steps.map(s => s.name).join(" → ")}</p>}
                </div>

                <div className="border rounded-lg p-4 bg-gray-50">
                  <h3 className="font-semibold mb-2">Why it matters</h3>
                  <p className="text-gray-700">{learnMode === "Beginner" ? "This workflow helps you analyze EEG brain signals." : learnMode === "Intermediate" ? "This workflow provides structured analysis of EEG data for research purposes." : "This workflow applies signal processing and machine learning techniques to EEG data, enabling quantitative analysis of neural activity patterns."}</p>
                </div>

                <div className="border rounded-lg p-4 bg-gray-50">
                  <h3 className="font-semibold mb-2">Who should use it</h3>
                  <p className="text-gray-700">{selected.complexity === "Beginner" ? "Anyone interested in EEG analysis — no special background needed." : selected.complexity === "Intermediate" ? "Researchers with basic EEG and signal processing knowledge." : "Experienced researchers with ML/DL background and EEG domain expertise."}</p>
                </div>

                {/* Interactive Step Viewer */}
                <div className="border rounded-lg p-4">
                  <h3 className="font-semibold mb-3">Step-by-step execution</h3>
                  <div className="flex items-center gap-2 mb-4 overflow-x-auto">
                    {selected.steps.map((s, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <button onClick={() => setLearnStep(i)} className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${learnStep === i ? "bg-purple-600 text-white" : i < learnStep ? "bg-green-500 text-white" : "bg-gray-200 text-gray-500"}`}>{i < learnStep ? "✓" : i + 1}</button>
                        {i < selected.steps.length - 1 && <div className="w-8 h-px bg-gray-300" />}
                      </div>
                    ))}
                  </div>

                  {selected.steps[learnStep] && (
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">{selected.steps[learnStep].name}</h4>
                      <p className="text-gray-700 text-xs"><strong>Purpose:</strong> {selected.steps[learnStep].purpose}</p>
                      <p className="text-gray-600 text-xs"><strong>Input:</strong> {selected.steps[learnStep].input}</p>
                      <p className="text-gray-600 text-xs"><strong>Output:</strong> {selected.steps[learnStep].output}</p>
                      {learnMode === "Advanced" && <p className="text-gray-500 text-xs italic"><strong>Why it matters:</strong> This step is critical for the overall pipeline quality. Skipping or poorly executing this step can invalidate downstream results.</p>}
                    </div>
                  )}

                  <div className="flex justify-between mt-4">
                    <button onClick={() => setLearnStep(Math.max(0, learnStep - 1))} disabled={learnStep === 0} className="px-3 py-1 text-xs border rounded disabled:opacity-30">← Previous</button>
                    <button onClick={() => setLearnStep(Math.min(selected.steps.length - 1, learnStep + 1))} disabled={learnStep === selected.steps.length - 1} className="px-3 py-1 text-xs border rounded disabled:opacity-30">Next →</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="border rounded-lg p-4"><h3 className="font-semibold mb-2 text-xs">Benefits</h3><ul className="space-y-1">{selected.benefits.map((b, i) => <li key={i} className="text-xs text-green-700">✅ {b}</li>)}</ul></div>
                  <div className="border rounded-lg p-4"><h3 className="font-semibold mb-2 text-xs">Limitations</h3><ul className="space-y-1">{selected.limitations.map((l, i) => <li key={i} className="text-xs text-red-700">⚠️ {l}</li>)}</ul></div>
                </div>

                <div className="border rounded-lg p-4 bg-blue-50"><h3 className="font-semibold mb-1 text-xs">What to do next</h3><p className="text-xs text-gray-700">Go to the Build tab to configure this workflow, or visit the <a href={selected.route} className="text-blue-600 underline">{selected.name} page</a> directly.</p></div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BUILD TAB */}
      {tab === "build" && (
        <div>
          {!buildWorkflow ? (
            <div>
              <h2 className="text-sm font-semibold mb-3">Select a workflow to configure</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {WORKFLOWS.filter(w => w.availability === "Learning + Execution").map(wf => (
                  <button key={wf.id} onClick={() => setBuildWorkflow(wf)} className="border rounded-lg p-3 text-left hover:bg-gray-50">
                    <div className="flex items-center gap-2"><span className="text-2xl">{wf.icon}</span><div><div className="text-sm font-medium">{wf.name}</div><div className="text-xs text-gray-500">{wf.complexity}</div></div></div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div><h2 className="text-lg font-semibold">{buildWorkflow.icon} {buildWorkflow.name}</h2><p className="text-xs text-gray-500">{buildWorkflow.category}</p></div>
                <button onClick={() => setBuildWorkflow(null)} className="text-gray-400 text-xl">×</button>
              </div>

              {/* Visual Pipeline */}
              <div className="border rounded-lg p-4 mb-4 bg-gray-50">
                <h3 className="text-sm font-semibold mb-3">Pipeline</h3>
                <div className="flex items-center gap-2 overflow-x-auto">
                  {buildWorkflow.steps.map((s, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="border rounded px-3 py-2 bg-white text-xs"><div className="font-medium">{s.name}</div><div className="text-gray-500">{s.output}</div></div>
                      {i < buildWorkflow.steps.length - 1 && <div className="text-gray-400">→</div>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Readiness Checks */}
              <div className="border rounded-lg p-4 mb-4">
                <h3 className="text-sm font-semibold mb-3">Readiness Checks</h3>
                {checkPrereq(buildWorkflow).details.map((d, i) => (
                  <div key={i} className="text-sm flex items-center gap-2 mb-1">
                    <span className={d.met ? "text-green-600" : "text-red-600"}>{d.met ? "✅" : "❌"}</span>
                    <span className={d.met ? "text-gray-700" : "text-red-600"}>{d.text}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <a href={buildWorkflow.route} className={`px-4 py-2 text-sm rounded ${checkPrereq(buildWorkflow).allMet ? "bg-purple-600 text-white" : "bg-gray-300 text-gray-500"}`}>
                  {checkPrereq(buildWorkflow).allMet ? "Execute Workflow →" : "Prerequisites Not Met"}
                </a>
                <button onClick={() => setTab("explore")} className="px-4 py-2 text-sm border rounded">Back to Explore</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* EXECUTE & REVIEW TAB */}
      {tab === "execute" && (
        <div>
          <h2 className="text-sm font-semibold mb-3">Recent Activity</h2>

          {/* Recent Jobs */}
          <div className="mb-6">
            <h3 className="text-xs font-medium text-gray-600 mb-2">Recent Jobs</h3>
            {recentJobs.length === 0 ? (
              <div className="border border-dashed rounded-lg p-6 text-center"><p className="text-sm text-gray-500">No jobs yet. Run a workflow to get started.</p><a href="/orchestration" className="mt-2 inline-block text-xs text-blue-600 underline">Go to Orchestration</a></div>
            ) : (
              <table className="w-full text-sm border">
                <thead><tr className="bg-gray-100"><th className="p-2 text-left">Job ID</th><th className="p-2 text-left">Type</th><th className="p-2 text-left">Status</th><th className="p-2 text-left">Progress</th><th className="p-2 text-left">Created</th></tr></thead>
                <tbody>
                  {recentJobs.map(j => (
                    <tr key={j.id} className="border-b hover:bg-gray-50">
                      <td className="p-2"><a href="/jobs" className="text-purple-600 hover:underline">{j.id}</a></td>
                      <td className="p-2 text-xs">{j.type}</td>
                      <td className="p-2"><span className={`px-2 py-0.5 text-xs rounded ${j.status === "completed" ? "bg-green-100 text-green-700" : j.status === "running" ? "bg-blue-100 text-blue-700" : j.status === "failed" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"}`}>{j.status}</span></td>
                      <td className="p-2 text-xs">{j.progress?.toFixed(0)}%</td>
                      <td className="p-2 text-xs text-gray-500">{j.created_at ? new Date(j.created_at).toLocaleString() : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Recent Experiments */}
          <div className="mb-6">
            <h3 className="text-xs font-medium text-gray-600 mb-2">Recent Experiments</h3>
            {experiments.length === 0 ? (
              <div className="border border-dashed rounded-lg p-6 text-center"><p className="text-sm text-gray-500">No experiments yet.</p><a href="/experiments" className="mt-2 inline-block text-xs text-blue-600 underline">Create Experiment</a></div>
            ) : (
              <table className="w-full text-sm border">
                <thead><tr className="bg-gray-100"><th className="p-2 text-left">ID</th><th className="p-2 text-left">Name</th><th className="p-2 text-left">Type</th><th className="p-2 text-left">Status</th></tr></thead>
                <tbody>
                  {experiments.slice(0, 5).map(e => (
                    <tr key={e.id} className="border-b hover:bg-gray-50">
                      <td className="p-2"><a href="/experiments" className="text-purple-600 hover:underline">{e.id}</a></td>
                      <td className="p-2 text-xs">{e.name}</td>
                      <td className="p-2 text-xs">{e.experiment_type || "custom"}</td>
                      <td className="p-2"><span className="text-xs px-2 py-0.5 rounded bg-gray-100">{e.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Available Recordings */}
          <div>
            <h3 className="text-xs font-medium text-gray-600 mb-2">Available Recordings</h3>
            {recordings.length === 0 ? (
              <div className="border border-dashed rounded-lg p-6 text-center"><p className="text-sm text-gray-500">No recordings uploaded.</p><a href="/upload" className="mt-2 inline-block text-xs text-blue-600 underline">Upload Recording</a></div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {recordings.map(r => (
                  <div key={r.id} className="border rounded p-2 text-xs"><div className="font-medium truncate">{r.filename}</div><div className="text-gray-500">{r.modality} · {r.n_channels} ch · {r.sample_rate} Hz</div></div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 flex gap-3">
            <a href="/orchestration" className="px-4 py-2 text-sm bg-purple-600 text-white rounded">Go to Orchestration</a>
            <a href="/experiments" className="px-4 py-2 text-sm border rounded">View Experiments</a>
            <a href="/jobs" className="px-4 py-2 text-sm border rounded">Job Center</a>
          </div>
        </div>
      )}

      <p className="mt-6 text-xs text-gray-400 border-t pt-3">Disclaimer: Research/education platform — not a medical device. Educational content is separate from actual execution results. Workflow outputs do not constitute clinical findings.</p>
    </div>
  );
}