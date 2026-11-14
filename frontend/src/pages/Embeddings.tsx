import { useState, useEffect } from "react";
import api from "../services/api";

type ModelFile = { name: string; size_kb: number };
type EmbeddingFile = {
  filename: string;
  path: string;
  size_kb: number;
  recording_id: number | null;
  embedding_dim: number | null;
  n_segments: number;
  channels: string[];
  created_at: string;
};

type Point = { x: number; y: number; segment_idx: number; time_sec: number };

export default function Embeddings() {
  const [models, setModels] = useState<ModelFile[]>([]);
  const [embeddings, setEmbeddings] = useState<EmbeddingFile[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [selectedEmbPath, setSelectedEmbPath] = useState<string>("");
  const [selectedRecId, setSelectedRecId] = useState<number | null>(null);
  const [recordings, setRecordings] = useState<{ id: number; filename: string }[]>([]);
  const [method, setMethod] = useState<"pca" | "tsne" | "umap">("pca");
  const [points, setPoints] = useState<Point[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingViz, setLoadingViz] = useState(false);

  useEffect(() => {
    api.get("/api/modules/m38/model-hub")
      .then((r) => setModels(r.data.models || []))
      .catch((e) => setError(`Failed to load models: ${e.message ?? e}`));
    api.get("/api/recordings")
      .then((r) => setRecordings(r.data))
      .catch((e) => setError(`Failed to load recordings: ${e.message ?? e}`));
    api.get("/api/modules/m_ssl/embeddings/list")
      .then((r) => setEmbeddings(r.data.embeddings || []))
      .catch((e) => setError(`Failed to load embeddings: ${e.message ?? e}`));
  }, []);

  const handleGenerate = async () => {
    if (!selectedRecId || !selectedModel) {
      setError("Select a recording and a trained model");
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const modelsDir = selectedModel;
      await api.post("/api/modules/m_ssl/embeddings/generate", {
        recording_id: selectedRecId,
        checkpoint_path: modelsDir,
        segment_sec: 2.0,
        channels: null,
      });
      const r = await api.get("/api/modules/m_ssl/embeddings/list");
      setEmbeddings(r.data.embeddings || []);
    } catch (e: any) {
      setError(`Generation failed: ${e.response?.data?.detail ?? e.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleVisualize = async (path: string, m: "pca" | "tsne" | "umap") => {
    setLoadingViz(true);
    setError(null);
    try {
      const r = await api.get(`/api/modules/m_ssl/embeddings/visualize`, {
        params: { path, method: m },
      });
      setPoints(r.data.points || []);
    } catch (e: any) {
      setError(`Visualization failed: ${e.response?.data?.detail ?? e.message}`);
      setPoints([]);
    } finally {
      setLoadingViz(false);
    }
  };

  useEffect(() => {
    if (selectedEmbPath) handleVisualize(selectedEmbPath, method);
  }, [selectedEmbPath, method]);

  return (
    <div className="p-6 max-w-7xl">
      <h1 className="text-2xl font-semibold mb-1">Embeddings Explorer</h1>
      <p className="text-xs text-gray-500 mb-6">
        Generate and visualize EEG signal embeddings using trained SSL encoders.
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline text-xs">Dismiss</button>
        </div>
      )}

      {/* Generate section */}
      <section className="mb-6">
        <h2 className="text-sm font-semibold mb-2 text-gray-700">Generate Embeddings</h2>
        <div className="border rounded-lg p-4 bg-gray-50 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium block mb-1">Recording</label>
            <select
              value={selectedRecId ?? ""}
              onChange={(e) => setSelectedRecId(Number(e.target.value))}
              className="border rounded px-2 py-1 text-xs w-full"
            >
              <option value="">Select recording…</option>
              {recordings.map((r) => (
                <option key={r.id} value={r.id}>{r.id} — {r.filename}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Trained Model (Checkpoint)</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="border rounded px-2 py-1 text-xs w-full"
            >
              <option value="">Select model…</option>
              {models.map((m) => (
                <option key={m.name} value={m.path || `../models/${m.name}`}>
                  {m.name} ({m.size_kb} KB)
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={handleGenerate}
              disabled={!selectedRecId || !selectedModel || generating}
              className="px-3 py-1 bg-purple-600 text-white text-xs rounded disabled:opacity-40"
            >
              {generating ? "Generating…" : "Generate"}
            </button>
          </div>
        </div>
        {models.length === 0 && (
          <p className="text-xs text-gray-500 mt-2">
            No trained models. Train a SimCLR encoder first at <a href="/ssl" className="text-blue-600 underline">SSL Lab</a>.
          </p>
        )}
      </section>

      {/* Existing embeddings list */}
      <section className="mb-6">
        <h2 className="text-sm font-semibold mb-2 text-gray-700">Saved Embeddings</h2>
        {embeddings.length === 0 ? (
          <div className="border border-dashed rounded-lg p-6 text-center">
            <p className="text-sm font-medium">No embeddings generated yet</p>
            <p className="text-xs text-gray-500 mt-1">Generate embeddings above to start visualization.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {embeddings.map((emb) => (
              <button
                key={emb.path}
                onClick={() => setSelectedEmbPath(emb.path)}
                className={`border rounded p-3 text-left text-xs ${selectedEmbPath === emb.path ? "border-purple-500 bg-purple-50" : "border-gray-200 bg-white"}`}
              >
                <div className="font-mono">{emb.filename}</div>
                <div className="text-gray-500 mt-1">
                  Rec {emb.recording_id} · {emb.n_segments} segments · dim {emb.embedding_dim} · {emb.size_kb} KB
                </div>
                <div className="text-gray-400 mt-1">{emb.created_at}</div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Visualization */}
      {selectedEmbPath && (
        <section>
          <h2 className="text-sm font-semibold mb-2 text-gray-700">Visualization</h2>
          <div className="flex gap-2 mb-3">
            {(["pca", "tsne", "umap"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMethod(m)}
                className={`px-3 py-1 text-xs rounded border ${method === m ? "bg-purple-100 border-purple-400" : "border-gray-300"}`}
              >
                {m.toUpperCase()}
              </button>
            ))}
            {loadingViz && <span className="text-xs text-gray-500">Computing…</span>}
          </div>

          {points.length > 0 ? (
            <div className="border rounded-lg p-4 bg-slate-900">
              <svg viewBox="0 0 600 400" className="w-full">
                {points.map((p, i) => {
                  const xs = points.map((q) => q.x);
                  const ys = points.map((q) => q.y);
                  const xmin = Math.min(...xs); const xmax = Math.max(...xs);
                  const ymin = Math.min(...ys); const ymax = Math.max(...ys);
                  const rangeX = xmax - xmin || 1;
                  const rangeY = ymax - ymin || 1;
                  const cx = ((p.x - xmin) / rangeX) * 580 + 10;
                  const cy = ((p.y - ymin) / rangeY) * 380 + 10;
                  return <circle key={i} cx={cx} cy={cy} r="4" fill="#6D28FF" opacity="0.7" />;
                })}
              </svg>
              <p className="text-xs text-gray-400 mt-2">{points.length} points · {method.toUpperCase()} projection</p>
            </div>
          ) : (
            <p className="text-xs text-gray-500">No points to display.</p>
          )}
        </section>
      )}

      <p className="mt-6 text-xs text-gray-400 border-t pt-3">
        Disclaimer: Research/education platform — not a medical device. Embedding clusters do not imply clinical meaning.
      </p>
    </div>
  );
}