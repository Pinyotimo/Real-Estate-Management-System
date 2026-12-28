const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const { reportListing } = require("../controllers/reportController");

const router = express.Router();
router.post("/", protect, reportListing);

module.exports = router;
