import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import * as cheerio from "cheerio";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Analyze URL
  app.post("/api/inspect", async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL is required" });

    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (VibeGuard AI Forensics)",
        },
      });

      if (!response.ok) {
        return res.status(response.status).json({ error: `Failed to fetch: ${response.statusText}` });
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      // Extract Statistics
      const scripts = $("script").map((i, el) => ({
        src: $(el).attr("src") || "inline",
        type: $(el).attr("type") || "text/javascript",
        contentSnippet: !$(el).attr("src") ? $(el).text().slice(0, 1000) : null
      })).get();

      const styles = $("style, link[rel='stylesheet']").get().map((el: any) => ({
        src: $(el).attr("href") || "inline",
        contentSnippet: el.tagName === "style" ? $(el).text().slice(0, 1000) : null
      }));

      const metaTags = $("meta").get().map((el) => {
        const attributes: Record<string, string> = {};
        if ("attribs" in el) {
          return (el as any).attribs;
        }
        return attributes;
      });

      const classes = new Set<string>();
      $("[class]").each((i, el) => {
        if ("attribs" in el) {
          const classStr = $(el).attr("class");
          if (classStr) {
            classStr.split(/\s+/).forEach(c => classes.add(c));
          }
        }
      });

      // Sample structure (AI often produces specific structures)
      const structureMap: string[] = [];
      $("*").slice(0, 100).each((i, el) => {
        if ("tagName" in el) {
          structureMap.push((el as any).tagName);
        }
      });

      res.json({
        url,
        stats: {
          scriptCount: scripts.length,
          styleCount: styles.length,
          metaCount: metaTags.length,
          uniqueClasses: classes.size,
          domNodes: $("*").length,
          title: $("title").text(),
          isTailwind: Array.from(classes).some(c => c.includes("-") && c.length > 3), // Naive check
        },
        technicalContext: {
          scripts: scripts.slice(0, 10),
          metaTags: metaTags.slice(0, 20),
          styles: styles.slice(0, 5),
          structureSample: structureMap.join(" > "),
          rawHtmlSample: html.slice(0, 5000), // Limit for context
          popularClasses: Array.from(classes).slice(0, 100),
        }
      });

    } catch (error: any) {
      console.error("Analysis error:", error);
      res.status(500).json({ error: "Interal server error during analysis", details: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`VibeGuard Server running on http://localhost:${PORT}`);
  });
}

startServer();
