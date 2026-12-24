require("./config/environment");
const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const helmet = require("helmet");
const authRoutes = require("./modules/auth/auth.routes");
const habitRoutes = require("./modules/personal-habits/personal-habits.routes");
const guildRoutes = require("./modules/guilds/guilds.routes");
const progressRoutes = require("./modules/progress/progress.routes");
const adminRoutes = require("./modules/admin/admin.routes");
const db = require("./config/database");
const asyncHandler = require("./shared/async-handler");
const errorHandler = require("./middleware/error-handler");
const notFound = require("./middleware/not-found");
const requireSameOrigin = require("./middleware/require-same-origin");
const { isProduction, trustProxyHops } = require("./config/environment");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", trustProxyHops);

const contentSecurityPolicyDirectives = {
  defaultSrc: ["'self'"],
  baseUri: ["'self'"],
  connectSrc: ["'self'"],
  fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
  formAction: ["'self'"],
  frameAncestors: ["'none'"],
  imgSrc: ["'self'", "data:", "blob:"],
  objectSrc: ["'none'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
};
if (isProduction) contentSecurityPolicyDirectives.upgradeInsecureRequests = [];

app.use(helmet({
  contentSecurityPolicy: { directives: contentSecurityPolicyDirectives },
  hsts: isProduction ? { maxAge: 31536000, includeSubDomains: false } : false,
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
}));
app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
app.use("/api", requireSameOrigin);
app.use(express.json({ limit: "4mb" }));
app.use(express.urlencoded({ extended: false, limit: "32kb" }));

app.get(
  "/api/health",
  asyncHandler(async (req, res) => {
    await db.execute("SELECT 1");
    return res.status(200).json({ status: "ok", database: "connected" });
  }),
);
app.use("/api", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/personal-habits", habitRoutes);
app.use("/api/guilds", guildRoutes);
app.use("/api", progressRoutes);
app.use("/api", notFound);

const frontendDist = path.resolve(
  process.env.FRONTEND_DIST_PATH || path.join(__dirname, "../../Frontend/dist"),
);
if (isProduction && fs.existsSync(path.join(frontendDist, "index.html"))) {
  app.use(express.static(frontendDist, { index: false, maxAge: "1h" }));
  app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
    res.sendFile(path.join(frontendDist, "index.html"));
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
