const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(" ")[1];

      // Use same fallback secret as authController.js
      const secret = process.env.JWT_SECRET || "fallback_jwt_secret_key_12345";

      // Verify token
      const decoded = jwt.verify(token, secret);

      // Get user from the token ID
      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        return res
          .status(401)
          .json({ success: false, message: "User not found" });
      }

      // Suspended accounts and tokens issued before a forced logout are refused.
      if (req.user.suspended) {
        return res.status(403).json({ success: false, message: "This account has been suspended" });
      }
      if ((decoded.tokenVersion || 0) !== (req.user.tokenVersion || 0)) {
        return res.status(401).json({ success: false, message: "Session expired, please sign in again" });
      }

      return next();
    } catch (error) {
      console.error("❌ Token Verification Failed:", error.message);
      return res
        .status(401)
        .json({ success: false, message: "Not authorized, token failed" });
    }
  }

  if (!token) {
    console.log("❌ Protect Middleware: No token provided in headers");
    return res
      .status(401)
      .json({ success: false, message: "Not authorized, no token" });
  }
};

// Landlords and agents must finish onboarding (and be approved) before
// publishing listings or adding tenants.
const requireApproved = (req, res, next) => {
  if (req.user?.canPublish?.()) return next();
  return res.status(403).json({
    success: false,
    code: "ONBOARDING_REQUIRED",
    message: "Finish onboarding and wait for approval before listing or adding tenants.",
  });
};

// Role authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user.role}' is not authorized to access this route`,
      });
    }
    next();
  };
};

// Sets req.user when a valid token is sent, and carries on as a guest otherwise.
const optionalAuth = async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return next();
  try {
    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET || "fallback_jwt_secret_key_12345");
    const user = await User.findById(decoded.id).select("-password");
    if (user && !user.suspended && (decoded.tokenVersion || 0) === (user.tokenVersion || 0)) req.user = user;
  } catch {
    /* treat as guest */
  }
  return next();
};

module.exports = { protect, authorize, requireApproved, optionalAuth };