const mongoose = require("mongoose");
const User = require("../models/User");
const Property = require("../models/Property");

// @route GET /api/users  (admin) — kept small; the admin dashboard uses /api/admin/users
exports.getUsers = async (req, res) => {
  const users = await User.find().select("name email role createdAt").sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, data: users });
};

// @route GET /api/users/me/saved
exports.getSaved = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "savedProperties",
      populate: { path: "user", select: "name phone role" },
    });
    res.json({ success: true, data: (user.savedProperties || []).filter(Boolean) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/users/me/saved   body: { ids: [...] }  merge guest favourites on sign-in
exports.mergeSaved = async (req, res) => {
  try {
    const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).filter((id) => mongoose.Types.ObjectId.isValid(id)).slice(0, 200);
    const existing = await Property.find({ _id: { $in: ids } }).select("_id").lean();
    await User.updateOne({ _id: req.user._id }, { $addToSet: { savedProperties: { $each: existing.map((p) => p._id) } } });
    return exports.getSaved(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route POST /api/users/me/saved/:propertyId   and DELETE same path
exports.saveProperty = async (req, res) => {
  const { propertyId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(propertyId) || !(await Property.exists({ _id: propertyId }))) {
    return res.status(404).json({ success: false, message: "Property not found." });
  }
  await User.updateOne({ _id: req.user._id }, { $addToSet: { savedProperties: propertyId } });
  res.json({ success: true });
};

exports.unsaveProperty = async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { savedProperties: req.params.propertyId } });
  res.json({ success: true });
};
