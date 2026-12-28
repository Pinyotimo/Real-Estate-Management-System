const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const c = require("../controllers/viewingController");

const router = express.Router();
router.use(protect);

router.post("/", c.requestViewing);
router.get("/mine", c.getMyViewings);
router.get("/manage", authorize("landlord", "agent", "admin"), c.getManagedViewings);
router.put("/:id", c.updateViewing);

module.exports = router;
