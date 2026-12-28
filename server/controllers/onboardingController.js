const mongoose = require("mongoose");
const User = require("../models/User");
const { notify } = require("../utils/notify");
const createAuditLog = require("../utils/auditLogger");

const PUBLIC_FIELDS = "name email phone role onboarding createdAt profilePicture";
const PAYOUT = ["mpesa_paybill", "mpesa_till", "bank", "not_set"];

// @route GET /api/onboarding/me
const getMyOnboarding = async (req, res) => {
  const user = await User.findById(req.user._id).select(PUBLIC_FIELDS);
  res.json({ success: true, data: { ...user.toObject(), canPublish: user.canPublish() } });
};

// @route PUT /api/onboarding/me   (landlord / agent) save and submit for review
const submitOnboarding = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!["landlord", "agent"].includes(user.role)) {
      return res.status(400).json({ success: false, message: "Onboarding is for landlords and agents." });
    }
    const { businessName, licenceNumber, counties, unitCount, payoutMethod, payoutReference, about, submit } = req.body;
    const counts = Array.isArray(counties) ? counties.filter(Boolean).slice(0, 47) : [];

    // Approved accounts can update their areas and description straight away.
    // A new Paybill, Till or bank account waits for an admin to check it.
    if (user.onboarding?.status === "approved") {
      const ob = user.onboarding;
      if (counts.length) ob.counties = counts;
      if (unitCount !== undefined) ob.unitCount = Math.max(0, Number(unitCount) || 0);
      if (about !== undefined) ob.about = about?.trim();
      const newMethod = PAYOUT.includes(payoutMethod) ? payoutMethod : ob.payoutMethod;
      const newRef = payoutReference?.trim() ?? ob.payoutReference;
      let payoutQueued = false;
      if (newMethod !== ob.payoutMethod || (newRef || "") !== (ob.payoutReference || "")) {
        ob.payoutChange = { method: newMethod, reference: newRef, requestedAt: new Date() };
        payoutQueued = true;
      }
      await user.save();
      if (payoutQueued) {
        const admins = await User.find({ role: "admin", suspended: { $ne: true } }).select("_id").lean();
        await notify(admins.map((a) => a._id), {
          title: "Payment details change to check",
          message: `${user.name} (${ob.businessName}) asked to change where tenants pay rent.`,
          type: "onboarding",
          link: "/admin/onboarding?status=payout",
        });
        await createAuditLog(req, {
          action: `Payout change requested by ${user.email}`,
          module: "ONBOARDING",
          status: "warning",
          details: { method: newMethod },
        });
      }
      const fresh = await User.findById(user._id).select(PUBLIC_FIELDS);
      return res.json({
        success: true,
        message: payoutQueued
          ? "Saved. Your new payment details go live once an admin checks them."
          : "Saved.",
        data: { ...fresh.toObject(), canPublish: fresh.canPublish() },
      });
    }

    user.onboarding = {
      ...(user.onboarding?.toObject?.() || {}),
      businessName: businessName?.trim(),
      licenceNumber: licenceNumber?.trim(),
      counties: counts,
      unitCount: Math.max(0, Number(unitCount) || 0),
      payoutMethod: PAYOUT.includes(payoutMethod) ? payoutMethod : "not_set",
      payoutReference: payoutReference?.trim(),
      about: about?.trim(),
      status: user.onboarding?.status === "pending" ? "pending" : user.onboarding?.status || "not_started",
    };

    if (submit) {
      const missing = [];
      if (!user.onboarding.businessName) missing.push(user.role === "agent" ? "agency name" : "your name or company");
      if (!counts.length) missing.push("at least one county");
      if (user.role === "agent" && !user.onboarding.licenceNumber) missing.push("EARB practising number");
      if (missing.length) {
        return res.status(400).json({ success: false, message: `Add ${missing.join(", ")} before submitting.` });
      }
      user.onboarding.status = "pending";
      user.onboarding.submittedAt = new Date();
      user.onboarding.reviewNote = undefined;
    }
    await user.save();

    if (submit) {
      const admins = await User.find({ role: "admin", suspended: { $ne: true } }).select("_id").lean();
      await notify(admins.map((a) => a._id), {
        title: `New ${user.role} to approve`,
        message: `${user.name} (${user.onboarding.businessName}) submitted onboarding details.`,
        type: "onboarding",
        link: "/admin/onboarding",
      });
      await createAuditLog(req, { action: `Onboarding submitted by ${user.email}`, module: "ONBOARDING" });
    }
    const fresh = await User.findById(user._id).select(PUBLIC_FIELDS);
    res.json({ success: true, data: { ...fresh.toObject(), canPublish: fresh.canPublish() } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route GET /api/admin/onboarding?status=pending
const listApplications = async (req, res) => {
  try {
    const status = req.query.status || "pending";
    const filter = { role: { $in: ["landlord", "agent"] } };
    if (status === "payout") filter["onboarding.payoutChange.requestedAt"] = { $exists: true, $ne: null };
    else if (status !== "all") filter["onboarding.status"] = status;
    const users = await User.find(filter).select(PUBLIC_FIELDS).sort({ "onboarding.submittedAt": -1, createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/admin/onboarding/:id   body: { decision: "approve" | "reject", note }
const reviewApplication = async (req, res) => {
  try {
    const { decision, note } = req.body;
    if (!mongoose.Types.ObjectId.isValid(req.params.id) || !["approve", "reject"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Choose approve or reject." });
    }
    const user = await User.findById(req.params.id);
    if (!user || !["landlord", "agent"].includes(user.role)) {
      return res.status(404).json({ success: false, message: "Application not found." });
    }
    user.onboarding.status = decision === "approve" ? "approved" : "rejected";
    user.onboarding.reviewedAt = new Date();
    user.onboarding.reviewedBy = req.user._id;
    user.onboarding.reviewNote = note;
    await user.save();
    await notify(user._id, {
      title: decision === "approve" ? "You're approved on Oasis" : "Onboarding needs changes",
      message:
        decision === "approve"
          ? "You can now list properties and manage tenants."
          : `Please update your details and resubmit.${note ? ` Note: ${note}` : ""}`,
      type: "onboarding",
      link: "/onboarding",
    });
    await createAuditLog(req, { action: `Onboarding ${user.onboarding.status} for ${user.email}`, module: "ONBOARDING" });
    res.json({ success: true, data: await User.findById(user._id).select(PUBLIC_FIELDS) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/admin/onboarding/:id/payout   body: { decision: "approve" | "reject", note }
const reviewPayoutChange = async (req, res) => {
  try {
    const { decision, note } = req.body;
    if (!mongoose.Types.ObjectId.isValid(req.params.id) || !["approve", "reject"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Choose approve or reject." });
    }
    const user = await User.findById(req.params.id);
    const change = user?.onboarding?.payoutChange;
    if (!change?.requestedAt) return res.status(404).json({ success: false, message: "No change waiting." });
    if (decision === "approve") {
      user.onboarding.payoutMethod = change.method;
      user.onboarding.payoutReference = change.reference;
    }
    user.onboarding.payoutChange = undefined;
    await user.save();
    await notify(user._id, {
      title: decision === "approve" ? "New payment details are live" : "Payment details change not approved",
      message:
        decision === "approve"
          ? "Tenants now see your new payment details."
          : `Your previous payment details stay in place.${note ? ` Note: ${note}` : ""}`,
      type: "onboarding",
      link: "/onboarding",
    });
    await createAuditLog(req, {
      action: `Payout change ${decision === "approve" ? "approved" : "rejected"} for ${user.email}`,
      module: "ONBOARDING",
      details: { method: change.method },
    });
    res.json({ success: true, data: await User.findById(user._id).select(PUBLIC_FIELDS) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getMyOnboarding, submitOnboarding, listApplications, reviewApplication, reviewPayoutChange };
