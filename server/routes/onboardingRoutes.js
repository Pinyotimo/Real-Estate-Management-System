const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const c = require("../controllers/onboardingController");

const router = express.Router();
router.use(protect);
router.get("/me", c.getMyOnboarding);
router.put("/me", authorize("landlord", "agent"), c.submitOnboarding);

module.exports = router;
