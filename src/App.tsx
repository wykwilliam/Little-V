import { useState, useEffect, useRef } from "react";
import { 
  Newspaper, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Search, 
  Sparkles, 
  RefreshCw, 
  ExternalLink, 
  MessageSquare, 
  Send, 
  Info, 
  Calendar, 
  DollarSign, 
  Globe, 
  Flame, 
  Coins, 
  Briefcase, 
  User, 
  ArrowRight,
  ShieldAlert,
  ChevronRight,
  X,
  CheckCircle2,
  HelpCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Markdown from "react-markdown";

// Types
interface NewsItem {
  id: string;
  title: string;
  link: string;
  pubDate: string;
  isoDate: string;
  content: string;
}

interface VAnalysis {
  summary: string;
  marketImpact: string;
  investmentInsights: string;
  sentiment: 'Bullish' | 'Bearish' | 'Neutral';
  sentimentExplanation: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// Helper to determine and fetch high-quality thematic stock/macro photos for news events
function getNewsImage(title: string, content: string, id: string): string {
  const combined = (title + " " + content).toLowerCase();
  
  if (combined.includes("美股") || combined.includes("聯儲局") || combined.includes("納指") || combined.includes("港股") || combined.includes("股市") || combined.includes("股票") || combined.includes("指數") || combined.includes("市場") || combined.includes("期指") || combined.includes("融資") || combined.includes("減息") || combined.includes("加息") || combined.includes("息率") || combined.includes("聯署") || combined.includes("儲備") || combined.includes("財政")) {
    // Elegant candlestick chart photo
    return "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=500&q=80";
  }
  if (combined.includes("半導體") || combined.includes("晶片") || combined.includes("ai") || combined.includes("科技") || combined.includes("人工智慧") || combined.includes("人工智能") || combined.includes("處理器") || combined.includes("電腦") || combined.includes("通訊") || combined.includes("華為") || combined.includes("蘋果") || combined.includes("輝達") || combined.includes("微軟") || combined.includes("谷歌") || combined.includes("英特爾") || combined.includes("台積電")) {
    // Silicon microprocessor processor chip photo
    return "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=80";
  }
  if (combined.includes("黃金") || combined.includes("金價") || combined.includes("貴金屬") || combined.includes("避險") || combined.includes("實物金") || combined.includes("金條") || combined.includes("金磚")) {
    // Glistening physical gold bullion bars photo
    return "https://images.unsplash.com/photo-1610375229632-c7158c33a139?auto=format&fit=crop&w=500&q=80";
  }
  if (combined.includes("石油") || combined.includes("原油") || combined.includes("能源") || combined.includes("天然氣") || combined.includes("煤炭") || combined.includes("電力") || combined.includes("發電") || combined.includes("opec") || combined.includes("油價")) {
    // Industrial oil rig / offshore fuel photo
    return "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=500&q=80";
  }
  if (combined.includes("匯率") || combined.includes("貨幣") || combined.includes("日圓") || combined.includes("日元") || combined.includes("美元") || combined.includes("歐元") || combined.includes("人民幣") || combined.includes("外匯") || combined.includes("貶值") || combined.includes("升值") || combined.includes("央行")) {
    // Banknote fan/global cash photo
    return "https://images.unsplash.com/photo-1502920514313-52581002a659?auto=format&fit=crop&w=500&q=80";
  }
  if (combined.includes("衝突") || combined.includes("地緣") || combined.includes("軍事") || combined.includes("戰爭") || combined.includes("演習") || combined.includes("加沙") || combined.includes("以色列") || combined.includes("伊朗") || combined.includes("烏克蘭") || combined.includes("俄羅斯") || combined.includes("製裁") || combined.includes("北約") || combined.includes("安全理事會") || combined.includes("總統") || combined.includes("大選")) {
    // Backlit geopolitical world globe map photo
    return "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=500&q=80";
  }
  
  // Stable Picsum photo based on title hash for any other global events
  const hash = Math.abs(id.split('').reduce((prev, curr) => (prev << 5) - prev + curr.charCodeAt(0), 0) % 100);
  return `https://picsum.photos/seed/rthk${hash}/500/375`;
}

export default function App() {
  // State
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loadingNews, setLoadingNews] = useState(true);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [newsWarning, setNewsWarning] = useState<string | null>(null);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<'all' | 'Bullish' | 'Bearish' | 'Neutral' | 'analyzed'>('all');

  // Persistence maps (newsId -> analysis / chat history) saved in localStorage
  const [analyses, setAnalyses] = useState<Record<string, VAnalysis>>(() => {
    try {
      const saved = localStorage.getItem("v_analyses");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [chats, setChats] = useState<Record<string, ChatMessage[]>>(() => {
    try {
      const saved = localStorage.getItem("v_chats");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // AI Generation States
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0); // For premium step indicators
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Follow-up chat states
  const [chatInput, setChatInput] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Rotating ticker headlines (simulated macro trends from Little V)
  const tickerItems = [
    "📉 日圓匯率持續拉鋸，進口成本上升利誘避險資產",
    "🚀 美股科技板塊夜盤強勁、AI半導體需求持續突破",
    "📈 黃金期貨觸及歷史阻力位，地緣衝突推升防守配置需求",
    "🛢️ 國際原油庫存下降、中東停火磋商反覆拖累能源期貨",
    "🌾 糧食和化肥出口政策收緊，關注新型農業股龍頭佈局機會",
    "💸 美聯儲表態不急於降息，高息環境下存股防守性更佳"
  ];
  const [currTickerIdx, setCurrTickerIdx] = useState(0);

  // Auto rotate ticker
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrTickerIdx((prev) => (prev + 1) % tickerItems.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  // Fetch news feed on load
  const fetchNews = async () => {
    setLoadingNews(true);
    setNewsError(null);
    setNewsWarning(null);
    try {
      const res = await fetch("/api/news");
      if (!res.ok) {
        throw new Error(`伺服器傳回錯誤: ${res.status}`);
      }
      const data = await res.json();
      setNews(data.items || []);
      
      if (data.warning) {
        setNewsWarning(data.warning);
      }

      // Default select the first news story if none selected
      if (data.items && data.items.length > 0 && !selectedNews) {
        setSelectedNews(data.items[0]);
      }
    } catch (err: any) {
      console.error(err);
      setNewsError(err.message || "未能取得新聞數據，請確認後端伺服器運作正常。");
    } finally {
      setLoadingNews(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  // Sync localStorage
  useEffect(() => {
    localStorage.setItem("v_analyses", JSON.stringify(analyses));
  }, [analyses]);

  useEffect(() => {
    localStorage.setItem("v_chats", JSON.stringify(chats));
  }, [chats]);

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats, selectedNews]);

  // Timer loop for simulation during analysis
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isAnalyzing) {
      setAnalysisStep(0);
      const steps = [1500, 3200, 4800, 6500];
      steps.forEach((timeoutMs, index) => {
        timer = setTimeout(() => {
          setAnalysisStep(index + 1);
        }, timeoutMs);
      });
    }
    return () => clearTimeout(timer);
  }, [isAnalyzing]);

  // Call API to analyze news story
  const triggerAnalysis = async (item: NewsItem) => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisStep(0);
    
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: item.title,
          content: item.content,
          pubDate: item.pubDate
        })
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error === "API_KEY_MISSING") {
          throw new Error("API_KEY_MISSING");
        }
        throw new Error(data.message || "解構新聞失敗");
      }

      // Save analysis
      setAnalyses(prev => ({
        ...prev,
        [item.id]: {
          summary: data.summary,
          marketImpact: data.marketImpact,
          investmentInsights: data.investmentInsights,
          sentiment: data.sentiment,
          sentimentExplanation: data.sentimentExplanation
        }
      }));

      // Initialize default chat welcome message
      setChats(prev => ({
        ...prev,
        [item.id]: [
          {
            role: "assistant",
            content: `你好！我是投資達人小V。這篇關於「${item.title}」的新聞，我已經將其潛在的金融與股票影響點評出來了。你可以隨時點擊下方的快速提問按鈕，或輸入你對此消息的疑惑（如：*這對港股/台積電會有影響嗎？* / *現在買黃金來得及嗎？*），我會為你全方位解答！`
          }
        ]
      }));

    } catch (err: any) {
      console.error(err);
      if (err.message === "API_KEY_MISSING") {
        setAnalysisError("MISSING_KEY");
      } else {
        setAnalysisError(err.message || "點評系統未能回應。");
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Follow-up direct chat message
  const handleSendChat = async (promptText?: string) => {
    const textToSend = promptText || chatInput;
    if (!textToSend.trim() || !selectedNews || sendingChat) return;

    if (!promptText) {
      setChatInput("");
    }

    const currentChats = chats[selectedNews.id] || [];
    const newHistory: ChatMessage[] = [
      ...currentChats,
      { role: "user", content: textToSend }
    ];

    // Optimistically update
    setChats(prev => ({
      ...prev,
      [selectedNews.id]: newHistory
    }));

    setSendingChat(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: selectedNews.title,
          newsContent: selectedNews.content,
          messages: newHistory
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "小V 的對話模組無法連線");
      }

      setChats(prev => ({
        ...prev,
        [selectedNews.id]: [
          ...newHistory,
          { role: "assistant", content: data.reply }
        ]
      }));
    } catch (err: any) {
      console.error(err);
      setChats(prev => ({
        ...prev,
        [selectedNews.id]: [
          ...newHistory,
          { role: "assistant", content: `❌ 對話傳輸中斷：${err.message || "系統核心繁忙"}` }
        ]
      }));
    } finally {
      setSendingChat(false);
    }
  };

  // Filter & search news logic
  const filteredNews = news.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.content.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;

    const analysis = analyses[item.id];
    if (filterType === 'all') return true;
    if (filterType === 'analyzed') return !!analysis;
    
    // Otherwise, match sentiment
    return analysis && analysis.sentiment === filterType;
  });

  // Rapid questions based on news story
  const quickQuestions = [
    "這對美國大盤股市短期內是利空嗎？",
    "若持有港股和黃金，此局勢下如何配置？",
    "哪些關鍵龍頭板塊會迎來直接避險利好？",
    "如果我想在此波段避開黑天鵝，應注意哪項硬指標？"
  ];

  return (
    <div className="min-h-screen flex flex-col antialiased selection:bg-[#cccaa2] selection:text-[#1c1a17]" id="app-root">
      
      {/* 1. TOP MARQUEE TICKER (Premium financial styling) */}
      <div className="w-full bg-[#1c1a17] text-[#cccaa2] text-xs h-9 flex items-center border-b border-[#2d2a25] px-4 overflow-hidden" id="ticker-bar">
        <div className="max-w-7xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono tracking-wider font-bold shrink-0">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            LITTLE V MACRO TICKER // 小V即時宏觀觀點：
          </div>
          <div className="ml-4 flex-1 h-6 relative overflow-hidden hidden sm:block">
            <AnimatePresence mode="wait">
              <motion.div
                key={currTickerIdx}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 flex items-center text-stone-200 font-medium truncate"
              >
                {tickerItems[currTickerIdx]}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="text-[10px] text-stone-400 font-mono tracking-tighter shrink-0 ml-auto pl-4">
            UTC: {new Date().toISOString().substring(11, 19)} | LIVE RTHK FEED
          </div>
        </div>
      </div>

      {/* 2. ELEGANT EDITORIAL MASTHEAD */}
      <header className="border-b-4 border-double border-[#1c1a17] py-6 px-4 bg-[#fbfaf5]" id="editorial-header">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <div className="text-xs uppercase tracking-widest font-bold text-stone-500 font-mono mb-1" id="org-subtitle">
              DAILY GLOBAL MACRO NEWS ANALYSIS • PORTFOLIO LIGHTHOUSE
            </div>
            <h1 className="text-3xl md:text-5xl font-serif font-black tracking-tight flex items-center justify-center md:justify-start gap-3" id="main-brand-title">
              投資達人小V <span className="font-sans font-light text-stone-400">|</span> <span className="text-[#a51d24] font-serif italic font-bold">每日港台新聞點評</span>
            </h1>
            <p className="text-xs text-stone-600 mt-2 max-w-xl font-sans" id="main-brand-desc">
              解讀每日精選國際時事，由專業 AI 投資分析師「小V (Little V)」精準剖析各類宏觀新聞背後的市場板塊影響、風險防範及散戶生存要訣。
            </p>
          </div>

          {/* V Profile Display Card */}
          <div className="flex items-center gap-4 bg-[#f4f2e9] p-4 rounded-xl border border-[#e5e1d4] max-w-sm w-full shadow-sm" id="v-author-profile">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-600 to-amber-900 border-2 border-white flex-shrink-0 flex items-center justify-center shadow-md relative group">
              <span className="text-white font-serif font-black text-2xl tracking-normal">V</span>
              <div className="absolute right-0 bottom-0 bg-emerald-500 border-2 border-white w-4 h-4 rounded-full flex items-center justify-center">
                <span className="block w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 justify-between">
                <span className="font-bold text-sm text-stone-900">投資導航員「小V」</span>
                <span className="bg-[#1c1a17] text-white text-[9px] px-1.5 py-0.5 rounded font-mono">SENIOR</span>
              </div>
              <p className="text-[11px] text-stone-600 mt-0.5 line-clamp-2">
                "宏觀風雲變、即是身家起伏時！避開黑天鵝，緊握大趨勢。"
              </p>
              <div className="flex gap-2 mt-1.5">
                <span className="text-[9px] text-[#a51d24] font-bold font-mono">#財經解碼</span>
                <span className="text-[9px] text-emerald-800 font-bold font-mono">#宏觀投策略</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 3. CONTENT ZONE GRID */}
      <main className="flex-1 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden" id="app-workspace">
        
        {/* LEFT COLUMN: NEWS BOARD (cols: 4) */}
        <div className="lg:col-span-4 border-r border-[#e5e1d4] bg-[#faf9f3] flex flex-col h-[calc(100vh-170px)] sm:h-[650px] lg:h-[calc(100vh-180px)] min-h-[500px]" id="sidebar-panel">
          
          {/* Header Actions of Sidebar */}
          <div className="p-4 border-b border-[#e5e1d4] bg-[#f4f2e9] shrink-0" id="sidebar-tools">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-[#1c1a17] font-semibold text-sm">
                <Newspaper className="w-4 h-4 text-[#a51d24]" />
                <span>RTHK 國際大新聞直播源</span>
              </div>
              <button 
                onClick={fetchNews} 
                disabled={loadingNews}
                className="p-1.5 hover:bg-[#e4e1d1] disabled:opacity-50 transition rounded-md text-stone-700"
                title="重整新聞源"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingNews ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Search inputs */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋昨日、今日環球新聞..."
                className="w-full text-xs pl-8 pr-3 py-2 bg-white border border-[#e4e1d1] rounded-lg focus:outline-none focus:border-[#1c1a17] placeholder-stone-400"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Categories filter */}
            <div className="flex flex-wrap gap-1 mt-3" id="filters-container">
              <button 
                onClick={() => setFilterType('all')}
                className={`text-[10px] px-2 py-1 rounded transition font-medium ${filterType === 'all' ? 'bg-[#1c1a17] text-white' : 'bg-transparent text-stone-600 hover:bg-[#e5e1d4]'}`}
              >
                全部 ({news.length})
              </button>
              <button 
                onClick={() => setFilterType('Bullish')}
                className={`text-[10px] px-2 py-1 rounded transition font-medium text-emerald-800 ${filterType === 'Bullish' ? 'bg-emerald-100 border border-emerald-300 font-bold' : 'bg-stone-100 hover:bg-[#e5e1d4]'}`}
              >
                📈 看好
              </button>
              <button 
                onClick={() => setFilterType('Bearish')}
                className={`text-[10px] px-2 py-1 rounded transition font-medium text-red-800 ${filterType === 'Bearish' ? 'bg-red-100 border border-red-300 font-bold' : 'bg-stone-100 hover:bg-[#e5e1d4]'}`}
              >
                📉 看淡
              </button>
              <button 
                onClick={() => setFilterType('Neutral')}
                className={`text-[10px] px-2 py-1 rounded transition font-medium text-stone-800 ${filterType === 'Neutral' ? 'bg-stone-200 border border-stone-300 font-bold' : 'bg-stone-100 hover:bg-[#e5e1d4]'}`}
              >
                ⚖️ 中性
              </button>
              <button 
                onClick={() => setFilterType('analyzed')}
                className={`text-[10px] px-2 py-1 rounded transition font-medium text-stone-800 ${filterType === 'analyzed' ? 'bg-[#cccaa2] border border-[#b8b68f] font-bold text-stone-900' : 'bg-stone-100 hover:bg-[#e5e1d4]'}`}
              >
                💡 已點評 ({Object.keys(analyses).length})
              </button>
            </div>
          </div>

          {/* Warning Banner */}
          {newsWarning && (
            <div className="bg-amber-50 text-amber-900 px-4 py-2 border-b border-amber-100 flex items-center gap-2 text-xs">
              <Info className="w-3.5 h-3.5 shrink-0 text-amber-600" />
              <p className="truncate">{newsWarning}</p>
            </div>
          )}

          {/* Real News Items List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#e5e1d4] pb-4" id="news-scrollway">
            {loadingNews ? (
              <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
                <RefreshCw className="w-8 h-8 text-[#a51d24] animate-spin mb-3" />
                <p className="text-xs text-stone-600 font-medium">港台 Express 國際新聞拉取中...</p>
                <span className="text-[10px] text-stone-400 mt-1">正在連線至 rthk9.rthk.hk 公開廣播頻道</span>
              </div>
            ) : newsError ? (
              <div className="p-6 text-center">
                <ShieldAlert className="w-8 h-8 text-red-500 mx-auto mb-2" />
                <p className="text-xs font-bold text-stone-900">{newsError}</p>
                <p className="text-[10px] text-stone-500 mt-2 px-3">
                  港台伺服器有時存在同源存取保護，雖然我們利用後端伺服器進行代理，若依舊暫時中斷，可點擊重整。
                </p>
                <button
                  onClick={fetchNews}
                  className="mt-4 text-xs font-bold bg-[#1c1a17] text-white px-3 py-1.5 rounded hover:bg-stone-800 transition"
                >
                  再次嘗試載入
                </button>
              </div>
            ) : filteredNews.length === 0 ? (
              <div className="p-8 text-center text-stone-500 text-xs">
                {searchQuery || filterType !== 'all' ? (
                  <p>在此篩選條件下，無匹配的新聞文章項目。</p>
                ) : (
                  <p>今日無符合的新聞直達排期。</p>
                )}
              </div>
            ) : (
              filteredNews.map((item) => {
                const isSelected = selectedNews?.id === item.id;
                const analysis = analyses[item.id];
                
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedNews(item)}
                    className={`p-4 cursor-pointer text-left transition duration-250 relative ${
                      isSelected 
                        ? 'bg-[#f0ede1] border-l-4 border-l-[#a51d24]' 
                        : 'hover:bg-[#f6f4eb]'
                    }`}
                  >
                    <div className="flex gap-3 items-start justify-between">
                      <div className="flex-1 min-w-0">
                        {/* Sentiment Tag & Time */}
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-mono text-stone-500 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-stone-400" />
                            {item.pubDate.replace(/GMT\+0000|GMT/g, '').trim()}
                          </span>

                          {/* Display analyzed status badge */}
                          {analysis && (
                            <div className="flex items-center gap-1 shrink-0">
                              {analysis.sentiment === "Bullish" && (
                                <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.5 rounded font-bold flex items-center gap-0.5 border border-emerald-200">
                                  <TrendingUp className="w-2.5 h-2.5" /> 看好
                                </span>
                              )}
                              {analysis.sentiment === "Bearish" && (
                                <span className="bg-rose-100 text-rose-800 text-[9px] px-1.5 py-0.5 rounded font-bold flex items-center gap-0.5 border border-rose-200">
                                  <TrendingDown className="w-2.5 h-2.5" /> 看淡
                                </span>
                              )}
                              {analysis.sentiment === "Neutral" && (
                                <span className="bg-amber-100 text-amber-800 text-[9px] px-1.5 py-0.5 rounded font-bold flex items-center gap-0.5 border border-amber-200">
                                  <Minus className="w-2.5 h-2.5" /> 中性
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <h3 className={`text-xs md:text-sm font-semibold tracking-tight leading-snug line-clamp-2 ${
                          isSelected ? 'text-[#a51d24]' : 'text-stone-900'
                        }`}>
                          {item.title}
                        </h3>
                        
                        <p className="text-[11px] text-stone-500 mt-1 line-clamp-2 leading-relaxed">
                          {item.content}
                        </p>
                      </div>

                      {/* Premium Compact Thumbnail image */}
                      <div className="w-20 h-15 shrink-0 rounded-lg overflow-hidden border border-[#e5e1d4]/80 bg-[#fafcf0] shadow-sm relative group">
                        <img 
                          src={getNewsImage(item.title, item.content, item.id)} 
                          alt="新聞事態模擬"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover grayscale-[15%] group-hover:grayscale-0 group-hover:scale-105 transition duration-350"
                        />
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center mt-2 text-[10px] text-stone-400">
                      <span>港台國際新聞網</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: STAGE OF NEWS & CHAT (cols: 8) */}
        <div className="lg:col-span-8 flex flex-col h-[calc(100vh-170px)] sm:h-[650px] lg:h-[calc(100vh-180px)] min-h-[500px]" id="stage-panel">
          <AnimatePresence mode="wait">
            {selectedNews ? (
              <motion.div 
                key={selectedNews.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="flex-1 overflow-y-auto flex flex-col"
                id="news-reader-container"
              >
                {/* 1. ORIGINAL NEWS DETAILS CONTAINER */}
                <div className="p-6 border-b border-[#e5e1d4] bg-white text-left" id="news-details-section">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="bg-[#a51d24] text-white text-[10px] px-2 py-0.5 text-xs font-bold uppercase font-mono tracking-wider">
                        RTHK LIVE
                      </span>
                      <span className="text-xs text-stone-500 font-mono">
                        發佈時間: {selectedNews.pubDate}
                      </span>
                    </div>
                    <a 
                      href={selectedNews.link} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-stone-500 hover:text-[#a51d24] text-xs font-semibold flex items-center gap-1 border-b border-dotted border-stone-400 hover:border-[#a51d24] transition pb-0.5"
                    >
                      <span>閱讀港台原網網頁</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <h2 className="text-xl md:text-2xl font-serif font-black tracking-tight leading-tight text-stone-900 hover:text-stone-800 transition">
                    {selectedNews.title}
                  </h2>

                  {/* Elegant Banner Image for Selected Event */}
                  <div className="mt-4 w-full h-48 md:h-64 rounded-xl overflow-hidden border border-[#e5e1d4] relative shadow-sm bg-stone-100">
                    <img 
                      src={getNewsImage(selectedNews.title, selectedNews.content, selectedNews.id)} 
                      alt={selectedNews.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex items-end p-4">
                      <div className="flex items-center gap-2">
                        <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse"></span>
                        <p className="text-stone-100 text-xs font-mono font-medium tracking-wide drop-shadow-md">
                          DATELINE PHOTO // 投資解碼實時配圖
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 text-sm text-stone-700 leading-relaxed max-w-4xl bg-[#faf9f5] border border-[#e8e4db] p-4 rounded-xl">
                    <p className="font-sans font-normal antialiased">
                      {selectedNews.content}
                    </p>
                  </div>
                </div>

                {/* 2. AI COMMENT CONTAINER (THE CORE THEME - LITTLE V ADVISORY) */}
                <div className="p-6 bg-[#faf9f3] border-b border-[#e5e1d4] text-left relative flex-1" id="v-analysis-view">
                  
                  {/* Title of Advisory Column */}
                  <div className="flex items-center justify-between border-b border-[#e5e1d4] pb-3 mb-6">
                    <span className="font-serif font-black text-stone-900 flex items-center gap-2 tracking-tight">
                      <Sparkles className="w-5 h-5 text-amber-500 animate-spin" />
                      小V の 投行視角精淮點評欄目
                    </span>
                    <span className="text-[11px] font-mono font-bold text-stone-500">
                      V-INVEST INTEL ENGINE
                    </span>
                  </div>

                  {/* ANALYSIS DECIDER */}
                  {analyses[selectedNews.id] ? (
                    // Display existing analysis inside spectacular bento box
                    <VAdvisoryViewer 
                      analysis={analyses[selectedNews.id]} 
                      chats={chats[selectedNews.id] || []}
                      onSendChat={handleSendChat}
                      chatInput={chatInput}
                      setChatInput={setChatInput}
                      sendingChat={sendingChat}
                      chatEndRef={chatEndRef}
                      quickQuestions={quickQuestions}
                    />
                  ) : (
                    // Analysis Call To Action (un-analyzed item)
                    <div className="py-12 px-6 flex flex-col items-center justify-center text-center max-w-2xl mx-auto" id="un-analyzed-screen">
                      
                      {/* Big graphic placeholder of V */}
                      <div className="mb-4 relative">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#1c1a17] to-amber-950 flex items-center justify-center border-4 border-[#e5e1d4] shadow-md">
                          <Sparkles className="w-7 h-7 text-amber-400" />
                        </div>
                        <div className="absolute -right-2 -bottom-1 bg-[#1a3a2a] text-[#aef0c8] font-bold text-[9px] px-2 py-0.5 rounded-full border border-[#aef0c8]/20 tracking-tighter">
                          AI READY
                        </div>
                      </div>

                      <h3 className="text-base font-bold text-stone-900 mb-2">
                        小V正在盯盤中，正等候您的調遣點評！
                      </h3>
                      <p className="text-xs text-stone-600 leading-relaxed mb-6">
                        這則宏觀國際事件中，可能暗含黃金價格波動、產業鏈轉移、股票震盪，甚至潛在的對沖機會。
                        點擊下方，開啟「小V專屬投資觀點與操作指令」！
                      </p>

                      {isAnalyzing ? (
                        /* Pulsing loading state */
                        <div className="w-full max-w-md bg-white border border-[#e5e1d4] p-5 rounded-2xl shadow-sm space-y-4">
                          <div className="flex items-center gap-3">
                            <span className="animate-spin text-amber-600"><RefreshCw className="w-5 h-5" /></span>
                            <span className="text-xs font-bold text-[#1c1a17] text-left">
                              {analysisStep === 0 && "① 正在建立港台新聞與美股核心標的關聯..."}
                              {analysisStep === 1 && "② 分析國家地緣局勢對大宗商品及貨幣衝擊..."}
                              {analysisStep === 2 && "③ 正在拆解高科技、晶片及實體供應鏈投資關卡..."}
                              {analysisStep === 3 && "④ 編排散戶（小股民）保本防守策略與精妙心法..."}
                              {analysisStep >= 4 && "⑤ 最終校對完成，觀點正在投射中..."}
                            </span>
                          </div>
                          
                          {/* Animated progress bar */}
                          <div className="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
                            <motion.div 
                              initial={{ width: "3%" }}
                              animate={{ width: `${(analysisStep + 1) * 20}%` }}
                              transition={{ duration: 1.5, ease: "easeInOut" }}
                              className="bg-amber-600 h-full rounded-full"
                            />
                          </div>
                          <span className="text-[10px] text-stone-400 block text-right font-mono">
                            EMIT TIME STAGE: {analysisStep + 1}/5
                          </span>
                        </div>
                      ) : (
                        /* High impact invocation button */
                        <div className="flex flex-col gap-3 w-full max-w-sm">
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => triggerAnalysis(selectedNews)}
                            className="w-full bg-[#1c1a17] hover:bg-[#a51d24] text-white p-4 rounded-xl flex items-center justify-center gap-2 font-bold text-sm shadow-md transition duration-300"
                            id="trigger-advisory-btn"
                          >
                            <Sparkles className="w-4.5 h-4.5 text-amber-300" />
                            <span>召喚小V 深度點評新聞投資價值</span>
                            <ArrowRight className="w-4 h-4" />
                          </motion.button>
                          
                          {analysisError === "MISSING_KEY" ? (
                            <div className="bg-red-50 text-red-900 border border-red-200 p-3 rounded-lg text-xs flex gap-2 text-left">
                              <ShieldAlert className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                              <p>
                                <strong>API 金鑰未設定：</strong> 後端伺服器未檢測到有效的 `GEMINI_API_KEY`。請點擊右上角或左下方的 <strong>Settings (設定) &gt; Secrets</strong> 面板新增金鑰（只需貼上，系統即可一鍵套用，無需修改原始碼）。
                              </p>
                            </div>
                          ) : analysisError ? (
                            <p className="text-red-600 text-xs font-mono">
                              ⚠️ 出錯了: {analysisError}
                            </p>
                          ) : null}
                        </div>
                      )}
                    </div>
                  )}

                </div>
              </motion.div>
            ) : (
              // Master Empty state
              <div className="flex-1 flex flex-col items-center justify-center text-center p-10 bg-[#faf9f3]" id="master-empty-stage">
                <Newspaper className="w-14 h-14 text-stone-300 mb-4" />
                <h3 className="text-lg font-bold text-stone-900 font-serif">港台國際每日新聞集</h3>
                <p className="text-xs text-stone-600 max-w-md mt-1">
                  請在左側欄目中選擇任意一篇新聞。投行大腦「小V」將為您詳細梳理其下的政經格局，指點迷津，並點對點解密您的投資路徑。
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>

      </main>

      {/* 4. FOOTER CRADLE */}
      <footer className="bg-[#1c1a17] text-[#e5e1d4] border-t border-stone-850 py-6 px-4 shrink-0 text-center" id="app-footer">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <div className="text-stone-400 font-sans">
            © 2026 投資達人小V 每日財經版權所有 | RTHK 港台新聞廣播源 XML 接口自動同步
          </div>
          <div className="flex items-center gap-6 font-mono text-stone-500">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> ENGINE STATUS: ONLINE
            </span>
            <span>MODEL: GEMINI 3.5 FLASH</span>
          </div>
        </div>
      </footer>

    </div>
  );
}

// BENTO-BOX COMPONENT FOR V DEEP ANALYSIS
function VAdvisoryViewer({
  analysis,
  chats,
  onSendChat,
  chatInput,
  setChatInput,
  sendingChat,
  chatEndRef,
  quickQuestions
}: {
  analysis: VAnalysis;
  chats: ChatMessage[];
  onSendChat: (str?: string) => void;
  chatInput: string;
  setChatInput: (s: string) => void;
  sendingChat: boolean;
  chatEndRef: React.RefObject<HTMLDivElement | null>;
  quickQuestions: string[];
}) {
  return (
    <div className="space-y-6" id="bento-box-view">
      
      {/* SECTION 1: SENTIMENT PILL BANNER & SUMMARY */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4" id="bento-row-1">
        
        {/* SENTIMENT BOARD (md: 4) */}
        <div className="md:col-span-4 bg-white border border-[#e5e1d4] p-5 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden">
          
          <div className="absolute right-0 top-0 translate-x-3 -translate-y-3 opacity-10">
            {analysis.sentiment === 'Bullish' && <TrendingUp className="w-24 h-24 text-emerald-600" />}
            {analysis.sentiment === 'Bearish' && <TrendingDown className="w-24 h-24 text-rose-600" />}
            {analysis.sentiment === 'Neutral' && <Minus className="w-24 h-24 text-amber-600" />}
          </div>

          <div>
            <span className="text-[9px] font-mono font-black text-stone-400 block tracking-wider uppercase mb-1">
              MARKET SENTIMENT VIBE
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-xs text-stone-500 font-bold">小V定義為：</span>
              {analysis.sentiment === 'Bullish' && (
                <span className="text-xl font-black text-emerald-700 tracking-tight flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
                  <TrendingUp className="w-5 h-5 shrink-0" />
                  市場看好 (Bullish)
                </span>
              )}
              {analysis.sentiment === 'Bearish' && (
                <span className="text-xl font-black text-rose-700 tracking-tight flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100">
                  <TrendingDown className="w-5 h-5 shrink-0" />
                  市場看淡 (Bearish)
                </span>
              )}
              {analysis.sentiment === 'Neutral' && (
                <span className="text-xl font-black text-amber-700 tracking-tight flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100">
                  <Minus className="w-5 h-5 shrink-0" />
                  中性觀點 (Neutral)
                </span>
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-[#f2f0e6] pt-3">
            <span className="text-[10px] text-stone-500 font-bold block mb-1">情緒立論要旨：</span>
            <p className="text-xs text-stone-700 italic leading-relaxed">
              「{analysis.sentimentExplanation}」
            </p>
          </div>
        </div>

        {/* SUMMARY BOARD (md: 8) */}
        <div className="md:col-span-8 bg-white border border-[#e5e1d4] p-5 rounded-2xl shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-[9px] font-mono font-black text-stone-400 block tracking-wider uppercase mb-1 flex items-center gap-1">
              <Newspaper className="w-3.5 h-3.5 text-stone-500" />
              BRIEFING / 新聞核心概述
            </span>
            <h3 className="text-sm font-bold text-[#1c1a17] mb-2 leading-snug">
              小V 簡報今日時事痛點：
            </h3>
            <p className="text-xs text-stone-800 leading-relaxed font-sans">
              {analysis.summary}
            </p>
          </div>

          <div className="mt-4 flex items-center gap-2 bg-[#faf9f3] p-2.5 rounded-xl border border-[#e5e1d4]/60 text-[10px] text-[#a51d24] font-bold">
            <Coins className="w-4 h-4 shrink-0 text-amber-600" />
            宏觀資本眼光：我們不僅看新聞，更看資金在暗處的異動。
          </div>
        </div>

      </div>

      {/* SECTION 2: DEEP ADVISORY BENTO BOXES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="bento-row-2">
        
        {/* IMPACT OF GLOBAL ASSETS */}
        <div className="bg-white border border-[#e5e1d4] p-5 rounded-2xl shadow-sm text-left">
          <span className="text-[9px] font-mono font-black text-stone-400 block tracking-wider uppercase mb-2 flex items-center gap-1">
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            ASSETS IMPACT / 全球金融與資產影響剖析
          </span>
          <div className="prose prose-sm max-w-none text-xs text-stone-850 leading-relaxed font-sans">
            <div className="slate-markdown-body">
              <Markdown>{analysis.marketImpact}</Markdown>
            </div>
          </div>
        </div>

        {/* REVELATION / PORTFOLIO DIRECTIVE */}
        <div className="bg-[#1c1a17] text-white border border-[#2d2a25] p-5 rounded-2xl shadow-md text-left">
          <span className="text-[9px] font-mono font-black text-amber-400 block tracking-wider uppercase mb-2 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            LITTLE V ADVISORY / 小V散戶操作啟示錄
          </span>
          <div className="prose prose-sm max-w-none text-xs text-stone-100 leading-relaxed font-serif">
            <div className="slate-markdown-body font-sans text-stone-200">
              <Markdown>{analysis.investmentInsights}</Markdown>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-stone-800 flex justify-between items-center text-[10px] text-stone-400 font-mono">
            <span>SIGNATURE: 投資達人小V</span>
            <span className="italic">「手中有糧、心中不慌」</span>
          </div>
        </div>

      </div>

      {/* SECTION 3: INTERACTIVE FORUM - TALK DIRECTLY WITH V */}
      <div className="bg-[#fcfbf9] border border-[#cccaa2] rounded-2xl p-5 shadow-sm space-y-4" id="chat-interactive-box">
        
        <div className="flex items-center justify-between border-b border-[#e5e1d4] pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping shrink-0" />
            <span className="font-serif font-black text-sm text-[#1c1a17] flex items-center gap-1">
              <MessageSquare className="w-4 h-4 text-stone-700" />
              就地追問小V (港股、美股、買賣策略隨便聊)
            </span>
          </div>
          <span className="text-[10px] font-mono bg-[#cccaa2]/40 text-[#121211] px-2 py-0.5 rounded font-black">
            LIVE ADVISIST CHAT
          </span>
        </div>

        {/* Chat Scrolling viewport */}
        <div className="bg-white border border-[#e5e1d4] rounded-xl h-60 overflow-y-auto p-4 space-y-3" id="chats-dialogue">
          {chats.map((message, index) => {
            const isV = message.role === "assistant";
            return (
              <div 
                key={index} 
                className={`flex gap-3 max-w-[85%] ${isV ? 'mr-auto text-left' : 'ml-auto flex-row-reverse text-right'}`}
              >
                {/* Visual Circle Indicator */}
                <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold font-serif font-black ${
                  isV ? 'bg-[#1c1a17] text-[#cccaa2]' : 'bg-[#e5e1d4] text-stone-800'
                }`}>
                  {isV ? "V" : "U"}
                </div>
                
                {/* Chat bubble body */}
                <div className={`p-3 rounded-2xl text-xs leading-relaxed ${
                  isV 
                    ? 'bg-[#f4f2e9] text-stone-800 rounded-tl-sm' 
                    : 'bg-[#a51d24] text-white rounded-tr-sm'
                }`}>
                  <div className="slate-markdown-body whitespace-pre-line">
                    <Markdown>{message.content}</Markdown>
                  </div>
                </div>
              </div>
            );
          })}
          {sendingChat && (
            <div className="flex gap-3 max-w-[80%] mr-auto text-left">
              <div className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold font-serif font-black bg-[#1c1a17] text-[#cccaa2]">
                V
              </div>
              <div className="p-3 bg-[#f4f2e9] text-stone-500 rounded-2xl rounded-tl-sm text-xs italic flex items-center gap-1.5 shadow-sm">
                <span className="w-1.5 h-1.5 bg-stone-500 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-stone-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-1.5 h-1.5 bg-stone-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                <span>小V正在翻查期貨即時報價並構思觀點中...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Quick query tags */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-bold text-stone-500 block">⚡ 快速熱門提問 (點擊直接諮詢)：</span>
          <div className="flex flex-wrap gap-1.5">
            {quickQuestions.map((q, qidx) => (
              <button
                key={qidx}
                type="button"
                onClick={() => onSendChat(q)}
                disabled={sendingChat}
                className="text-[10px] bg-[#fdfdfc] border border-stone-300 hover:border-[#a51d24] hover:bg-[#faf9f3] text-stone-700 px-2.5 py-1 rounded-full transition font-sans font-medium text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input box */}
        <div className="flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSendChat()}
            placeholder="向小V追問：這事件對港股/半導體/黃金/美股會有何具體關聯？"
            disabled={sendingChat}
            className="flex-1 text-xs border border-[#cccaa2] rounded-xl px-4 py-3 focus:outline-none bg-white focus:ring-1 focus:ring-[#a51d24] disabled:opacity-50"
          />
          <button
            onClick={() => onSendChat()}
            disabled={sendingChat || !chatInput.trim()}
            className="bg-[#1c1a17] hover:bg-[#a51d24] disabled:opacity-40 text-white px-4 py-3 rounded-xl transition flex items-center justify-center shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

      </div>

    </div>
  );
}
