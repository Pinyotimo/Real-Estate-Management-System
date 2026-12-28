const User = require('../models/User');
const ListingReport = require('../models/ListingReport');
const Property = require('../models/Property');
const Inquiry = require('../models/Inquiry'); // Assumes Inquiry model exists

const createAuditLog = require('../utils/auditLogger');
const AuditLog = require('../models/AuditLog');

const ROLES = ['tenant', 'landlord', 'agent', 'admin'];
const audit = (req, action, status = 'success') => createAuditLog(req, { action, module: 'ADMIN', status });

// @desc    Get system-wide summary metrics
// @route   GET /api/admin/stats
// @access  Private (Admin only)
const getAdminStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalAgents = await User.countDocuments({ role: 'agent' });
    const totalTenants = await User.countDocuments({ role: 'tenant' });
    const totalProperties = await Property.countDocuments();
    const totalInquiries = await Inquiry.countDocuments();
    const [totalLandlords, availableProperties, occupiedProperties, pendingApprovals, openReports] = await Promise.all([
      User.countDocuments({ role: 'landlord' }),
      Property.countDocuments({ status: 'available', hidden: { $ne: true } }),
      Property.countDocuments({ status: 'occupied' }),
      User.countDocuments({ role: { $in: ['landlord', 'agent'] }, 'onboarding.status': 'pending' }),
      ListingReport.countDocuments({ status: 'open' }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalAgents,
        totalTenants,
        totalProperties,
        totalInquiries,
        totalLandlords,
        availableProperties,
        occupiedProperties,
        pendingApprovals,
        openReports,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all users list
// @route   GET /api/admin/users
// @access  Private (Admin only)
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ suspended: { $ne: true } })
      .select('-password')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get suspended users list
// @route   GET /api/admin/users/suspended
// @access  Private (Admin only)
const getSuspendedUsers = async (req, res) => {
  try {
    const users = await User.find({ suspended: true })
      .select('-password')
      .sort({ suspendedAt: -1, updatedAt: -1 });
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update user role
// @route   PUT /api/admin/users/:id/role
// @access  Private (Admin only)
const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!ROLES.includes(role)) {
      return res.status(400).json({ success: false, message: 'Choose tenant, landlord, agent or admin.' });
    }
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "You can't change your own role." });
    }
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.role = role;
    await user.save();
    await audit(req, `Changed ${user.email}'s role to ${role}`, 'warning');

    res.status(200).json({ success: true, message: `User role updated to ${role}`, data: { _id: user._id, name: user.name, email: user.email, role: user.role, suspended: user.suspended } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Suspend user account and invalidate their sessions
// @route   PUT /api/admin/users/:id/suspend
// @access  Private (Admin only)
const suspendUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Admins cannot suspend their own account' });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.suspended = true;
    user.suspendedAt = new Date();
    user.tokenVersion += 1;
    await user.save();
    await audit(req, `Suspended ${user.email}`, 'warning');

    res.status(200).json({ success: true, message: 'User suspended successfully', data: { _id: user._id, name: user.name, email: user.email, role: user.role, suspended: user.suspended } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Unsuspend user account
// @route   PUT /api/admin/users/:id/unsuspend
// @access  Private (Admin only)
const unsuspendUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.suspended = false;
    user.suspendedAt = null;
    await user.save();
    await audit(req, `Unsuspended ${user.email}`);

    res.status(200).json({ success: true, message: 'User unsuspended successfully', data: { _id: user._id, name: user.name, email: user.email, role: user.role, suspended: user.suspended } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Invalidate all active sessions
// @route   POST /api/admin/force-logout-all
// @access  Private (Admin only)
const forceLogoutAll = async (req, res) => {
  try {
    await User.updateMany({ _id: { $ne: req.user._id } }, { $inc: { tokenVersion: 1 } });
    await audit(req, 'Signed out every user', 'warning');

    res.status(200).json({ success: true, message: 'All sessions invalidated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get recent admin audit activity
// @route   GET /api/admin/audit-logs
// @access  Private (Admin only)
const getAuditLogs = async (req, res) => {
  try {
    const filter = req.query.module ? { module: String(req.query.module).toUpperCase() } : {};
    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 100, 500)).lean();
    res.status(200).json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete user account
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin only)
const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "You can't delete your own account here." });
    }
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await user.deleteOne();
    await audit(req, `Deleted user ${user.email}`, 'warning');
    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAdminStats,
  getAllUsers,
  getSuspendedUsers,
  updateUserRole,
  suspendUser,
  unsuspendUser,
  forceLogoutAll,
  getAuditLogs,
  deleteUser,
};
