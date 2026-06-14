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
  console.error("dist/ not found. Run 'npm run build' first.");
  process.exit(1);
}

app.use(express.static(DIST));
app.get("/{*path}", (_req, res) => res.sendFile(path.join(DIST, "index.html")));

app.listen(PORT, () => {
  console.log("KamerShop running on http://0.0.0.0:" + PORT);
});
