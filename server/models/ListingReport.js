const mongoose = require("mongoose");

const REASONS = ["asked_payment_before_viewing", "fake_or_scam", "already_let", "wrong_details", "duplicate", "unsafe", "other"];

const listingReportSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, enum: REASONS, required: true },
    details: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: ["open", "resolved", "dismissed"], default: "open" },
    adminNote: { type: String, trim: true, maxlength: 600 },
    listingHidden: { type: Boolean, default: false },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

listingReportSchema.index({ property: 1, reporter: 1, status: 1 });
listingReportSchema.statics.REASONS = REASONS;

module.exports = mongoose.models.ListingReport || mongoose.model("ListingReport", listingReportSchema);
