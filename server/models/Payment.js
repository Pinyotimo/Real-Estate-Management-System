const mongoose = require("mongoose");

// A payment against a lease. Tenants record what they paid (for example an
// M-Pesa confirmation code) and it counts towards their balance once the
// landlord or agent confirms it. Payments a manager records are confirmed at once.
const paymentSchema = new mongoose.Schema(
  {
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "TenantAssignment", required: true },
    amount: { type: Number, required: true, min: 1 },
    paymentType: {
      type: String,
      enum: ["rent", "deposit", "utility", "service_charge", "deposit_refund"],
      default: "rent",
    },
    paymentMethod: {
      type: String,
      enum: ["mpesa", "bank", "cash", "card", "paystack"],
      default: "mpesa",
    },
    // Reference from the payer, e.g. the M-Pesa code "SGH7K2L9QX"
    reference: { type: String, trim: true, uppercase: true },
    period: { type: String }, // "2026-12" for rent
    paidAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["pending", "confirmed", "rejected"],
      default: "confirmed", // older records were all treated as paid
    },
    note: { type: String, trim: true },
    // "paystack_test" for simulated Paystack checkouts. No real money moves.
    gateway: { type: String },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    transactionId: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

paymentSchema.index({ assignment: 1, status: 1 });
paymentSchema.index(
  { reference: 1, paymentMethod: 1 },
  { unique: true, partialFilterExpression: { reference: { $type: "string" } } }
);

module.exports = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
