const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const { getTenantOverview } = require("../controllers/tenantController");
const { recordPayment } = require("../controllers/rentController");
const { createRepair } = require("../controllers/repairController");

router.get("/overview", protect, getTenantOverview);
// Older endpoints, now backed by the rent ledger and repairs modules
router.post("/pay", protect, recordPayment);
router.post("/complaints", protect, createRepair);

module.exports = router;
