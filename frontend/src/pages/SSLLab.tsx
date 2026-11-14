import { useState, useEffect, useRef, useCallback } from "react";
import api from "../services/api";

type Recording = { id: number; filename: string };

type DatasetInfo = {
  info: {
    recording_id: number;
    filename: string;
    modality: string;
    sample_rate: number;
    total_duration_sec: number;
    n_channels_eeg: number;
    all_eeg_channels: string[];
  };
  dataset: {
    channels: string[];
    n_channels: number;
    segment_sec: number;
    segment_samples: number;
    n_segments: number;
    estimated_size_mb: number;
  };
};

type AugmentationDef = {
  name: string;
  description: string;
  default_params: Record<string, any>;
  configurable_params: Record<string, any>;
};

type JobStatus = {
  job_id: number;
  job_type: string;
  status: string;
  progress: number;
  message: string;
  created_at: string | null;
};

export default function SSLLab() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selectedRecId, setSelectedRecId] = useState<number | null>(null);
  const [datasetInfo, setDatasetInfo] = useState<DatasetInfo | null>(null);
  const [augmentations, setAugmentations] = useState<AugmentationDef[]>([]);
  const [selectedAugmentations, setSelectedAugmentations] = useState<string[]>(["amplitude_scale", "gaussian_noise"]);
  const [channels, setChannels] = useState<string>("");
  const [algorithm, setAlgorithm] = useState<"simclr" | "mae">("simclr");
  const [config, setConfig] = useState({
    epochs: 10,
    batch_size: 16,
    learning_rate: 0.001,
    temperature: 0.5,
    embedding_dim: 128,
    segment_sec: 2.0,
    random_seed: 42,
  });
  const [maskRatio, setMaskRatio] = useState(0.5);
  const [currentJobId, setCurrentJobId] = useState<number | null>(null);
  const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    api.get("/api/recordings")
      .then((r) => setRecordings(r.data))
      .catch((e) => setError(`Failed to load recordings: ${e.message ?? e}`));
    api.get("/api/modules/m_ssl/augmentations")
      .then((r) => setAugmentations(r.data.augmentations || []))
      .catch((e) => setError(`Failed to load augmentations: ${e.message ?? e}`));
  }, []);

  useEffect(() => {
    if (!selectedRecId) {
      setDatasetInfo(null);
      return;
    }
    setLoading(true);
    setError(null);
    const channelsParam = channels ? `&channels=${encodeURIComponent(channels)}` : "";
    api.get(`/api/modules/m_ssl/dataset/${selectedRecId}?segment_sec=${config.segment_sec}${channelsParam}`)
      .then((r) => setDatasetInfo(r.data))
      .catch((e) => setError(`Failed to load dataset info: ${e.response?.data?.detail ?? e.message}`))
      .finally(() => setLoading(false));
  }, [selectedRecId, config.segment_sec, channels]);

  const startPolling = useCallback((jobId: number) => {
    if (pollRef.current) clearInterval(pollRef.current);
    const poll = async () => {
      try {
        const r = await api.get(`/api/modules/m_ssl/train/status/${jobId}`);
        setJobStatus(r.data);
        if (["completed", "failed", "cancelled"].includes(r.data.status)) {
          if (pollRef.current) {
            clearInterval(pollRef.current);
            pollRef.current = null;
          }
        }
      } catch (e: any) {
        setError(`Status poll failed: ${e.message ?? e}`);
      }
    };
    poll();
    pollRef.current = window.setInterval(poll, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const handleStartTraining = async () => {
    if (!selectedRecId) {
      setError("Select a recording first");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const endpoint = algorithm === "simclr"
        ? "/api/modules/m_ssl/train/simclr"
        : "/api/modules/m_ssl/train/mae";

      let payload: any;
      if (algorithm === "simclr") {
        const augmentationConfigs = selectedAugmentations.map((name) => {
          const def = augmentations.find((a) => a.name === name);
          return { name, params: def?.default_params || {} };
        });
        payload = {
          recording_id: selectedRecId,
          segment_sec: config.segment_sec,
          channels: channels || null,
          epochs: config.epochs,
          batch_size: config.batch_size,
          learning_rate: config.learning_rate,
          temperature: config.temperature,
          embedding_dim: config.embedding_dim,
          augmentations: augmentationConfigs,
          random_seed: config.random_seed,
        };
      } else {
        payload = {
          recording_id: selectedRecId,
          segment_sec: config.segment_sec,
          channels: channels || null,
          epochs: config.epochs,
          batch_size: config.batch_size,
          learning_rate: config.learning_rate,
          embedding_dim: config.embedding_dim,
          mask_ratio: maskRatio,
          random_seed: config.random_seed,
        };
      }

      const r = await api.post(endpoint, payload);
      setCurrentJobId(r.data.job_id);
      setJobStatus({
        job_id: r.data.job_id,
        job_type: algorithm === "simclr" ? "ssl_simclr" : "ssl_mae",
        status: "queued",
        progress: 0,
        message: `${algorithm.toUpperCase()} training queued...`,
        created_at: null,
      });
      startPolling(r.data.job_id);
    } catch (e: any) {
      setError(`Failed to start training: ${e.response?.data?.detail ?? e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!currentJobId) return;
    try {
      await api.post(`/api/modules/m_ssl/train/cancel/${currentJobId}`);
    } catch (e: any) {
      setError(`Cancel failed: ${e.response?.data?.detail ?? e.message}`);
    }
  };

  const toggleAugmentation = (name: string) => {
    setSelectedAugmentations((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const useAllChannels = () => {
    if (datasetInfo) {
      setChannels(datasetInfo.info.all_eeg_channels.slice(0, 8).join(","));
    }
  };

  if (recordings.length === 0) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold mb-4">Self-Supervised Learning Lab</h1>
        <div className="border border-dashed rounded-lg p-8 text-center">
          <p className="text-sm font-medium">No recordings available</p>
          <p className="text-xs text-gray-500 mt-1">Upload an EEG recording first to start SSL training.</p>
          <a href="/upload" className="mt-3 inline-block text-xs text-blue-600 underline">Go to Upload</a>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl">
      <h1 className="text-2xl font-semibold mb-1">Self-Supervised Learning Lab</h1>
      <p className="text-xs text-gray-500 mb-6">
        Learn EEG representations from unlabeled signals using SimCLR or MAE.
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline text-xs">Dismiss</button>
        </div>
      )}

      {/* Section 1: Dataset */}
      <section className="mb-6">
        <h2 className="text-sm font-semibold mb-2 text-gray-700">1. Dataset</h2>
        <div className="border rounded-lg p-4 bg-gray-50">
          <div className="flex items-center gap-3 mb-3">
            <label className="text-sm font-medium">Recording:</label>
            <select
              value={selectedRecId ?? ""}
              onChange={(e) => setSelectedRecId(Number(e.target.value))}
              className="border rounded px-2 py-1 text-sm"
              disabled={loading}
            >
              <option value="">Select a recording…</option>
              {recordings.map((r) => (
                <option key={r.id} value={r.id}>{r.id} — {r.filename}</option>
              ))}
            </select>
            {datasetInfo && (
              <span className="text-xs text-gray-500">
                {datasetInfo.info.modality} · {datasetInfo.info.sample_rate} Hz · {datasetInfo.info.n_channels_eeg} EEG channels · {datasetInfo.info.total_duration_sec}s
              </span>
            )}
          </div>
          {datasetInfo && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
              <div className="border rounded p-2">
                <div className="text-gray-500">Segments</div>
                <div className="font-semibold text-base">{datasetInfo.dataset.n_segments}</div>
              </div>
              <div className="border rounded p-2">
                <div className="text-gray-500">Channels</div>
                <div className="font-semibold text-base">{datasetInfo.dataset.n_channels}</div>
              </div>
              <div className="border rounded p-2">
                <div className="text-gray-500">Segment Length</div>
                <div className="font-semibold text-base">{datasetInfo.dataset.segment_sec}s</div>
              </div>
              <div className="border rounded p-2">
                <div className="text-gray-500">Est. Size</div>
                <div className="font-semibold text-base">{datasetInfo.dataset.estimated_size_mb} MB</div>
              </div>
            </div>
          )}
          <div className="mt-3">
            <label className="text-xs font-medium block mb-1">Channels (comma-separated, leave empty for first 8 EEG):</label>
            <div className="flex gap-2">
              <input type="text" value={channels} onChange={(e) => setChannels(e.target.value)} placeholder="e.g. Fc5.,Fc3.,Fc1.,Fcz." className="border rounded px-2 py-1 text-xs flex-1" />
              <button onClick={useAllChannels} className="px-2 py-1 text-xs bg-gray-200 rounded">Use first 8</button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Algorithm */}
      <section className="mb-6">
        <h2 className="text-sm font-semibold mb-2 text-gray-700">2. Algorithm</h2>
        <div className="border rounded-lg p-4 bg-gray-50">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setAlgorithm("simclr")}
              className={`border-2 rounded p-3 text-left ${algorithm === "simclr" ? "border-purple-500 bg-white" : "border-gray-200 bg-gray-50"}`}
            >
              <div className="font-semibold text-sm">SimCLR</div>
              <div className="text-xs text-gray-500 mt-1">Contrastive learning with augmented views</div>
              <div className="text-xs text-green-600 mt-2">● Available</div>
            </button>
            <button
              onClick={() => setAlgorithm("mae")}
              className={`border-2 rounded p-3 text-left ${algorithm === "mae" ? "border-purple-500 bg-white" : "border-gray-200 bg-gray-50"}`}
            >
              <div className="font-semibold text-sm">MAE</div>
              <div className="text-xs text-gray-500 mt-1">Masked Autoencoder — reconstruct masked portions</div>
              <div className="text-xs text-green-600 mt-2">● Available</div>
            </button>
          </div>
        </div>
      </section>

      {/* Section 3: Configuration */}
      <section className="mb-6">
        <h2 className="text-sm font-semibold mb-2 text-gray-700">3. Configuration</h2>
        <div className="border rounded-lg p-4 bg-gray-50 grid grid-cols-2 md:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium block mb-1">Epochs</label>
            <input type="number" value={config.epochs} onChange={(e) => setConfig({ ...config, epochs: Number(e.target.value) })} min={1} max={100} className="border rounded px-2 py-1 text-xs w-full" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Batch Size</label>
            <input type="number" value={config.batch_size} onChange={(e) => setConfig({ ...config, batch_size: Number(e.target.value) })} min={1} max={256} className="border rounded px-2 py-1 text-xs w-full" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Learning Rate</label>
            <input type="number" step="0.0001" value={config.learning_rate} onChange={(e) => setConfig({ ...config, learning_rate: Number(e.target.value) })} className="border rounded px-2 py-1 text-xs w-full" />
          </div>
          {algorithm === "simclr" && (
            <div>
              <label className="text-xs font-medium block mb-1">Temperature (SimCLR)</label>
              <input type="number" step="0.1" value={config.temperature} onChange={(e) => setConfig({ ...config, temperature: Number(e.target.value) })} className="border rounded px-2 py-1 text-xs w-full" />
            </div>
          )}
          {algorithm === "mae" && (
            <div>
              <label className="text-xs font-medium block mb-1">Mask Ratio (MAE)</label>
              <input type="number" step="0.1" min="0.1" max="0.9" value={maskRatio} onChange={(e) => setMaskRatio(Number(e.target.value))} className="border rounded px-2 py-1 text-xs w-full" />
            </div>
          )}
          <div>
            <label className="text-xs font-medium block mb-1">Embedding Dim</label>
            <select value={config.embedding_dim} onChange={(e) => setConfig({ ...config, embedding_dim: Number(e.target.value) })} className="border rounded px-2 py-1 text-xs w-full">
              <option value={64}>64</option>
              <option value={128}>128</option>
              <option value={256}>256</option>
              <option value={512}>512</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Segment Length (sec)</label>
            <input type="number" step="0.5" value={config.segment_sec} onChange={(e) => setConfig({ ...config, segment_sec: Number(e.target.value) })} className="border rounded px-2 py-1 text-xs w-full" />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Random Seed</label>
            <input type="number" value={config.random_seed} onChange={(e) => setConfig({ ...config, random_seed: Number(e.target.value) })} className="border rounded px-2 py-1 text-xs w-full" />
          </div>
        </div>
      </section>

      {/* Section 4: Augmentations (SimCLR only) */}
      {algorithm === "simclr" && (
        <section className="mb-6">
          <h2 className="text-sm font-semibold mb-2 text-gray-700">4. Augmentations</h2>
          <div className="border rounded-lg p-4 bg-gray-50">
            {augmentations.length === 0 ? (
              <p className="text-xs text-gray-500">Loading augmentations…</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {augmentations.map((aug) => (
                  <label key={aug.name} className="flex items-start gap-2 text-xs border rounded p-2 bg-white">
                    <input type="checkbox" checked={selectedAugmentations.includes(aug.name)} onChange={() => toggleAugmentation(aug.name)} className="mt-1" />
                    <div>
                      <div className="font-mono font-semibold">{aug.name}</div>
                      <div className="text-gray-500 mt-1">{aug.description}</div>
                      <div className="text-gray-400 mt-1 text-[10px]">Defaults: {JSON.stringify(aug.default_params)}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Section 5: Training */}
      <section className="mb-6">
        <h2 className="text-sm font-semibold mb-2 text-gray-700">{algorithm === "simclr" ? "5" : "4"}. Training</h2>
        <div className="border rounded-lg p-4 bg-gray-50">
          {!currentJobId ? (
            <button
              onClick={handleStartTraining}
              disabled={!selectedRecId || loading}
              className="px-4 py-2 bg-purple-600 text-white text-sm rounded disabled:opacity-40"
            >
              {loading ? "Starting…" : `Start ${algorithm.toUpperCase()} Training`}
            </button>
          ) : (
            <div>
              <div className="flex items-center gap-3 mb-3">
                <button onClick={handleCancel} disabled={!jobStatus || !["queued", "running"].includes(jobStatus.status)} className="px-3 py-1 bg-red-600 text-white text-xs rounded disabled:opacity-40">Cancel</button>
                <span className="text-xs">Job {jobStatus?.job_id} — <strong>{jobStatus?.status?.toUpperCase()}</strong></span>
              </div>
              {jobStatus && (
                <div className="space-y-2">
                  <div className="w-full bg-gray-200 rounded h-3">
                    <div className="bg-purple-600 h-3 rounded transition-all" style={{ width: `${jobStatus.progress}%` }}></div>
                  </div>
                  <div className="text-xs text-gray-600">Progress: {jobStatus.progress.toFixed(1)}% — {jobStatus.message}</div>
                  {jobStatus.created_at && <div className="text-xs text-gray-400">Started: {new Date(jobStatus.created_at).toLocaleString()}</div>}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <p className="mt-6 text-xs text-gray-400 border-t pt-3">
        Disclaimer: Research/education platform — not a medical device. SSL training learns signal representations; this does not constitute clinical diagnosis.
      </p>
    </div>
  );
}