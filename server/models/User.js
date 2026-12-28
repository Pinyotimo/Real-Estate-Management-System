const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Roles that people can choose when they sign up. "admin" is never self-assigned.
const SELF_SERVICE_ROLES = ["tenant", "landlord", "agent"];
const ROLES = [...SELF_SERVICE_ROLES, "admin"];

// Landlords and agents go through onboarding before they can publish listings.
const onboardingSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["not_started", "pending", "approved", "rejected"],
      default: "not_started",
    },
    businessName: { type: String, trim: true },
    // Agents: Estate Agents Registration Board (EARB) practising number
    licenceNumber: { type: String, trim: true },
    counties: [{ type: String, trim: true }],
    unitCount: { type: Number, default: 0 },
    // Where tenants pay rent (business number only, never a PIN or password)
    payoutMethod: {
      type: String,
      enum: ["mpesa_paybill", "mpesa_till", "bank", "not_set"],
      default: "not_set",
    },
    payoutReference: { type: String, trim: true },
    // A change to where tenants pay waits for an admin, because a swapped
    // Paybill is a common rent scam. Tenants keep seeing the old one until then.
    payoutChange: {
      method: { type: String, enum: ["mpesa_paybill", "mpesa_till", "bank", "not_set"] },
      reference: { type: String, trim: true },
      requestedAt: { type: Date },
    },
    about: { type: String, trim: true, maxlength: 600 },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewNote: { type: String, trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, trim: true, lowercase: true, sparse: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    profilePicture: { type: String },
    role: {
      type: String,
      enum: ROLES,
      default: "tenant",
    },
    isInvitePending: { type: Boolean, default: false },
    suspended: { type: Boolean, default: false },
    suspendedAt: { type: Date },
    tokenVersion: { type: Number, default: 0 },
    savedProperties: [{ type: mongoose.Schema.Types.ObjectId, ref: "Property" }],
    onboarding: { type: onboardingSchema, default: () => ({}) },
  },
  { timestamps: true }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Accounts created before onboarding existed are treated as already approved.
const ONBOARDING_LAUNCH = new Date("2026-12-28T00:00:00Z");

// Landlords/agents may publish listings and manage tenants once approved.
userSchema.methods.canPublish = function () {
  if (this.role === "admin") return true;
  if (!["landlord", "agent"].includes(this.role)) return false;
  const status = this.onboarding?.status || "not_started";
  if (status === "approved") return true;
  if (status === "not_started" && this.createdAt && this.createdAt < ONBOARDING_LAUNCH) return true;
  return false;
};

userSchema.statics.SELF_SERVICE_ROLES = SELF_SERVICE_ROLES;
userSchema.statics.ROLES = ROLES;

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
