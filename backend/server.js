require("dotenv").config({ path: require("node:path").join(__dirname, ".env") });
const path = require("node:path");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const connectDB = require("./config/db");
const originGuard = require("./middleware/originMiddleware");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5000")
  .split(",").map((value) => value.trim()).filter(Boolean);
app.use("/api", cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
  maxAge: 600,
}));
app.use("/api", originGuard);

app.get("/api/health", (_req, res) => res.json({ success: true, status: "ok" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/cart", require("./routes/cartRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));

// In development, serve only the existing storefront files for same-origin local use.
if (process.env.NODE_ENV !== "production") {
  const frontendRoot = path.resolve(__dirname, "..");
  const publicFiles = new Set(["app.js", "api.js", "api-config.js", "catalog.js", "store.js", "theme-toggle.js", "store.css", "dark-theme.css", "home.css", "page.css", "theme.css", "reset-password.js", "reset-password.html"]);
  app.get("/", (_req, res) => res.sendFile(path.join(frontendRoot, "index.html")));
  app.get("/:file", (req, res, next) => {
    if (!publicFiles.has(req.params.file)) return next();
    res.sendFile(path.join(frontendRoot, req.params.file));
  });
  const publicFolders = {
    intro: new Set(["intro.css", "intro.js"]),
    "intro-video": new Set(["shopease-intro.mp4", "shopease-intro-720.mp4", "shopease-intro-360.mp4"]),
  };
  app.get("/:folder/:file", (req, res, next) => {
    if (!publicFolders[req.params.folder]?.has(req.params.file)) return next();
    res.sendFile(path.join(frontendRoot, req.params.folder, req.params.file));
  });
}

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET is missing or too short. Set a random secret of at least 32 characters in backend/.env.");
  }
  await connectDB();
  const port = Number(process.env.PORT || 5000);
  app.listen(port, () => console.log(`ShopEase API listening on http://localhost:${port}`));
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error(`Startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
