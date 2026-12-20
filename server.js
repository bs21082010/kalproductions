require("dotenv").config();
const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cookieParser());

// Mount serverless handlers without pre-consuming the body stream (api/_lib.js json() reads raw chunks)
const apiRoutes = [
  "activity",
  "admin",
  "command",
  "health",
  "jobs",
  "projects",
  "usage"
];

for (const route of apiRoutes) {
  const handler = require(`./api/${route}.js`);
  app.all(`/api/${route}`, (req, res, next) => {
    Promise.resolve(handler(req, res)).catch(next);
  });
}

app.use(express.static(PUBLIC_DIR));
app.get("/{*splat}", (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  if (!res.headersSent) {
    res.status(500).json({ ok: false, error: err && err.message ? err.message : "Internal server error" });
  }
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`AI Movie Studio V4 running at http://127.0.0.1:${PORT}`);
});
