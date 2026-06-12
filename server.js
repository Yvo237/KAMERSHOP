import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const DIST = path.join(__dirname, "dist");

if (!fs.existsSync(DIST)) {
  console.error("❌ dist/ introuvable. Lancez 'npm run build' d'abord.");
  process.exit(1);
}

app.use(express.static(DIST));
app.get("*", (_req, res) => res.sendFile(path.join(DIST, "index.html")));

app.listen(PORT, () => {
  console.log(`✅ KamerShop en prod sur http://0.0.0.0:${PORT}`);
});
