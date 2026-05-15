import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3050;
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:3000";

const app = express();
app.use(express.static(path.join(__dirname, "public")));

app.get("/config.json", (_req, res) => {
  res.json({ backendUrl: BACKEND_URL });
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const server = app.listen(PORT, () => {
  console.log(`Shop DB Inspector: http://localhost:${PORT}`);
  console.log(`Backend API target: ${BACKEND_URL}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is in use. Stop the other process or run: PORT=3051 npm start`
    );
    process.exit(1);
  }
  throw err;
});
