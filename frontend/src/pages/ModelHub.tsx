import { useState, useEffect } from "react";
import api from "../services/api";

type ModelFile = { 
  name: string; 
  size_kb: number; 
  path?: string;
  algorithm?: string;
  job_id?: number | null;
  modified?: number;
};
export default function ModelHub() {
  const [models, setModels] = useState<ModelFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadModels = () => {
    setLoading(true);
    setError(null);
    api.get("/api/modules/m38/model-hub")
      .then((r) => setModels(r.data.models || []))
      .catch((e) => setError(`Failed to load models: ${e.response?.data?.detail ?? e.message}`))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadModels();
  }, []);

  
  const formatModelName = (m: ModelFile) => {
    if (m.algorithm && m.job_id) {
      return `${m.algorithm} · Job #${m.job_id}`;
    }
    return m.name;
  };




  return (
    <div className="p-6 max-w-7xl">
      <h1 className="text-2xl font-semibold mb-1">Model Hub</h1>
      <p className="text-xs text-gray-500 mb-6">
        Registry of trained SSL encoders and their checkpoints.
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline text-xs">Dismiss</button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Loading models…</p>
      ) : models.length === 0 ? (
        <div className="border border-dashed rounded-lg p-8 text-center">
          <p className="text-sm font-medium">No trained models registered</p>
          <p className="text-xs text-gray-500 mt-1">
            Train a SimCLR encoder to populate the Model Hub.
          </p>
          <a href="/ssl" className="mt-3 inline-block text-xs text-blue-600 underline">
            Go to SSL Lab
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {models.map((m) => (
            <div key={m.name} className="border rounded-lg p-4 bg-white">
              <div className="text-sm font-semibold">{formatModelName(m)}</div>
              <div className="text-xs text-gray-500 mt-1 font-mono">{m.name}</div>
              <div className="mt-3 text-xs space-y-1">
              <div><span className="text-gray-500">Algorithm:</span> {m.algorithm || "SimCLR"}</div>
              {m.job_id && <div><span className="text-gray-500">Job ID:</span> {m.job_id}</div>}
              <div><span className="text-gray-500">Size:</span> {m.size_kb} KB</div>
              <div><span className="text-gray-500">Format:</span> PyTorch (.pt)</div>
              {m.modified && (
               <div><span className="text-gray-500">Modified:</span> {new Date(m.modified * 1000).toLocaleString()}</div>
              )}
            </div>
              <div className="mt-3 flex gap-2">
                <a
                  href="/embed"
                  className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded"
                >
                  Generate Embeddings
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 flex gap-2">
        <button
          onClick={loadModels}
          className="px-3 py-1 text-xs border rounded"
        >
          Refresh
        </button>
        <a href="/ssl" className="px-3 py-1 text-xs bg-purple-600 text-white rounded">
          Train New Model
        </a>
      </div>

      <p className="mt-6 text-xs text-gray-400 border-t pt-3">
        Disclaimer: Research/education platform — not a medical device. A checkpoint file is not proof of a clinically useful model.
      </p>
    </div>
  );
}