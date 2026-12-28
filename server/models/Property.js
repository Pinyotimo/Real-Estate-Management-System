const mongoose = require("mongoose");

const propertySchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    price: { type: Number, required: true }, // monthly rent or sale price, KES
    estate: { type: String },
    county: { type: String },
    listingType: { type: String, default: "For Rent" },
    propertyCategory: { type: String, default: "Residential" },
    houseType: { type: String },
    amenities: [{ type: String }],
    bedrooms: { type: Number, default: 0 },
    bathrooms: { type: Number, default: 0 },
    squareMeters: { type: Number, default: 0 },
    condition: { type: String, default: "Excellent" },
    mapLocation: { type: String },
    images: [{ type: String }],
    video: { type: String },

    // Who listed it, who owns it and who manages it day to day.
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    landlord: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // Money a new tenant pays on top of rent.
    depositMonths: { type: Number, default: 1, min: 0, max: 6 },
    serviceCharge: { type: Number, default: 0 },
    availableFrom: { type: Date },

    // Occupancy
    status: {
      type: String,
      enum: ["available", "reserved", "occupied", "unavailable"],
      default: "available",
    },
    tenantUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    tenantName: { type: String },
    tenantPhone: { type: String },
    rentPaid: { type: Number, default: 0 },
    rentArrears: { type: Number, default: 0 },

    // Operations snapshot used by the agent dashboard
    electricityMeter: { type: String },
    wifiStatus: { type: String },
    repairStatus: { type: String },
    repairNotes: { type: String },
  },
  { timestamps: true }
);

propertySchema.index({ county: 1, estate: 1 });
propertySchema.index({ price: 1 });
propertySchema.index({ status: 1 });

module.exports = mongoose.models.Property || mongoose.model("Property", propertySchema);
