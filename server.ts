import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import Parser from "rss-parser";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// RSS Feed parser instance
const rssParser = new Parser({
  customFields: {
    item: ['description'],
  }
});

// Cache for news feed to avoid hitting RTHK too frequently and prevent rate limits
let newsCache: any[] = [];
let lastCacheUpdate = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

// 1. API: Get News from RTHK RSS
app.get("/api/news", async (req, res) => {
  const now = Date.now();
  if (newsCache.length > 0 && (now - lastCacheUpdate) < CACHE_DURATION) {
    return res.json({ source: "cache", items: newsCache });
  }

  try {
    // RTHK International News RSS
    const feed = await rssParser.parseURL("https://rthk9.rthk.hk/rthk/news/rss/c_expressnews_cinternational.xml");
    
    const formattedItems = feed.items.map((item, index) => {
      // Sometimes descriptions have html or are contained in item.contentSnippet or item.description
      const rawContent = item.contentSnippet || item.content || item.description || "";
      // Clean up description if needed
      const cleanContent = rawContent.replace(/<[^>]*>/g, "").trim();

      return {
        id: item.guid || item.link || `rthk-${index}-${Date.now()}`,
        title: item.title || "無標題新聞",
        link: item.link || "https://news.rthk.hk",
        pubDate: item.pubDate || item.isoDate || new Date().toLocaleString(),
        isoDate: item.isoDate || new Date().toISOString(),
        content: cleanContent || "無詳細內容",
      };
    });

    newsCache = formattedItems;
    lastCacheUpdate = now;

    res.json({ source: "live", items: formattedItems });
  } catch (error: any) {
    console.error("Error parsing RTHK RSS URL:", error);
    
    // If we have cached news, fallback to it rather than crashing completely
    if (newsCache.length > 0) {
      return res.json({ source: "stale-cache", items: newsCache, warning: "無法取得最新新聞，暫時顯示快照數據。" });
    }

    res.status(500).json({ 
      error: "Failed to fetch RSS news", 
      message: "網頁目前無法連結至港台 RSS 伺服器，請稍後再試。",
      debug: error.message 
    });
  }
});

// 2. API: Get小V (Investment Expert Little V) Analysis based on selected story
app.post("/api/analyze", async (req, res) => {
  const { title, content, pubDate } = req.body;

  if (!title || !content) {
    return res.status(400).json({ error: "Missing news title or content" });
  }

  // API Key check
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey === "") {
    return res.status(400).json({
      error: "API_KEY_MISSING",
      message: "投資達人小V 的 AI 引擎未啟動。請確認已在系統 Settings > Secrets 面板中設定好您的 GEMINI_API_KEY。 "
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const systemPrompt = `你是一位網上知名的專業投資達人「小V」（Little V），個性睿智、親和，分析市場精準犀利。你的職責是解讀每日國際與財經新聞。
你對國際政治與社會事件擁有敏銳的投資觸覺，總能看出這些宏觀新聞背後隱含的市場動向（如黃金、美金、特定股市板塊、原油、糧食、高科技半導體等）以及給散戶（小股民）的實操建議。

你會以繁體中文（廣東話風格或得體精煉的港台中文口吻，感覺親切專業）進行點評，結尾常用「——小V投資心法分享」等帶有「小V」特色的標誌性說法。

請解析以下新聞：
新聞標題：${title}
新聞時間：${pubDate || "今日"}
新聞詳情：${content}

請嚴格根據以下 JSON 格式回覆：
{
  "summary": "一句起、兩句止，生動精彩地概述這則新聞最核心的內容（精煉版）。",
  "marketImpact": "深度剖析這則新聞對全球或地區金融市場的直接/間接影響。請列出具體可能被影響的資產板塊（如：美股、晶片股、避險黃金、石油期貨、人民幣等）",
  "investmentInsights": "提供給散戶投資者的核心啟示、實用操作避險策略或配置建議。點評要一針見血、具啟發性。",
  "sentiment": "Must be one of: 'Bullish' (看好市場/好消息) or 'Bearish' (利淡/利空/看淡) or 'Neutral' (中性/影響不顯著且兩極分化)",
  "sentimentExplanation": "用一句話解釋為何給予此市場情緒評級。"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: systemPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            marketImpact: { type: Type.STRING },
            investmentInsights: { type: Type.STRING },
            sentiment: { type: Type.STRING },
            sentimentExplanation: { type: Type.STRING }
          },
          required: ["summary", "marketImpact", "investmentInsights", "sentiment", "sentimentExplanation"]
        }
      }
    });

    const resultText = response.text || "{}";
    const resultJson = JSON.parse(resultText);

    res.json(resultJson);
  } catch (error: any) {
    console.error("Gemini analysis error:", error);
    res.status(500).json({
      error: "Gemini analysis failed",
      message: "點評引擎產生異常，小V目前正在重新整理思路中，請稍後再試。",
      debug: error.message
    });
  }
});

// 3. API: Ask follow-up questions to Little V about a specific news item
app.post("/api/chat", async (req, res) => {
  const { title, newsContent, messages } = req.body;

  if (!title || !newsContent || !messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Missing title, newsContent, or messages chain" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey === "") {
    return res.status(400).json({
      error: "API_KEY_MISSING",
      message: "投資達人小V 的對話模組未啟動。請在 Settings > Secrets 面板中設定好您的 GEMINI_API_KEY。"
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    // We can format the history for Gemini generateContent
    // Or we can create an chat logic. We will format contents for gemini-3.5-flash with system guidance.
    const systemInstruction = `你是一位網上知名的專業投資達人「小V」（Little V），個性睿智、親和，分析市場精準犀利。
正在與用戶就這篇新聞進行深入討論：
新聞標題：${title}
新聞原始詳情：${newsContent}

請以「投資達人小V」的身份和繁體中文口吻回答。你要基於金融與投資專家角度，提供充滿投資啟示精闢的答覆。保持風趣幽默、精準敏銳特色。`;

    // Format messages into Content parts
    const contents = messages.map(msg => ({
      role: msg.role === "assistant" ? "model" as const : "user" as const,
      parts: [{ text: msg.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.8,
      }
    });

    res.json({ reply: response.text || "小V 目前有點忙，一隻眼正盯住各國股市大盤，請稍後再問！" });
  } catch (error: any) {
    console.error("Follow up chat error:", error);
    res.status(500).json({
      error: "Chat failed",
      message: "對話引擎有些阻塞，小V可能正在忙於落盤，請等候片刻再試。",
      debug: error.message
    });
  }
});

// Configure Vite or Static Assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[投資達人小V 每日新聞] Full-Stack server running on http://localhost:${PORT}`);
  });
}

startServer();
