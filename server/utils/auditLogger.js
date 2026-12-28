// server/utils/auditLogger.js
const AuditLog = require("../models/AuditLog");

/**
 * Logs system activity with client network and user metadata
 */
const createAuditLog = async (req, { action, module = "SYSTEM", status = "success", details = {} }) => {
  try {
    // req.ip follows app.set("trust proxy"), so a client can't write a fake address into the log.
    const ipAddress = req.ip || req.socket?.remoteAddress || "0.0.0.0";
      
    const userAgent = req.headers["user-agent"] || "Unknown Device";

    await AuditLog.create({
      user: req.user?._id || null,
      actorName: req.user?.name || "Guest / System",
      email: req.user?.email || "N/A",
      role: req.user?.role || "guest",
      action,
      module,
      ipAddress,
      userAgent,
      status,
      details,
    });
  } catch (error) {
    console.error("❌ Failed to create audit log:", error.message);
  }
};

module.exports = createAuditLog;