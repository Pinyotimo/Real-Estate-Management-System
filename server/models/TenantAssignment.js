const mongoose = require("mongoose");

// A lease: one tenant in one unit. Balances are derived from it plus confirmed
// payments (see utils/ledger.js), so the stored rentPaid/rentArrears fields are
// kept only for older screens.
const tenantAssignmentSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    unitLabel: { type: String, trim: true }, // e.g. "B4"
    agreedRent: { type: Number, required: true },
    depositRequired: { type: Number, default: 0 },
    securityDepositPaid: { type: Number, default: 0 }, // legacy, before payments ledger
    openingBalance: { type: Number, default: 0 }, // arrears carried in when the lease was added
    rentArrears: { type: Number, default: 0 },
    rentPaid: { type: Number, default: 0 },
    billingCycleDay: { type: Number, default: 1, min: 1, max: 28 },
    status: {
      type: String,
      enum: ["pending_invite", "pending_documents", "active", "notice_given", "terminated"],
      default: "pending_invite",
    },
    // New-tenant steps
    rulesAcceptedAt: { type: Date },
    moveInChecklist: [
      {
        item: { type: String, trim: true },
        ok: { type: Boolean, default: true },
        note: { type: String, trim: true, maxlength: 300 },
      },
    ],
    moveInConfirmedAt: { type: Date },

    // Deposit settlement at move-out
    depositSettlement: {
      status: { type: String, enum: ["none", "proposed", "agreed", "disputed", "refunded"], default: "none" },
      deductions: [
        {
          reason: { type: String, trim: true, maxlength: 200 },
          amount: { type: Number, min: 0 },
        },
      ],
      proposedAt: { type: Date },
      proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      tenantNote: { type: String, trim: true, maxlength: 600 },
      respondedAt: { type: Date },
      refundAmount: { type: Number, default: 0 },
      refundedAt: { type: Date },
      refundPayment: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
    },

    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    moveOutDate: { type: Date },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.TenantAssignment ||
  mongoose.model("TenantAssignment", tenantAssignmentSchema);
