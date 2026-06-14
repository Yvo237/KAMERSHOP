import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const DIST = path.join(__dirname, "dist");
const PUBLIC_URL = process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;

if (!fs.existsSync(DIST)) {
  console.error("dist/ not found. Run 'npm run build' first.");
  process.exit(1);
}

app.get("/ping", (_req, res) => res.send("pong"));

app.use(express.static(DIST));
app.get("/{*path}", (_req, res) => res.sendFile(path.join(DIST, "index.html")));

app.listen(PORT, () => {
  console.log("KamerShop running on http://0.0.0.0:" + PORT);

  if (PUBLIC_URL.startsWith("http://localhost")) return;

  setInterval(async () => {
    try {
      await fetch(`${PUBLIC_URL}/ping`);
      console.log("Keep-alive ping envoyé");
    } catch { /* le serveur est down, ignoré */ }
  }, 10 * 60 * 1000);
});
