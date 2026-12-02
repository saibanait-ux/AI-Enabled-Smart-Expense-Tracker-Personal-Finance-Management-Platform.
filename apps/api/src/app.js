const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/auth.routes");
const categoryRoutes = require("./routes/category.routes");
const transactionRoutes = require("./routes/transaction.routes");
const budgetRoutes = require("./routes/budget.routes");
const importRoutes = require("./routes/import.routes");
const ocrRoutes = require("./routes/ocr.routes");
const reportRoutes = require("./routes/report.routes");
const notificationRoutes = require("./routes/notification.routes");

const errorHandler = require("./middleware/errorHandler");

const app = express();

const allowedOrigins = (
  process.env.CORS_ORIGINS || "http://localhost:5173"
).split(",").map(origin => origin.trim());

app.use(helmet());

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    callback(new Error("Origin not allowed by CORS"));
  }
}));

app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: "Too many authentication attempts" }
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    application: "Smart Expense Tracker API"
  });
});

app.use("/auth", authLimiter, authRoutes);
app.use("/categories", categoryRoutes);
app.use("/transactions", transactionRoutes);
app.use("/budgets", budgetRoutes);
app.use("/import", importRoutes);
app.use("/import", ocrRoutes);
app.use("/reports", reportRoutes);
app.use("/notifications", notificationRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "API route not found" });
});

app.use(errorHandler);

module.exports = app;
