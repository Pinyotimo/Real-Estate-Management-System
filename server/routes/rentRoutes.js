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
router.put("/leases/:id/move-in", c.updateMoveIn);
router.put("/leases/:id/settlement", authorize("landlord", "agent", "admin"), c.proposeSettlement);
router.put("/leases/:id/settlement/respond", c.respondSettlement);
router.put("/leases/:id/settlement/refund", authorize("landlord", "agent", "admin"), c.recordRefund);
router.post("/paystack/initialize", c.paystackInitialize);
router.post("/paystack/verify", c.paystackVerify);

module.exports = router;
