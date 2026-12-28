const mongoose = require("mongoose");

const viewingRequestSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    preferredDate: { type: Date, required: true },
    timeSlot: { type: String, enum: ["morning", "afternoon", "evening"], default: "morning" },
    message: { type: String, trim: true, maxlength: 600 },
    status: {
      type: String,
      enum: ["requested", "confirmed", "rescheduled", "declined", "completed", "cancelled"],
      default: "requested",
    },
    confirmedFor: { type: Date },
    managerNote: { type: String, trim: true, maxlength: 600 },
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

viewingRequestSchema.index({ property: 1, status: 1 });
viewingRequestSchema.index({ requester: 1, createdAt: -1 });

module.exports =
  mongoose.models.ViewingRequest || mongoose.model("ViewingRequest", viewingRequestSchema);
