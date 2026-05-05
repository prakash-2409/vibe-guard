import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  ShieldAlert, 
  Brain, 
  Code, 
  BarChart3, 
  Activity, 
  Fingerprint, 
  Terminal,
  Cpu,
  User,
  Zap,
  Globe,
  Info,
  ChevronRight,
  Loader2
} from "lucide-react";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip,
  Legend,
  ReferenceLine
} from "recharts";
import { GoogleGenAI } from "@google/genai";

// Initialize AI
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface AnalysisResult {
  vibeScore: number;
  origin: "AI Generated" | "Human Crafted" | "Hybrid / Augmented";
  likelihood: string;
  reasons: string[];
  qualityMetrics: {
    cleanliness: number;
    consistency: number;
    performance: number;
    maintainability: number;
  };
  executiveSummary: string;
}

interface SiteStats {
  scriptCount: number;
  styleCount: number;
  metaCount: number;
  uniqueClasses: number;
  domNodes: number;
  title: string;
  isTailwind: boolean;
}

interface HistoryItem {
  id: string;
  url: string;
  timestamp: string;
  result: AnalysisResult;
  stats: SiteStats;
}

export default function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [stats, setStats] = useState<SiteStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load history from localStorage
  useEffect(() => {
    const savedHistory = localStorage.getItem("vibeguard_history");
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem("vibeguard_history", JSON.stringify(history));
  }, [history]);

  const performAnalysis = async (e: React.FormEvent | string) => {
    if (typeof e !== 'string') e.preventDefault();
    const targetUrl = typeof e === 'string' ? e : url;
    
    if (!targetUrl) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setStats(null);

    try {
      const res = await fetch("/api/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });

      if (!res.ok) throw new Error("Target unreachable. The site might be blocking headless requests.");
      
      const rawData = await res.json();
      setStats(rawData.stats);
      setAnalyzing(true);

      const analysisPrompt = `
        You are a Website Forensic Expert. Analyze the following metadata to detect AI generation.
        URL: ${targetUrl}
        Stats: ${JSON.stringify(rawData.stats)}
        Context: ${rawData.technicalContext.structureSample}
        Classes: ${rawData.technicalContext.popularClasses.join(", ")}
        
        Return JSON ONLY:
        {
          "vibeScore": number(0-100),
          "origin": "AI Generated" | "Human Crafted" | "Hybrid / Augmented",
          "likelihood": "Likelihood string",
          "reasons": ["strings"],
          "qualityMetrics": {"cleanliness": 1-100, "consistency": 1-100, "performance": 1-100, "maintainability": 1-100},
          "executiveSummary": "2 sentences"
        }
      `;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: analysisPrompt,
        config: { responseMimeType: "application/json" }
      });

      const parsedResult: AnalysisResult = JSON.parse(aiResponse.text || "{}");
      setResult(parsedResult);

      // Add to history
      const newItem: HistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        url: targetUrl,
        timestamp: new Date().toISOString(),
        result: parsedResult,
        stats: rawData.stats
      };
      setHistory(prev => [newItem, ...prev].slice(0, 20)); // Keep last 20

    } catch (err: any) {
      setError(err.message || "An error occurred during analysis.");
    } finally {
      setLoading(false);
      setAnalyzing(false);
    }
  };

  const loadFromHistory = (item: HistoryItem) => {
    setResult(item.result);
    setStats(item.stats);
    setUrl(item.url);
    setShowHistory(false);
    window.scrollTo({ top: 400, behavior: 'smooth' });
  };

  const clearHistory = () => {
    if (confirm("Permanently wipe forensic history?")) {
      setHistory([]);
      localStorage.removeItem("vibeguard_history");
    }
  };

  const exportReport = () => {
    window.print();
  };

  const chartData = result ? [
    { name: "Cleanliness", value: result.qualityMetrics.cleanliness },
    { name: "Consistency", value: result.qualityMetrics.consistency },
    { name: "Performance", value: result.qualityMetrics.performance },
    { name: "Maintainability", value: result.qualityMetrics.maintainability },
  ] : [];

  const pieData = result ? [
    { name: "AI Signature", value: result.vibeScore },
    { name: "Human Signature", value: 100 - result.vibeScore },
  ] : [];

  return (
    <div className="min-h-screen relative overflow-hidden font-sans forensic-grid">
      <div className="scanline" />
      
      {/* Header */}
      <header className="border-b border-white/5 bg-void/80 backdrop-blur-md sticky top-0 z-50 print:hidden">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-neon-human/10 rounded-lg">
              <ShieldAlert className="w-6 h-6 text-neon-human" />
            </div>
            <span className="font-bold tracking-tighter text-xl bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
              VIBEGUARD <span className="text-neon-human">AI</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-mono hover:bg-white/10 transition-all"
            >
              <Activity className="w-3 h-3 text-neon-human" />
              History ({history.length})
            </button>
            <div className="hidden sm:flex items-center gap-6 text-xs font-mono text-white/40 uppercase tracking-widest pl-6 border-l border-white/10">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-neon-human animate-pulse" />
                <span>Forensics Active</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* History Sidebar */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-void/80 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              className="fixed right-0 top-0 bottom-0 w-80 bg-neutral-950 border-l border-white/10 z-[70] p-6 shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-sm font-mono uppercase tracking-[0.2em] text-white/40">Past Analyses</h2>
                <button onClick={() => setShowHistory(false)} className="text-white/40 hover:text-white">
                  <ChevronRight />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-2">
                {history.length === 0 ? (
                  <div className="text-center py-20 text-white/20 text-xs font-mono">NO RECORDS FOUND</div>
                ) : (
                  history.map((item) => (
                    <button 
                      key={item.id}
                      onClick={() => loadFromHistory(item)}
                      className="w-full text-left p-3 rounded-xl bg-white/5 border border-white/5 hover:border-neon-human/30 transition-all group"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${item.result.vibeScore > 50 ? 'bg-neon-ai/20 text-neon-ai' : 'bg-neon-human/20 text-neon-human'}`}>
                          {item.result.vibeScore}% AI
                        </span>
                        <span className="text-[10px] text-white/20 font-mono">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="text-xs font-medium truncate text-white/60 group-hover:text-white mb-2">{item.url}</div>
                      <div className="text-[10px] text-white/20 uppercase tracking-tighter flex items-center gap-1">
                        <Info className="w-2 h-2" />
                        {item.result.origin}
                      </div>
                    </button>
                  ))
                )}
              </div>

              {history.length > 0 && (
                <button 
                  onClick={clearHistory}
                  className="mt-6 w-full py-3 text-[10px] font-mono uppercase tracking-widest text-neon-ai/40 hover:text-neon-ai hover:bg-neon-ai/10 rounded-lg border border-neon-ai/20 transition-all"
                >
                  Wipe Archives
                </button>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <main className="max-w-7xl mx-auto px-6 py-12 print:p-0">
        {/* Search Section */}
        <section className="max-w-3xl mx-auto mb-16 print:hidden">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <h1 className="text-5xl font-bold tracking-tight mb-4">
              Inspect the <span className="italic font-serif">Vibe</span>.
            </h1>
            <p className="text-white/60 text-lg">
              Analyze any URL to determine its developmental origin. <br/>
              Distinguish between human craftsmanship and AI-generated "vibe code".
            </p>
          </motion.div>

          <form onSubmit={performAnalysis} className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-neon-human/20 to-neon-ai/20 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
            <div className="relative flex items-center bg-white/5 border border-white/10 rounded-xl p-2 gap-2 backdrop-blur-xl">
              <div className="pl-4">
                <Search className="w-5 h-5 text-white/40" />
              </div>
              <input 
                type="url" 
                placeholder="Enter website URL (e.g., https://example.com)"
                className="flex-1 bg-transparent py-4 text-lg outline-none placeholder:text-white/20"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={loading}
                required
              />
              <button 
                disabled={loading}
                className="px-8 py-4 bg-neon-human text-void rounded-lg font-bold hover:scale-[1.02] transition-all disabled:opacity-50 disabled:scale-100 flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Activity className="w-5 h-5" />}
                {loading ? "Analyzing..." : "Analyze"}
              </button>
            </div>
          </form>
          
          {error && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-6 p-4 bg-neon-ai/10 border border-neon-ai/20 rounded-xl text-neon-ai text-sm flex items-center gap-3"
            >
              <Info className="w-4 h-4 flex-shrink-0" />
              {error}
            </motion.div>
          )}
        </section>

        {/* Results Section */}
        <AnimatePresence mode="wait">
          {analyzing && (
            <motion.div 
              key="loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 gap-6"
            >
              <div className="relative w-24 h-24">
                <div className="absolute inset-0 rounded-full border-4 border-neon-human/20 border-t-neon-human animate-spin"></div>
                <div className="absolute inset-4 rounded-full border-4 border-neon-ai/20 border-b-neon-ai animate-[spin_1.5s_linear_infinite_reverse]"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Fingerprint className="w-8 h-8 text-white/40 animate-pulse" />
                </div>
              </div>
              <div className="text-center">
                <h3 className="text-xl font-mono text-neon-human tracking-tighter">PERFORMING DEEP SCAN</h3>
                <p className="text-white/40 text-sm mt-2 font-mono">Comparing code signatures against known agent patterns...</p>
              </div>
            </motion.div>
          )}

          {result && stats && (
            <motion.div 
              key="results"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Vibe Score Card */}
              <div className="lg:col-span-4 flex flex-col gap-8">
                <div className="bg-white/5 border border-white/10 rounded-3xl p-8 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-6 opacity-10">
                    {result.vibeScore > 50 ? <Brain className="w-32 h-32" /> : <User className="w-32 h-32" />}
                  </div>
                  
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs font-mono uppercase tracking-[0.2em] text-white/40 block">Origin Analysis</span>
                      <button 
                        onClick={exportReport}
                        className="print:hidden p-2 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white transition-colors"
                        title="Export PDF Report"
                      >
                        <Zap className="w-4 h-4" />
                      </button>
                    </div>
                    <h2 className={`text-4xl font-bold mb-1 ${result.vibeScore > 50 ? 'text-neon-ai' : 'text-neon-human'}`}>
                      {result.origin}
                    </h2>
                    <p className="text-white/60 mb-6 flex items-center gap-2">
                      <Zap className="w-4 h-4" />
                      Likelihood: {result.likelihood}
                    </p>

                    <div className="h-64 mb-6">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Tooltip 
                            contentStyle={{ 
                              background: "#0a0a0a", 
                              border: "1px solid rgba(255,255,255,0.1)", 
                              borderRadius: "8px",
                              fontSize: "12px",
                              fontFamily: "Space Grotesk"
                            }}
                            itemStyle={{ color: "#fff" }}
                          />
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={8}
                            dataKey="value"
                            stroke="none"
                          >
                            <Cell fill={result.vibeScore > 50 ? "#ff3366" : "#00ff66"} />
                            <Cell fill="#1a1a1a" />
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pt-8">
                        <span className="text-5xl font-bold font-mono tracking-tighter">
                          {result.vibeScore}%
                        </span>
                        <span className="text-xs font-mono uppercase text-white/40 tracking-widest mt-1">
                          VIBE SCORE
                        </span>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-white/80 border-t border-white/10 pt-6">
                      {result.executiveSummary}
                    </p>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-white/40 mb-6 flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    Detection evidence
                  </h3>
                  <div className="space-y-4">
                    {result.reasons.map((reason, i) => (
                      <div key={i} className="flex gap-4 group">
                        <div className="mt-1">
                          <div className={`w-1.5 h-1.5 rounded-full ${result.vibeScore > 50 ? 'bg-neon-ai' : 'bg-neon-human'}`} />
                        </div>
                        <p className="text-sm text-white/60 group-hover:text-white transition-colors">{reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stats & Quality Card */}
              <div className="lg:col-span-8 flex flex-col gap-8">
                {/* Visual Report Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Quality Metrics */}
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
                    <h3 className="text-xs font-mono uppercase tracking-widest text-white/40 mb-8 flex items-center gap-2">
                      <Code className="w-4 h-4" />
                      Code Quality Report
                    </h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                          <XAxis type="number" hide domain={[0, 100]} />
                          <YAxis 
                            dataKey="name" 
                            type="category" 
                            axisLine={false} 
                            tickLine={false}
                            tick={{ fill: "rgba(255,255,255,0.6)", fontSize: 12 }} 
                          />
                          <Tooltip 
                            cursor={{ fill: "rgba(255,255,255,0.05)" }}
                            contentStyle={{ 
                              background: "#0a0a0a", 
                              border: "1px solid rgba(255,255,255,0.1)", 
                              borderRadius: "8px",
                              fontSize: "12px",
                              fontFamily: "Space Grotesk"
                            }}
                            itemStyle={{ color: "#fff" }}
                            formatter={(value: number) => [`${value}%`, "Score"]}
                          />
                          <ReferenceLine 
                            x={70} 
                            stroke="#ffffff20" 
                            strokeDasharray="3 3" 
                            label={{ 
                              value: 'Threshold', 
                              position: 'top', 
                              fill: 'rgba(255,255,255,0.2)', 
                              fontSize: 10,
                              fontFamily: 'JetBrains Mono' 
                            }} 
                          />
                          <Bar 
                            dataKey="value" 
                            radius={[0, 4, 4, 0]} 
                            barSize={12}
                          >
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.value > 80 ? "#00ff66" : entry.value > 60 ? "#8884d8" : "#ff3366"} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* technical stats summary */}
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-8 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 text-neon-human/5 transform rotate-12 transition-transform group-hover:rotate-0 duration-700">
                      <Globe className="w-32 h-32" />
                    </div>
                    <h3 className="text-xs font-mono uppercase tracking-widest text-white/40 mb-8 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4" />
                      Surface Statistics
                    </h3>
                    <div className="grid grid-cols-2 gap-y-8">
                      <div>
                        <span className="text-xs font-mono text-white/40 uppercase block mb-1">DOM Nodes</span>
                        <span className="text-3xl font-bold tracking-tighter">{stats.domNodes}</span>
                      </div>
                      <div>
                        <span className="text-xs font-mono text-white/40 uppercase block mb-1">Unq. Classes</span>
                        <span className="text-3xl font-bold tracking-tighter">{stats.uniqueClasses}</span>
                      </div>
                      <div>
                        <span className="text-xs font-mono text-white/40 uppercase block mb-1">Scripts</span>
                        <span className="text-3xl font-bold tracking-tighter">{stats.scriptCount}</span>
                      </div>
                      <div>
                        <span className="text-xs font-mono text-white/40 uppercase block mb-1">Stylesheets</span>
                        <span className="text-3xl font-bold tracking-tighter">{stats.styleCount}</span>
                      </div>
                    </div>
                    
                    <div className="mt-8 pt-8 border-t border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-neon-human" />
                        <span className="text-sm font-medium tracking-tight">Tailwind Detected</span>
                      </div>
                      <span className={`text-xs font-mono px-2 py-1 rounded ${stats.isTailwind ? 'bg-neon-human/20 text-neon-human' : 'bg-white/10 text-white/40'}`}>
                        {stats.isTailwind ? "AFFIRMATIVE" : "NEGATIVE"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Technical Overview Table */}
                <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-white/40 mb-8 flex items-center gap-2">
                    <Cpu className="w-4 h-4" />
                    Technical Forensics
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between py-3 border-b border-white/5">
                      <span className="text-white/60 text-sm">Site Identity</span>
                      <span className="text-sm font-semibold truncate max-w-[300px]">{stats.title || "Untitled Intelligence"}</span>
                    </div>
                    <div className="flex items-center justify-between py-3 border-b border-white/5">
                      <span className="text-white/60 text-sm">Dev Framework</span>
                      <span className="text-sm font-mono text-neon-human">
                        {stats.isTailwind ? "Tailwind Ecosystem" : "Custom Implementation"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-3 border-b border-white/5">
                      <span className="text-white/60 text-sm">Complexity Level</span>
                      <span className="text-sm font-semibold">
                        {stats.domNodes > 1000 ? "High Complexity" : stats.domNodes > 300 ? "Standard" : "Minimalist / Sparse"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between py-3">
                      <span className="text-white/60 text-sm">Forensic Reliability</span>
                      <div className="flex items-center gap-2">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className={`w-3 h-1 rounded-full ${i <= 4 ? 'bg-neon-human' : 'bg-white/10'}`} />
                          ))}
                        </div>
                        <span className="text-[10px] font-mono text-white/40 uppercase tracking-tighter">High Confidence</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-8 bg-black/40 rounded-xl p-4 border border-white/5 font-mono text-[11px] text-white/40 leading-relaxed max-h-40 overflow-y-auto custom-scrollbar">
                    <div className="flex items-center gap-2 text-neon-human mb-2">
                      <ChevronRight className="w-3 h-3" />
                      <span>ANALYSIS LOGS</span>
                    </div>
                    {result.reasons.map((r, i) => (
                      <div key={i} className="mb-1">
                        [{new Date().toLocaleTimeString()}] SIG_{100 + i}: {r.toUpperCase()}
                      </div>
                    ))}
                    <div>[{new Date().toLocaleTimeString()}] INSPECTION_COMPLETE: ORIGIN_DETERMINED_{result.origin.toUpperCase().replace(/\s/g, '_')}</div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty State */}
        {!result && !analyzing && !loading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-24 text-center text-white/20"
          >
            <div className="flex justify-center gap-12 mb-12 opacity-30">
              <Cpu className="w-12 h-12" />
              <Activity className="w-12 h-12" />
              <Fingerprint className="w-12 h-12" />
            </div>
            <p className="font-mono text-xs uppercase tracking-[0.4em]">Awaiting Targeted Input Request</p>
          </motion.div>
        )}
      </main>

      <footer className="mt-24 border-t border-white/5 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-white/40 text-xs font-mono">
            &copy; 2026 VIBEGUARD ARTIFICIAL INTELLIGENCE LABORATORIES
          </div>
          <div className="flex items-center gap-8 text-white/40 text-xs font-mono uppercase tracking-widest">
            <a href="#" className="hover:text-neon-human transition-colors">Documentation</a>
            <a href="#" className="hover:text-neon-human transition-colors">Agent Signatures</a>
            <a href="#" className="hover:text-neon-human transition-colors">API Access</a>
          </div>
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(0, 255, 102, 0.2);
        }
      `}</style>
    </div>
  );
}
