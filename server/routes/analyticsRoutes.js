const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const { getAnalytics } = require("../controllers/analyticsController");

const router = express.Router();
router.get("/", protect, authorize("landlord", "agent", "admin"), getAnalytics);

module.exports = router;
