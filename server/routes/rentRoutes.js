const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const c = require("../controllers/rentController");

const router = express.Router();
router.use(protect);

router.get("/my", c.getMyRent);
router.get("/manage", authorize("landlord", "agent", "admin"), c.getManagedRent);
router.post("/payments", c.recordPayment);
router.put("/payments/:id/review", authorize("landlord", "agent", "admin"), c.reviewPayment);
router.put("/leases/:id", authorize("landlord", "agent", "admin"), c.updateLeaseTerms);

module.exports = router;
