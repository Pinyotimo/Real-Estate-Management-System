const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const c = require("../controllers/repairController");

const router = express.Router();
router.use(protect);

router.post("/", authorize("tenant"), c.createRepair);
router.get("/mine", c.getMyRepairs);
router.get("/manage", authorize("landlord", "agent", "admin"), c.getManagedRepairs);
router.put("/:id", authorize("landlord", "agent", "admin"), c.updateRepair);
router.post("/:id/comments", c.commentOnRepair);
router.put("/:id/confirm", c.tenantConfirm);

module.exports = router;
