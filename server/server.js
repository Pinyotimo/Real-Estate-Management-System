require("dotenv").config();
const express = require("express");
const compression = require("compression");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/db");

// The auth code has a development fallback secret. Never run production on it.
if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
  console.error("JWT_SECRET must be set in production.");
  process.exit(1);
}

// 1. Explicitly import models to register schemas with Mongoose on boot
require("./models/User");
require("./models/Property");
require("./models/TenantAssignment"); // Ensure casing matches your actual filename
require("./models/Payment");
require("./models/Complaint");
require("./models/ViewingRequest");

// 2. Import Routes
const authRoutes = require("./routes/authRoutes");
const propertyRoutes = require("./routes/propertyRoutes");
const inquiryRoutes = require("./routes/inquiryRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const agentRoutes = require("./routes/agentRoutes");
const tenantRoutes = require("./routes/tenantRoutes");
const tenantAssignmentRoutes = require("./routes/assignmentRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const rentRoutes = require("./routes/rentRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const repairRoutes = require("./routes/repairRoutes");
const viewingRoutes = require("./routes/viewingRoutes");
const onboardingRoutes = require("./routes/onboardingRoutes");
const reportRoutes = require("./routes/reportRoutes");

// 3. Import Custom Error Middleware
const errorMiddleware = require("./middleware/errorMiddleware");

// Connect to MongoDB, then run the one-off demo seed if SEED_DEMO=true
const seedOnStart = require("./utils/seedOnStart");
connectDB().then(() =>
  seedOnStart().catch((err) => console.error("[seed] Could not run the demo seed:", err.message))
);

// Initialize Express App
const app = express();
app.set("trust proxy", 1);

// Global Middleware
app.use(cors());
// Gzip JSON responses; listing searches shrink to about a fifth.
app.use(compression());
// Paystack's webhook needs the raw body to check its signature, so it's mounted before express.json.
app.post(
  "/api/rent/paystack/webhook",
  express.raw({ type: "application/json", limit: "100kb" }),
  require("./controllers/rentController").paystackWebhook
);
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Cheap check for uptime monitors: answers without touching the database.
app.get("/api/health", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ ok: true, uptime: Math.round(process.uptime()) });
});

// Root Health Check Route
app.get("/", (req, res) => {
  res.send("Oasis Property Management API is running");
});

// API Endpoints
app.use("/api/auth", authRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/inquiries", inquiryRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/agent", agentRoutes);
app.use("/api/tenant", tenantRoutes);
app.use("/api/assignments", tenantAssignmentRoutes); // Fixed variable reference
app.use("/api/notifications", notificationRoutes);
app.use("/api/rent", rentRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/repairs", repairRoutes);
app.use("/api/viewings", viewingRoutes);
app.use("/api/onboarding", onboardingRoutes);
app.use("/api/reports", reportRoutes);

// Error Handling Middleware (must be after routes)
app.use(errorMiddleware);

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on http://127.0.0.1:${PORT}`);
});