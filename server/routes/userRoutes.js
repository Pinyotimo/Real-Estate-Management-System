const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const c = require("../controllers/userController");

const router = express.Router();

router.get("/", protect, authorize("admin"), c.getUsers);
router.get("/me/saved", protect, c.getSaved);
router.put("/me/saved", protect, c.mergeSaved);
router.post("/me/saved/:propertyId", protect, c.saveProperty);
router.delete("/me/saved/:propertyId", protect, c.unsaveProperty);

module.exports = router;
