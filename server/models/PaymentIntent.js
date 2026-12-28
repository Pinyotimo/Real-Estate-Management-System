const mongoose = require("mongoose");

// A simulated Paystack checkout. When live Paystack is added, this is where the
// gateway reference from /transaction/initialize is stored before verification.
const paymentIntentSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "TenantAssignment", required: true },
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 1 },
    paymentType: { type: String, default: "rent" },
    mode: { type: String, enum: ["simulation", "test", "live"], default: "simulation" },
    accessCode: { type: String },
    status: { type: String, enum: ["initialized", "success", "failed", "abandoned"], default: "initialized" },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: "Payment" },
    expiresAt: { type: Date, default: () => new Date(Date.now() + 30 * 60 * 1000) },
  },
  { timestamps: true }
);

module.exports = mongoose.models.PaymentIntent || mongoose.model("PaymentIntent", paymentIntentSchema);
