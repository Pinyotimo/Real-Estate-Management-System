const { managedPropertyFilter } = require('../utils/access');
const Property = require('../models/Property');
const Expense = require('../models/Expense');
const Inquiry = require('../models/Inquiry');
const User = require('../models/User');
const TenantAssignment = require('../models/TenantAssignment');
const Payment = require('../models/Payment');
const Complaint = require('../models/Complaint');
const { buildLedger } = require('../utils/ledger');

// @desc    Get List of Registered Tenants
// @route   GET /api/agent/tenants
// @access  Private (Agent / Admin)
const getTenantsList = async (req, res) => {
  try {
    const tenants = await User.find({ role: 'tenant' }).select('-password');
    res.status(200).json({ success: true, data: tenants });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Assign a Property/Warehouse/Business Space to a Tenant
// @route   PUT /api/agent/properties/:id/assign
// @access  Private (Agent / Admin)
const assignTenant = async (req, res) => {
  try {
    const { tenantUserId, rentArrears } = req.body;
    const property = await Property.findOne({ _id: req.params.id, ...managedPropertyFilter(req.user) });

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found or unauthorized' });
    }

    const tenant = await User.findById(tenantUserId);
    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant user not found' });
    }

    property.tenantUser = tenant._id;
    property.tenantName = tenant.name;
    property.tenantPhone = tenant.phone || tenant.email;
    property.status = 'occupied';
    if (rentArrears !== undefined) property.rentArrears = Number(rentArrears);

    await property.save();
    res.status(200).json({ success: true, message: `Property assigned to ${tenant.name}`, data: property });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Unassign / Vacate Tenant
// @route   PUT /api/agent/properties/:id/unassign
// @access  Private (Agent / Admin)
const unassignTenant = async (req, res) => {
  try {
    const property = await Property.findOne({ _id: req.params.id, ...managedPropertyFilter(req.user) });

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found or unauthorized' });
    }

    property.tenantUser = null;
    property.tenantName = '';
    property.tenantPhone = '';
    property.status = 'vacant';
    property.rentPaid = 0;
    property.rentArrears = 0;

    await property.save();
    res.status(200).json({ success: true, message: 'Property marked as vacant', data: property });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Existing Agent Overview Logic
const getAgentOverview = async (req, res) => {
  try {
    const agentId = req.user._id;
    const properties = await Property.find(managedPropertyFilter(req.user)).sort({ createdAt: -1 });
    const expenses = await Expense.find({ user: agentId }).sort({ createdAt: -1 });
    const inquiries = await Inquiry.find({ propertyId: { $in: properties.map((p) => p._id) } }).sort({ createdAt: -1 });

    // Money comes from the lease ledgers and confirmed payments, not the old per-property fields.
    const ids = properties.map((p) => p._id);
    const [leases, payments, openRepairs] = await Promise.all([
      TenantAssignment.find({ property: { $in: ids }, status: { $in: ['active', 'notice_given', 'pending_documents', 'pending_invite'] } }).lean(),
      Payment.find({ property: { $in: ids } }).lean(),
      Complaint.countDocuments({ property: { $in: ids }, status: { $nin: ['resolved', 'closed'] } }),
    ]);
    const totalIncome = payments
      .filter((x) => x.status === 'confirmed' && x.paymentType === 'rent')
      .reduce((acc, x) => acc + x.amount, 0);
    const totalArrears = leases.reduce((acc, l) => {
      const ledger = buildLedger(l, payments.filter((x) => String(x.assignment) === String(l._id)));
      return acc + Math.max(0, ledger.balance);
    }, 0);
    const totalExpenses = expenses.filter((e) => !e.isLiability).reduce((acc, e) => acc + e.amount, 0);
    const totalLiabilities = expenses.filter((e) => e.isLiability).reduce((acc, e) => acc + e.amount, 0);

    res.status(200).json({
      success: true,
      data: {
        financials: { totalIncome, totalArrears, totalExpenses, totalLiabilities, netProfit: totalIncome - totalExpenses },
        openRepairs,
        properties,
        expenses,
        inquiries,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateOperations = async (req, res) => {
  try {
    const { electricityMeter, wifiStatus, repairStatus, repairNotes } = req.body;
    const property = await Property.findOne({ _id: req.params.id, ...managedPropertyFilter(req.user) });

    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    if (electricityMeter !== undefined) property.electricityMeter = electricityMeter;
    if (wifiStatus) property.wifiStatus = wifiStatus;
    if (repairStatus) property.repairStatus = repairStatus;
    if (repairNotes !== undefined) property.repairNotes = repairNotes;

    await property.save();
    res.status(200).json({ success: true, data: property });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const addExpense = async (req, res) => {
  try {
    const { title, category, amount, isLiability, propertyId } = req.body;
    const expense = await Expense.create({
      user: req.user._id,
      property: propertyId || null,
      title,
      category,
      amount,
      isLiability: isLiability || false,
    });
    res.status(201).json({ success: true, data: expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAgentOverview,
  getTenantsList,
  assignTenant,
  unassignTenant,
  updateOperations,
  addExpense,
};