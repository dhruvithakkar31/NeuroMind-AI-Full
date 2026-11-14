import { useState, useEffect } from "react";
import api from "../services/api";

type EmbeddingFile = {
  filename: string;
  path: string;
  recording_id: number | null;
  n_segments: number;
  embedding_dim: number | null;
};

type SearchResult = {
  rank: number;
  segment_idx: number;
  time_sec: number;
  similarity: number;
  is_self: boolean;
};

export default function SimilaritySearch() {
  const [embeddings, setEmbeddings] = useState<EmbeddingFile[]>([]);
  const [selectedEmbPath, setSelectedEmbPath] = useState<string>("");
  const [querySegmentIdx, setQuerySegmentIdx] = useState<number>(0);
  const [topK, setTopK] = useState<number>(5);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    api.get("/api/modules/m_ssl/embeddings/list")
      .then((r) => setEmbeddings(r.data.embeddings || []))
      .catch((e) => setError(`Failed to load embeddings: ${e.message ?? e}`));
  }, []);

  const handleSearch = async () => {
    if (!selectedEmbPath) {
      setError("Select an embeddings file first");
      return;
    }
    setSearching(true);
    setError(null);
    setResults([]);
    try {
      const r = await api.post("/api/modules/m_ssl/similarity/search", {
        embeddings_path: selectedEmbPath,
        query_segment_idx: querySegmentIdx,
        top_k: topK,
      });
      setResults(r.data.results || []);
    } catch (e: any) {
      setError(`Search failed: ${e.response?.data?.detail ?? e.message}`);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl">
      <h1 className="text-2xl font-semibold mb-1">Similarity Search</h1>
      <p className="text-xs text-gray-500 mb-6">
        Find similar EEG segments using cosine similarity on learned embeddings (k-nearest neighbors).
      </p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline text-xs">Dismiss</button>
        </div>
      )}

      {embeddings.length === 0 ? (
        <div className="border border-dashed rounded-lg p-8 text-center">
          <p className="text-sm font-medium">No embeddings available</p>
          <p className="text-xs text-gray-500 mt-1">
            Generate embeddings first at <a href="/embeddings" className="text-blue-600 underline">Embeddings page</a>.
          </p>
        </div>
      ) : (
        <>
          <section className="mb-6">
            <h2 className="text-sm font-semibold mb-2 text-gray-700">Search Configuration</h2>
            <div className="border rounded-lg p-4 bg-gray-50 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Embeddings File</label>
                <select
                  value={selectedEmbPath}
                  onChange={(e) => setSelectedEmbPath(e.target.value)}
                  className="border rounded px-2 py-1 text-xs w-full"
                >
                  <option value="">Select embeddings…</option>
                  {embeddings.map((emb) => (
                    <option key={emb.path} value={emb.path}>
                      Rec {emb.recording_id} — {emb.n_segments} segments (dim {emb.embedding_dim})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Query Segment Index</label>
                <input
                  type="number"
                  value={querySegmentIdx}
                  onChange={(e) => setQuerySegmentIdx(Number(e.target.value))}
                  min={0}
                  className="border rounded px-2 py-1 text-xs w-full"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Top K</label>
                <input
                  type="number"
                  value={topK}
                  onChange={(e) => setTopK(Number(e.target.value))}
                  min={1}
                  max={50}
                  className="border rounded px-2 py-1 text-xs w-full"
                />
              </div>
            </div>
            <button
              onClick={handleSearch}
              disabled={!selectedEmbPath || searching}
              className="mt-3 px-3 py-1 bg-purple-600 text-white text-xs rounded disabled:opacity-40"
            >
              {searching ? "Searching…" : "Search Similar Segments"}
            </button>
          </section>

          {results.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold mb-2 text-gray-700">Results</h2>
              <table className="w-full text-xs border">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-2 text-left">Rank</th>
                    <th className="p-2 text-left">Segment</th>
                    <th className="p-2 text-left">Time (s)</th>
                    <th className="p-2 text-left">Similarity</th>
                    <th className="p-2 text-left">Bar</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, i) => (
                    <tr key={i} className="border-b">
                      <td className="p-2 font-semibold">{r.rank}</td>
                      <td className="p-2">{r.segment_idx}</td>
                      <td className="p-2">{r.time_sec?.toFixed(2)}</td>
                      <td className="p-2 font-mono">{r.similarity?.toFixed(4)}</td>
                      <td className="p-2">
                        <div className="w-24 bg-gray-200 rounded h-2">
                          <div
                            className="bg-purple-600 h-2 rounded"
                            style={{ width: `${Math.max(0, r.similarity * 100)}%` }}
                          ></div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-gray-500">
                {results.length} results · Method: Cosine Similarity · Higher is more similar
              </p>
            </section>
          )}
        </>
      )}

      <p className="mt-6 text-xs text-gray-400 border-t pt-3">
        Disclaimer: Research/education platform — not a medical device. Similarity indicates representation similarity, not clinical equivalence.
      </p>
    </div>
  );
}