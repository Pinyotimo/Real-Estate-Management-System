const crypto = require("crypto");
const mongoose = require("mongoose");
const TenantAssignment = require("../models/TenantAssignment");
const Payment = require("../models/Payment");
const Property = require("../models/Property");
const { buildLedger, periodKey } = require("../utils/ledger");
const { managedPropertyIds, canManageProperty } = require("../utils/access");
const { notify, propertyManagers } = require("../utils/notify");
const createAuditLog = require("../utils/auditLogger");
const PaymentIntent = require("../models/PaymentIntent");
const User = require("../models/User");

const LIVE_LEASE = ["active", "notice_given", "pending_documents", "pending_invite"];
const newTxnId = () => `OAS-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
const MPESA_CODE = /^[A-Z0-9]{10}$/;

// Only payment details an admin has approved are shown to tenants.
const verifiedPayTo = async (property) => {
  if (!property) return null;
  const ids = [property.landlord, property.agent, property.user].filter(Boolean);
  const people = await User.find({ _id: { $in: ids } }).select("name role onboarding").lean();
  for (const id of ids) {
    const p = people.find((x) => String(x._id) === String(id));
    const ob = p?.onboarding;
    if (ob?.status === "approved" && ob.payoutMethod && ob.payoutMethod !== "not_set" && ob.payoutReference) {
      return {
        name: ob.businessName || p.name,
        role: p.role,
        method: ob.payoutMethod,
        reference: ob.payoutReference,
        changePending: Boolean(ob.payoutChange?.requestedAt),
      };
    }
  }
  return null;
};

// Live Paystack isn't wired yet, so checkouts always run in simulation.
const paystackMode = () => "simulation";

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
    const leases = await TenantAssignment.find({
      tenant: req.user._id,
      $or: [{ status: { $in: LIVE_LEASE } }, { "depositSettlement.status": { $in: ["proposed", "agreed", "disputed"] } }],
    })
      .populate("property", "title estate county images price depositMonths user landlord agent houseRules geo")
      .populate("assignedBy", "name phone email role")
      .sort({ createdAt: -1 })
      .lean();
    const rows = await withLedgers(leases);
    // Where to pay: the verified payout of the landlord, else the agent, else the lister.
    for (const row of rows) row.payTo = await verifiedPayTo(row.property);
    res.json({ success: true, data: rows, paystackMode: paystackMode() });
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

    // Rent collected per month for the last 6 months (confirmed payments only).
    const since = new Date();
    since.setMonth(since.getMonth() - 5, 1);
    since.setHours(0, 0, 0, 0);
    const monthly = await Payment.aggregate([
      { $match: { property: { $in: propertyIds }, status: "confirmed", paymentType: "rent", paidAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$paidAt" } }, total: { $sum: "$amount" } } },
    ]);
    const history = [];
    for (let i = 0; i < 6; i += 1) {
      const d = new Date(since);
      d.setMonth(since.getMonth() + i);
      const key = periodKey(d);
      history.push({
        period: key,
        collected: monthly.find((m) => m._id === key)?.total || 0,
        expected: rows.filter((r) => new Date(r.startDate) <= new Date(d.getFullYear(), d.getMonth() + 1, 0)).reduce((a, r) => a + r.ledger.rent, 0),
      });
    }
    const properties = await Property.find({ _id: { $in: propertyIds } }).select("title status estate").lean();
    const occupancy = ["occupied", "available", "reserved", "unavailable"].map((s) => ({
      status: s,
      count: properties.filter((p) => (p.status || "available") === s).length,
    }));
    const arrearsByProperty = rows
      .filter((r) => r.ledger.balance > 0)
      .map((r) => ({ name: r.unitLabel ? `${r.property?.title?.split(",")[0]} · ${r.unitLabel}` : r.property?.title, arrears: r.ledger.balance }))
      .sort((a, b) => b.arrears - a.arrears)
      .slice(0, 8);

    res.json({ success: true, data: { leases: rows, totals, history, occupancy, arrearsByProperty, paystackMode: paystackMode() } });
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

// ---------------------------------------------------------------- Paystack (simulation)
// No real money moves. The flow mirrors Paystack's initialize -> checkout -> verify
// so live keys can replace the simulated steps later (see README).

// @route POST /api/rent/paystack/initialize   (tenant)
const paystackInitialize = async (req, res) => {
  try {
    const { assignmentId, amount, paymentType = "rent" } = req.body;
    if (!mongoose.Types.ObjectId.isValid(assignmentId)) return res.status(400).json({ success: false, message: "Choose a lease." });
    const lease = await TenantAssignment.findById(assignmentId).populate("property", "title");
    if (!lease || String(lease.tenant) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "You can only pay on your own lease." });
    }
    const value = Math.round(Number(amount));
    if (!value || value < 1 || value > 1000000) return res.status(400).json({ success: false, message: "Enter an amount in KES." });
    if (!["rent", "deposit", "utility", "service_charge"].includes(paymentType)) {
      return res.status(400).json({ success: false, message: "That payment type isn't allowed." });
    }
    const intent = await PaymentIntent.create({
      reference: `PSK_TEST_${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      assignment: lease._id,
      tenant: req.user._id,
      amount: value,
      paymentType,
      mode: "simulation",
    });
    res.status(201).json({
      success: true,
      data: { reference: intent.reference, amount: value, currency: "KES", mode: "simulation", property: lease.property?.title },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route POST /api/rent/paystack/verify   body: { reference, outcome: "success" | "failed" }
const paystackVerify = async (req, res) => {
  try {
    const { reference, outcome } = req.body;
    const intent = await PaymentIntent.findOne({ reference, tenant: req.user._id });
    if (!intent) return res.status(404).json({ success: false, message: "Checkout not found." });
    if (intent.status !== "initialized") return res.status(400).json({ success: false, message: `This checkout is already ${intent.status}.` });
    if (intent.expiresAt < new Date()) {
      intent.status = "abandoned";
      await intent.save();
      return res.status(400).json({ success: false, message: "This checkout expired. Start again." });
    }
    if (outcome !== "success") {
      intent.status = "failed";
      await intent.save();
      return res.json({ success: true, data: { status: "failed" } });
    }
    const lease = await TenantAssignment.findById(intent.assignment).populate("property");
    const payment = await Payment.create({
      tenant: lease.tenant,
      property: lease.property._id,
      assignment: lease._id,
      amount: intent.amount,
      paymentType: intent.paymentType,
      paymentMethod: "paystack",
      gateway: "paystack_test",
      reference: intent.reference,
      period: intent.paymentType === "rent" ? periodKey(new Date()) : undefined,
      paidAt: new Date(),
      status: "confirmed", // a gateway-verified payment needs no manual check
      note: "Paystack test mode, no real money moved",
      recordedBy: req.user._id,
      transactionId: newTxnId(),
    });
    intent.status = "success";
    intent.payment = payment._id;
    await intent.save();
    await notify(propertyManagers(lease.property), {
      title: "Card payment received (test)",
      message: `${req.user.name} paid KES ${intent.amount.toLocaleString()} by Paystack test checkout for ${lease.property.title}.`,
      type: "rent",
      link: "/manage/rent",
    });
    await createAuditLog(req, { action: `Paystack test payment ${intent.reference} KES ${intent.amount}`, module: "PAYMENTS" });
    res.json({ success: true, data: { status: "success", payment } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ---------------------------------------------------------------- Move-in and move-out

const loadLease = async (req) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return { error: [404, "Lease not found."] };
  const lease = await TenantAssignment.findById(req.params.id).populate("property");
  if (!lease) return { error: [404, "Lease not found."] };
  const isTenant = String(lease.tenant) === String(req.user._id);
  const isManager = canManageProperty(req.user, lease.property);
  if (!isTenant && !isManager) return { error: [403, "Not your lease."] };
  return { lease, isTenant, isManager };
};

// @route PUT /api/rent/leases/:id/move-in   (tenant) body: { acceptRules, checklist: [{item, ok, note}], confirm }
const updateMoveIn = async (req, res) => {
  try {
    const { lease, isTenant, error } = await loadLease(req);
    if (error) return res.status(error[0]).json({ success: false, message: error[1] });
    if (!isTenant) return res.status(403).json({ success: false, message: "Only the tenant fills this in." });
    const { acceptRules, checklist, confirm } = req.body;
    if (acceptRules && !lease.rulesAcceptedAt) lease.rulesAcceptedAt = new Date();
    if (Array.isArray(checklist)) {
      lease.moveInChecklist = checklist.slice(0, 30).map((c) => ({ item: String(c.item || "").slice(0, 80), ok: c.ok !== false, note: c.note }));
    }
    if (confirm && !lease.moveInConfirmedAt) {
      lease.moveInConfirmedAt = new Date();
      const issues = lease.moveInChecklist.filter((c) => !c.ok).length;
      await notify(propertyManagers(lease.property), {
        title: "Move-in checklist submitted",
        message: `The tenant at ${lease.property.title} submitted the move-in checklist${issues ? ` with ${issues} issue${issues > 1 ? "s" : ""}` : ""}.`,
        type: "lease",
        link: "/manage/rent",
      });
    }
    await lease.save();
    res.json({ success: true, data: lease });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/rent/leases/:id/settlement   (manager) body: { deductions: [{reason, amount}], moveOutDate }
const proposeSettlement = async (req, res) => {
  try {
    const { lease, isManager, error } = await loadLease(req);
    if (error) return res.status(error[0]).json({ success: false, message: error[1] });
    if (!isManager) return res.status(403).json({ success: false, message: "Only the landlord or agent can do this." });
    if (lease.depositSettlement?.status === "refunded") return res.status(400).json({ success: false, message: "The deposit is already settled." });
    const payments = await Payment.find({ assignment: lease._id }).lean();
    const ledger = buildLedger(lease.toObject(), payments);
    const deductions = (Array.isArray(req.body.deductions) ? req.body.deductions : [])
      .map((d) => ({ reason: String(d.reason || "").trim().slice(0, 200), amount: Math.max(0, Math.round(Number(d.amount) || 0)) }))
      .filter((d) => d.reason && d.amount > 0)
      .slice(0, 15);
    const total = deductions.reduce((a, d) => a + d.amount, 0);
    if (total > ledger.depositHeld) {
      return res.status(400).json({ success: false, message: `Deductions can't be more than the deposit held (KES ${ledger.depositHeld.toLocaleString()}).` });
    }
    lease.depositSettlement = {
      status: "proposed",
      deductions,
      proposedAt: new Date(),
      proposedBy: req.user._id,
      refundAmount: ledger.depositHeld - total,
    };
    if (["active", "pending_documents"].includes(lease.status)) lease.status = "notice_given";
    if (req.body.moveOutDate) lease.moveOutDate = new Date(req.body.moveOutDate);
    await lease.save();
    await notify(lease.tenant, {
      title: "Deposit settlement to review",
      message: `Refund of KES ${lease.depositSettlement.refundAmount.toLocaleString()} proposed for ${lease.property.title}${total ? ` after KES ${total.toLocaleString()} in deductions` : ""}. Please agree or dispute it.`,
      type: "lease",
      link: "/tenant-dashboard?tab=rent",
    });
    await createAuditLog(req, { action: `Deposit settlement proposed on lease ${lease._id}`, module: "PAYMENTS", details: { total } });
    res.json({ success: true, data: lease });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/rent/leases/:id/settlement/respond   (tenant) body: { agree, note }
const respondSettlement = async (req, res) => {
  try {
    const { lease, isTenant, error } = await loadLease(req);
    if (error) return res.status(error[0]).json({ success: false, message: error[1] });
    if (!isTenant) return res.status(403).json({ success: false, message: "Only the tenant can respond." });
    if (!["proposed", "disputed"].includes(lease.depositSettlement?.status)) {
      return res.status(400).json({ success: false, message: "There's no settlement waiting for you." });
    }
    lease.depositSettlement.status = req.body.agree ? "agreed" : "disputed";
    lease.depositSettlement.tenantNote = req.body.note;
    lease.depositSettlement.respondedAt = new Date();
    await lease.save();
    await notify(propertyManagers(lease.property), {
      title: req.body.agree ? "Tenant agreed the deposit settlement" : "Tenant disputed the deposit settlement",
      message: `${lease.property.title}${req.body.note ? `: ${req.body.note}` : ""}`,
      type: "lease",
      link: "/manage/rent",
    });
    res.json({ success: true, data: lease });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/rent/leases/:id/settlement/refund   (manager) body: { method, reference }
// Records the refund that was paid outside Oasis and ends the lease.
const recordRefund = async (req, res) => {
  try {
    const { lease, isManager, error } = await loadLease(req);
    if (error) return res.status(error[0]).json({ success: false, message: error[1] });
    if (!isManager) return res.status(403).json({ success: false, message: "Only the landlord or agent can do this." });
    if (lease.depositSettlement?.status !== "agreed") {
      return res.status(400).json({ success: false, message: "Record the refund once the tenant has agreed the settlement." });
    }
    const amount = lease.depositSettlement.refundAmount;
    let refund = null;
    if (amount > 0) {
      refund = await Payment.create({
        tenant: lease.tenant,
        property: lease.property._id,
        assignment: lease._id,
        amount,
        paymentType: "deposit_refund",
        paymentMethod: ["mpesa", "bank", "cash"].includes(req.body.method) ? req.body.method : "mpesa",
        reference: req.body.reference ? String(req.body.reference).toUpperCase() : undefined,
        status: "confirmed",
        recordedBy: req.user._id,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
        note: "Deposit refund at move-out",
        transactionId: newTxnId(),
      });
    }
    lease.depositSettlement.status = "refunded";
    lease.depositSettlement.refundedAt = new Date();
    lease.depositSettlement.refundPayment = refund?._id;
    lease.status = "terminated";
    lease.moveOutDate = lease.moveOutDate || new Date();
    await lease.save();
    await Property.findByIdAndUpdate(lease.property._id, { status: "available", $unset: { tenantUser: 1, tenantName: 1, tenantPhone: 1 } });
    await notify(lease.tenant, {
      title: "Deposit refunded",
      message: `KES ${amount.toLocaleString()} refund recorded for ${lease.property.title}. Thank you for renting with Oasis.`,
      type: "lease",
      link: "/tenant-dashboard?tab=rent",
    });
    await createAuditLog(req, { action: `Deposit refund KES ${amount} recorded on lease ${lease._id}`, module: "PAYMENTS" });
    res.json({ success: true, data: lease });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "That reference has already been recorded." });
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getMyRent,
  getManagedRent,
  recordPayment,
  reviewPayment,
  updateLeaseTerms,
  withLedgers,
  paystackInitialize,
  paystackVerify,
  updateMoveIn,
  proposeSettlement,
  respondSettlement,
  recordRefund,
};
