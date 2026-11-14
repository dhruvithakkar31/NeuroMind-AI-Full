import { useState, useEffect, useRef } from "react";
import api from "../services/api";

type Message = { role: "user" | "agent"; text: string; data?: any };

export default function ResearchAgent() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "agent",
      text: "Hi! I'm your research assistant. Ask me about your recordings, experiments, jobs, or models. Examples: 'List my recordings', 'Show experiments', 'What jobs are running?'.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userText = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setLoading(true);

    try {
      // Simple rule-based retrieval — query existing APIs based on user intent
      const lowerText = userText.toLowerCase();
      let agentText = "";
      let data: any = null;

      if (lowerText.includes("recording")) {
        const r = await api.get("/api/recordings");
        data = r.data;
        agentText = `You have ${r.data.length} recording(s):\n` +
          r.data.map((rec: any) => `  • #${rec.id} — ${rec.filename} (${rec.modality}, ${rec.n_channels} channels)`).join("\n");
      } else if (lowerText.includes("experiment")) {
        const r = await api.get("/api/modules/m11/experiments");
        data = r.data;
        agentText = `You have ${r.data.total} experiment(s):\n` +
          (r.data.experiments?.map((e: any) => `  • #${e.id} — ${e.name} (${e.status})`).join("\n") || "  None");
      } else if (lowerText.includes("job")) {
        const r = await api.get("/api/modules/m13/jobs");
        data = r.data;
        agentText = `Job Center summary:\n` +
          `  Total: ${r.data.counts.total}\n` +
          `  Running: ${r.data.counts.running}\n` +
          `  Queued: ${r.data.counts.queued}\n` +
          `  Completed: ${r.data.counts.completed}\n` +
          `  Failed: ${r.data.counts.failed}`;
      } else if (lowerText.includes("model")) {
        const r = await api.get("/api/modules/m38/model-hub");
        data = r.data;
        agentText = r.data.models?.length
          ? `Model Hub has ${r.data.models.length} model(s):\n` +
            r.data.models.map((m: any) => `  • ${m.name} (${m.size_kb} KB)`).join("\n")
          : "No trained models registered. Train a SimCLR encoder at SSL Lab first.";
      } else if (lowerText.includes("audit") || lowerText.includes("activity")) {
        const r = await api.get("/api/modules/m14/audit?limit=10");
        data = r.data;
        agentText = `Recent activity (${r.data.total} total):\n` +
          (r.data.items?.slice(0, 5).map((a: any) => `  • ${a.action} — ${a.summary || "no detail"}`).join("\n") || "  No events");
      } else {
        // Query the real backend AI Research Agent for scientific analysis & synthesis
        try {
          const aiRes = await api.post("/api/ai/research-agent", { query: userText });
          agentText = aiRes.data.response + (aiRes.data.disclaimer || "");
        } catch {
          agentText = "I can assist with EEG/ECG signal analysis, sleep staging, seizure detection, artifact preprocessing, or platform data (Recordings, Experiments, Jobs, Models).";
        }
      }

      setMessages((prev) => [...prev, { role: "agent", text: agentText, data }]);
    } catch (e: any) {
      setMessages((prev) => [...prev, {
        role: "agent",
        text: `Error retrieving data: ${e.response?.data?.detail ?? e.message}`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl">
      <h1 className="text-2xl font-semibold mb-1">AI Research Agent</h1>
      <p className="text-xs text-gray-500 mb-6">
        Ask questions about your EEG recordings, experiments, jobs, and models. Retrieval is based on actual authorized backend data.
      </p>

      <div className="border rounded-lg bg-gray-50 h-[500px] flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`text-sm ${msg.role === "user" ? "text-right" : "text-left"}`}
            >
              <div
                className={`inline-block px-3 py-2 rounded-lg max-w-[80%] whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-purple-600 text-white"
                    : "bg-white border text-gray-800"
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-left">
              <div className="inline-block px-3 py-2 rounded-lg bg-white border text-gray-500 text-sm">
                Retrieving data…
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t p-3 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Ask about recordings, experiments, jobs, models…"
            className="flex-1 border rounded px-3 py-2 text-sm"
            disabled={loading}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="px-4 py-2 bg-purple-600 text-white text-sm rounded disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-400">
        Disclaimer: AI-generated content is not a measured clinical result. This agent retrieves authorized backend data; it does not perform clinical diagnosis.
      </p>
    </div>
  );
}