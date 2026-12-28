const mongoose = require("mongoose");
const ListingReport = require("../models/ListingReport");
const Property = require("../models/Property");
const User = require("../models/User");
const { notify, propertyManagers } = require("../utils/notify");
const createAuditLog = require("../utils/auditLogger");

// @route POST /api/reports   (any signed-in user)
const reportListing = async (req, res) => {
  try {
    const { propertyId, reason, details } = req.body;
    if (!mongoose.Types.ObjectId.isValid(propertyId) || !(await Property.exists({ _id: propertyId }))) {
      return res.status(404).json({ success: false, message: "Listing not found." });
    }
    if (!ListingReport.REASONS.includes(reason)) {
      return res.status(400).json({ success: false, message: "Choose a reason." });
    }
    if (await ListingReport.exists({ property: propertyId, reporter: req.user._id, status: "open" })) {
      return res.status(409).json({ success: false, message: "You've already reported this listing. We're looking into it." });
    }
    const report = await ListingReport.create({ property: propertyId, reporter: req.user._id, reason, details });
    const admins = await User.find({ role: "admin", suspended: { $ne: true } }).select("_id").lean();
    await notify(admins.map((a) => a._id), {
      title: reason === "asked_payment_before_viewing" || reason === "fake_or_scam" ? "Possible scam reported" : "Listing reported",
      message: `A listing was reported: ${reason.replace(/_/g, " ")}.`,
      type: "system",
      link: "/admin/reports",
    });
    await createAuditLog(req, { action: `Listing ${propertyId} reported (${reason})`, module: "TRUST", status: "warning" });
    res.status(201).json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route GET /api/admin/reports?status=open
const listReports = async (req, res) => {
  try {
    const status = req.query.status || "open";
    const filter = status === "all" ? {} : { status };
    const reports = await ListingReport.find(filter)
      .populate({ path: "property", select: "title estate county price images user hidden status", populate: { path: "user", select: "name email phone role onboarding.status" } })
      .populate("reporter", "name email phone")
      .sort({ createdAt: -1 })
      .lean();
    // How many open reports each listing has, so repeat offenders stand out.
    const counts = await ListingReport.aggregate([{ $match: { status: "open" } }, { $group: { _id: "$property", n: { $sum: 1 } } }]);
    const byProp = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
    res.json({ success: true, data: reports.map((r) => ({ ...r, openReportsOnListing: byProp[String(r.property?._id)] || 0 })) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/admin/reports/:id   body: { status: "resolved" | "dismissed", note, hideListing }
const reviewReport = async (req, res) => {
  try {
    const { status, note, hideListing } = req.body;
    if (!["resolved", "dismissed"].includes(status)) {
      return res.status(400).json({ success: false, message: "Choose resolved or dismissed." });
    }
    const report = await ListingReport.findById(req.params.id);
    if (!report) return res.status(404).json({ success: false, message: "Report not found." });
    report.status = status;
    report.adminNote = note;
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();
    if (hideListing) {
      report.listingHidden = true;
      const property = await Property.findByIdAndUpdate(
        report.property,
        { hidden: true, hiddenReason: note || "Hidden after a report" },
        { new: true }
      );
      await notify(propertyManagers(property), {
        title: "Listing hidden",
        message: `${property?.title} was hidden after a report. Contact Oasis support to appeal.${note ? ` Note: ${note}` : ""}`,
        type: "system",
        link: "/my-properties",
      });
    }
    await report.save();
    await createAuditLog(req, {
      action: `Report ${report._id} ${status}${hideListing ? " and listing hidden" : ""}`,
      module: "TRUST",
    });
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { reportListing, listReports, reviewReport };
