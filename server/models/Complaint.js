const mongoose = require("mongoose");

// Repair / maintenance request raised by a tenant. Stored in the "complaints"
// collection so existing tickets keep working.
const REPAIR_STATUSES = ["pending", "acknowledged", "scheduled", "in_progress", "resolved", "closed"];

const updateSchema = new mongoose.Schema(
  {
    status: { type: String, enum: REPAIR_STATUSES },
    note: { type: String, trim: true, maxlength: 1000 },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    byName: { type: String },
    byRole: { type: String },
    at: { type: Date, default: Date.now },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "TenantAssignment" },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, default: "general" },
    description: { type: String, required: true, maxlength: 2000 },
    location: { type: String, trim: true }, // "Kitchen sink"
    priority: { type: String, enum: ["low", "normal", "urgent"], default: "normal" },
    accessNotes: { type: String, trim: true }, // "Weekdays after 5pm"
    status: { type: String, enum: REPAIR_STATUSES, default: "pending" },
    assignedTo: { type: String, trim: true }, // fundi / contractor name
    scheduledFor: { type: Date },
    cost: { type: Number, default: 0 },
    resolvedAt: { type: Date },
    tenantRating: { type: Number, min: 1, max: 5 },
    updates: [updateSchema],
  },
  { timestamps: true }
);

complaintSchema.statics.STATUSES = REPAIR_STATUSES;

module.exports = mongoose.models.Complaint || mongoose.model("Complaint", complaintSchema);
