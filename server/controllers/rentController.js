const crypto = require("crypto");
const mongoose = require("mongoose");
const TenantAssignment = require("../models/TenantAssignment");
const Payment = require("../models/Payment");
const Property = require("../models/Property");
const { buildLedger, periodKey } = require("../utils/ledger");
const { managedPropertyIds, canManageProperty } = require("../utils/access");
const { notify, propertyManagers } = require("../utils/notify");
const createAuditLog = require("../utils/auditLogger");

const LIVE_LEASE = ["active", "notice_given", "pending_documents", "pending_invite"];
const newTxnId = () => `OAS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
const MPESA_CODE = /^[A-Z0-9]{10}$/;

const withLedgers = async (leases) => {
  const ids = leases.map((l) => l._id);
  const payments = await Payment.find({ assignment: { $in: ids } }).sort({ paidAt: -1, createdAt: -1 }).lean();
  const byLease = new Map();
  payments.forEach((p) => {
    const key = String(p.assignment);
    if (!byLease.has(key)) byLease.set(key, []);
    byLease.get(key).push(p);
  });
  return leases.map((lease) => {
    const list = byLease.get(String(lease._id)) || [];
    return { ...lease, ledger: buildLedger(lease, list), payments: list };
  });
};

// @route GET /api/rent/my   (tenant)
const getMyRent = async (req, res) => {
  try {
    const leases = await TenantAssignment.find({ tenant: req.user._id, status: { $in: LIVE_LEASE } })
      .populate("property", "title estate county images price depositMonths user landlord agent")
      .populate("assignedBy", "name phone email role")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: await withLedgers(leases) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route GET /api/rent/manage   (landlord / agent / admin)
const getManagedRent = async (req, res) => {
  try {
    const propertyIds = await managedPropertyIds(req.user);
    const leases = await TenantAssignment.find({ property: { $in: propertyIds }, status: { $in: LIVE_LEASE } })
      .populate("property", "title estate county images price")
      .populate("tenant", "name phone email")
      .sort({ createdAt: -1 })
      .lean();
    const rows = await withLedgers(leases);

    const totals = rows.reduce(
      (acc, r) => {
        acc.expected += r.ledger.rent;
        acc.arrears += Math.max(0, r.ledger.balance);
        acc.depositsHeld += r.ledger.depositHeld;
        acc.depositsOutstanding += r.ledger.depositOutstanding;
        acc.pending += r.ledger.pendingCount;
        const thisMonth = r.payments.filter(
          (p) => p.status === "confirmed" && p.paymentType === "rent" && periodKey(new Date(p.paidAt || p.createdAt)) === periodKey(new Date())
        );
        acc.collectedThisMonth += thisMonth.reduce((a, p) => a + p.amount, 0);
        return acc;
      },
      { expected: 0, arrears: 0, depositsHeld: 0, depositsOutstanding: 0, pending: 0, collectedThisMonth: 0 }
    );

    res.json({ success: true, data: { leases: rows, totals } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route POST /api/rent/payments
// Tenants record what they paid (pending until confirmed).
// Managers record payments they received (confirmed at once).
const recordPayment = async (req, res) => {
  try {
    const { assignmentId, amount, paymentType = "rent", paymentMethod = "mpesa", reference, note, paidAt } = req.body;
    if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
      return res.status(400).json({ success: false, message: "Choose the lease this payment is for." });
    }
    const lease = await TenantAssignment.findById(assignmentId).populate("property");
    if (!lease || !lease.property) {
      return res.status(404).json({ success: false, message: "Lease not found." });
    }

    const isTenant = String(lease.tenant) === String(req.user._id);
    const isManager = canManageProperty(req.user, lease.property);
    if (!isTenant && !isManager) {
      return res.status(403).json({ success: false, message: "You can only record payments on your own lease." });
    }

    const value = Math.round(Number(amount));
    if (!value || value <= 0 || value > 10000000) {
      return res.status(400).json({ success: false, message: "Enter an amount in KES." });
    }
    const allowedTypes = isManager ? ["rent", "deposit", "utility", "service_charge", "deposit_refund"] : ["rent", "deposit", "utility", "service_charge"];
    if (!allowedTypes.includes(paymentType)) {
      return res.status(400).json({ success: false, message: "That payment type isn't allowed." });
    }

    const ref = reference ? String(reference).trim().toUpperCase() : undefined;
    if (paymentMethod === "mpesa" && !isManager && !MPESA_CODE.test(ref || "")) {
      return res.status(400).json({ success: false, message: "Enter the 10-character M-Pesa code from your confirmation SMS." });
    }
    if (ref && (await Payment.exists({ reference: ref, paymentMethod }))) {
      return res.status(409).json({ success: false, message: "That reference has already been recorded." });
    }

    const payment = await Payment.create({
      tenant: lease.tenant,
      property: lease.property._id,
      assignment: lease._id,
      amount: value,
      paymentType,
      paymentMethod,
      reference: ref,
      period: paymentType === "rent" ? periodKey(new Date(paidAt || Date.now())) : undefined,
      paidAt: paidAt ? new Date(paidAt) : new Date(),
      note,
      status: isManager ? "confirmed" : "pending",
      recordedBy: req.user._id,
      reviewedBy: isManager ? req.user._id : undefined,
      reviewedAt: isManager ? new Date() : undefined,
      transactionId: newTxnId(),
    });

    if (isManager) {
      await notify(lease.tenant, {
        title: "Payment recorded",
        message: `KES ${value.toLocaleString()} ${paymentType.replace("_", " ")} was recorded on your lease at ${lease.property.title}.`,
        type: "rent",
        link: "/tenant-dashboard?tab=rent",
      });
    } else {
      await notify(propertyManagers(lease.property), {
        title: "Payment to confirm",
        message: `${req.user.name} recorded KES ${value.toLocaleString()} (${ref || paymentMethod}) for ${lease.property.title}.`,
        type: "rent",
        link: "/manage/rent",
      });
    }

    await createAuditLog(req, {
      action: `Payment recorded KES ${value} (${payment.status}) on lease ${lease._id}`,
      module: "PAYMENTS",
      details: { paymentId: payment._id },
    });

    res.status(201).json({ success: true, message: isManager ? "Payment recorded." : "Payment sent for confirmation.", data: payment });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "That reference has already been recorded." });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/rent/payments/:id/review   body: { decision: "confirm" | "reject", note }
const reviewPayment = async (req, res) => {
  try {
    const { decision, note } = req.body;
    if (!["confirm", "reject"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Choose confirm or reject." });
    }
    const payment = await Payment.findById(req.params.id).populate("property");
    if (!payment) return res.status(404).json({ success: false, message: "Payment not found." });
    if (!canManageProperty(req.user, payment.property)) {
      return res.status(403).json({ success: false, message: "Not your property." });
    }
    if (payment.status !== "pending") {
      return res.status(400).json({ success: false, message: `This payment is already ${payment.status}.` });
    }
    payment.status = decision === "confirm" ? "confirmed" : "rejected";
    payment.reviewedBy = req.user._id;
    payment.reviewedAt = new Date();
    if (note) payment.note = note;
    await payment.save();

    await notify(payment.tenant, {
      title: decision === "confirm" ? "Payment confirmed" : "Payment not confirmed",
      message:
        decision === "confirm"
          ? `KES ${payment.amount.toLocaleString()} (${payment.reference || payment.paymentMethod}) was confirmed.`
          : `KES ${payment.amount.toLocaleString()} (${payment.reference || payment.paymentMethod}) couldn't be matched.${note ? ` Note: ${note}` : ""}`,
      type: "rent",
      link: "/tenant-dashboard?tab=rent",
    });
    await createAuditLog(req, { action: `Payment ${payment._id} ${payment.status}`, module: "PAYMENTS" });

    res.json({ success: true, data: payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/rent/leases/:id   (manager) update rent terms
const updateLeaseTerms = async (req, res) => {
  try {
    const lease = await TenantAssignment.findById(req.params.id).populate("property");
    if (!lease) return res.status(404).json({ success: false, message: "Lease not found." });
    if (!canManageProperty(req.user, lease.property)) {
      return res.status(403).json({ success: false, message: "Not your property." });
    }
    const { agreedRent, depositRequired, billingCycleDay, openingBalance, unitLabel, startDate } = req.body;
    if (agreedRent !== undefined) lease.agreedRent = Math.max(0, Number(agreedRent));
    if (depositRequired !== undefined) lease.depositRequired = Math.max(0, Number(depositRequired));
    if (billingCycleDay !== undefined) lease.billingCycleDay = Math.min(28, Math.max(1, Number(billingCycleDay)));
    if (openingBalance !== undefined) lease.openingBalance = Number(openingBalance) || 0;
    if (unitLabel !== undefined) lease.unitLabel = unitLabel;
    if (startDate) lease.startDate = new Date(startDate);
    await lease.save();
    res.json({ success: true, data: lease });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getMyRent, getManagedRent, recordPayment, reviewPayment, updateLeaseTerms, withLedgers };
