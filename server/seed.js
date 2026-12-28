// Demo data for Oasis Property Management.
// Usage: npm run seed   (wipes users, properties, leases, payments, repairs and viewings)
require("dotenv").config();
const crypto = require("crypto");
const mongoose = require("mongoose");

const User = require("./models/User");
const Property = require("./models/Property");
const TenantAssignment = require("./models/TenantAssignment");
const Payment = require("./models/Payment");
const Complaint = require("./models/Complaint");
const ViewingRequest = require("./models/ViewingRequest");
const Notification = require("./models/Notification");

const DEMO_PASSWORD = "password123";
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`;
const txn = () => `OAS-SEED-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
const monthsAgo = (n, day = 1) => {
  const d = new Date();
  d.setMonth(d.getMonth() - n, day);
  d.setHours(9, 0, 0, 0);
  return d;
};
const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(10, 0, 0, 0);
  return d;
};

const run = async () => {
  const connStr = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!connStr) throw new Error("MONGO_URI is missing from your .env file");
  await mongoose.connect(connStr);
  console.log("Connected. Clearing demo collections...");

  await Promise.all([
    User.deleteMany({}),
    Property.deleteMany({}),
    TenantAssignment.deleteMany({}),
    Payment.deleteMany({}),
    Complaint.deleteMany({}),
    ViewingRequest.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  const approved = (extra) => ({ status: "approved", submittedAt: monthsAgo(6), reviewedAt: monthsAgo(6), ...extra });
  const make = (doc) => User.create({ password: DEMO_PASSWORD, ...doc });

  const admin = await make({ name: "Oasis Admin", email: "admin@oasis.test", phone: "+254700000001", role: "admin" });
  const landlord = await make({
    name: "Wanjiru Kamau",
    email: "landlord@oasis.test",
    phone: "+254711000002",
    role: "landlord",
    onboarding: approved({ businessName: "Kamau Homes", counties: ["Nairobi", "Kiambu"], unitCount: 14, payoutMethod: "mpesa_paybill", payoutReference: "522522" }),
  });
  const agent = await make({
    name: "Brian Otieno",
    email: "agent@oasis.test",
    phone: "+254722000003",
    role: "agent",
    onboarding: approved({ businessName: "Otieno Realty", licenceNumber: "EARB/2026/0417", counties: ["Nairobi", "Machakos"], unitCount: 32 }),
  });
  await make({
    name: "Hassan Ali",
    email: "newlandlord@oasis.test",
    phone: "+254733000004",
    role: "landlord",
    onboarding: { status: "pending", submittedAt: daysFromNow(-1), businessName: "Ali Apartments", counties: ["Mombasa"], unitCount: 8, payoutMethod: "mpesa_till", payoutReference: "889900", about: "Two blocks in Nyali, eight units." },
  });
  await make({
    name: "Grace Njeri",
    email: "newagent@oasis.test",
    phone: "+254744000005",
    role: "agent",
    onboarding: { status: "pending", submittedAt: daysFromNow(-2), businessName: "Njeri Lettings", licenceNumber: "EARB/2026/0981", counties: ["Nakuru"], unitCount: 20 },
  });

  const tenantA = await make({ name: "Amina Mohamed", email: "tenant@oasis.test", phone: "+254755000006", role: "tenant" });
  const tenantB = await make({ name: "Kevin Mwangi", email: "kevin@oasis.test", phone: "+254766000007", role: "tenant" });
  const tenantC = await make({ name: "Faith Achieng", email: "faith@oasis.test", phone: "+254777000008", role: "tenant" });
  const hunter = await make({ name: "Daniel Kiprop", email: "hunter@oasis.test", phone: "+254788000009", role: "tenant" });

  const base = { listingType: "For Rent", propertyCategory: "Residential", condition: "Excellent", county: "Nairobi" };
  const list = [
    { title: "Sunlit 2-bed apartment, Kilimani", estate: "Kilimani", houseType: "Apartment", price: 65000, bedrooms: 2, bathrooms: 2, squareMeters: 95, amenities: ["Parking", "Borehole", "Backup generator", "Lift", "Gym"], images: [img("photo-1502672260266-1c1ef2d93688"), img("photo-1522708323590-d24dbb6b0267")], status: "occupied", landlord: landlord._id, agent: agent._id, user: agent._id, serviceCharge: 5000 },
    { title: "Garden studio near Yaya Centre", estate: "Kilimani", houseType: "Studio", price: 32000, bedrooms: 0, bathrooms: 1, squareMeters: 38, amenities: ["Wi-Fi", "Borehole", "CCTV"], images: [img("photo-1505691938895-1758d7feb511")], status: "available", landlord: landlord._id, user: landlord._id },
    { title: "3-bed family maisonette, Kileleshwa", estate: "Kileleshwa", houseType: "Maisonette", price: 120000, bedrooms: 3, bathrooms: 3, squareMeters: 210, amenities: ["Parking", "DSQ", "Garden", "Borehole", "Electric fence"], images: [img("photo-1600596542815-ffad4c1539a9"), img("photo-1600585154340-be6161a56a0c")], status: "available", landlord: landlord._id, agent: agent._id, user: agent._id, depositMonths: 2 },
    { title: "Modern 1-bed, Westlands", estate: "Westlands", houseType: "Apartment", price: 48000, bedrooms: 1, bathrooms: 1, squareMeters: 60, amenities: ["Gym", "Swimming pool", "Lift", "Parking"], images: [img("photo-1493809842364-78817add7ffb")], status: "occupied", agent: agent._id, user: agent._id },
    { title: "Bedsitter close to Ruaka town", estate: "Ruaka", county: "Kiambu", houseType: "Bedsitter", price: 12000, bedrooms: 0, bathrooms: 1, squareMeters: 22, amenities: ["Water 24/7", "CCTV"], images: [img("photo-1484154218962-a197022b5858")], status: "occupied", landlord: landlord._id, user: landlord._id },
    { title: "2-bed apartment, South B", estate: "South B", houseType: "Apartment", price: 38000, bedrooms: 2, bathrooms: 1, squareMeters: 78, amenities: ["Parking", "Borehole", "Balcony"], images: [img("photo-1560448204-e02f11c3d0e2")], status: "available", agent: agent._id, user: agent._id, availableFrom: daysFromNow(10) },
    { title: "4-bed townhouse, Syokimau", estate: "Syokimau", county: "Machakos", houseType: "Townhouse", price: 85000, bedrooms: 4, bathrooms: 3, squareMeters: 240, amenities: ["Garden", "Parking", "Solar water heating", "Gated community"], images: [img("photo-1568605114967-8130f3a36994")], status: "available", agent: agent._id, user: agent._id, depositMonths: 2 },
    { title: "Penthouse with city view, Upper Hill", estate: "Upper Hill", houseType: "Penthouse", price: 250000, bedrooms: 3, bathrooms: 4, squareMeters: 280, amenities: ["Lift", "Swimming pool", "Gym", "Rooftop terrace", "Backup generator"], images: [img("photo-1512917774080-9991f1c4c750")], status: "available", landlord: landlord._id, agent: agent._id, user: agent._id, depositMonths: 3 },
    { title: "Shop space on Ngong Road", estate: "Adams Arcade", houseType: "Shop / Commercial", propertyCategory: "Commercial", price: 70000, bedrooms: 0, bathrooms: 1, squareMeters: 55, amenities: ["Street frontage", "Parking"], images: [img("photo-1441986300917-64674bd600d8")], status: "available", landlord: landlord._id, user: landlord._id },
    { title: "Plot for sale, Kitengela", estate: "Kitengela", county: "Kajiado", houseType: "Land / Plot", listingType: "For Sale", propertyCategory: "Land", price: 1800000, bedrooms: 0, bathrooms: 0, squareMeters: 450, amenities: ["Title deed ready", "Water connection"], images: [img("photo-1500382017468-9049fed747ef")], status: "available", agent: agent._id, user: agent._id, depositMonths: 0 },
  ];
  const props = await Property.insertMany(
    list.map((p, i) => ({
      ...base,
      description: `${p.title}. Quiet, secure and close to shops and matatu routes. Viewings by appointment through Oasis.`,
      depositMonths: 1,
      createdAt: daysFromNow(-i * 3),
      ...p,
    }))
  );
  const [kilimani2, , , westlands1, ruaka] = props;

  // Leases
  const leaseA = await TenantAssignment.create({ property: kilimani2._id, tenant: tenantA._id, assignedBy: agent._id, unitLabel: "B4", agreedRent: 65000, depositRequired: 65000, billingCycleDay: 5, status: "active", startDate: monthsAgo(5, 5) });
  const leaseB = await TenantAssignment.create({ property: westlands1._id, tenant: tenantB._id, assignedBy: agent._id, unitLabel: "7C", agreedRent: 48000, depositRequired: 48000, billingCycleDay: 1, status: "active", startDate: monthsAgo(3, 1) });
  const leaseC = await TenantAssignment.create({ property: ruaka._id, tenant: tenantC._id, assignedBy: landlord._id, unitLabel: "G2", agreedRent: 12000, depositRequired: 12000, billingCycleDay: 10, status: "active", startDate: monthsAgo(8, 10) });
  await Property.updateOne({ _id: kilimani2._id }, { tenantUser: tenantA._id, tenantName: tenantA.name });
  await Property.updateOne({ _id: westlands1._id }, { tenantUser: tenantB._id, tenantName: tenantB.name });
  await Property.updateOne({ _id: ruaka._id }, { tenantUser: tenantC._id, tenantName: tenantC.name });

  const pay = (lease, tenant, property, amount, when, extra = {}) => ({
    tenant: tenant._id, property: property._id, assignment: lease._id, amount, paidAt: when,
    paymentType: "rent", paymentMethod: "mpesa", status: "confirmed", transactionId: txn(),
    reference: `S${crypto.randomBytes(5).toString("hex").toUpperCase().slice(0, 9)}`, ...extra,
  });
  const payments = [
    pay(leaseA, tenantA, kilimani2, 65000, monthsAgo(5, 5), { paymentType: "deposit" }),
    ...[5, 4, 3, 2, 1].map((m) => pay(leaseA, tenantA, kilimani2, 65000, monthsAgo(m, 4))),
    pay(leaseA, tenantA, kilimani2, 30000, daysFromNow(-2), { status: "pending", note: "Part payment, balance by the 15th" }),
    pay(leaseB, tenantB, westlands1, 48000, monthsAgo(3, 1), { paymentType: "deposit" }),
    ...[3, 2].map((m) => pay(leaseB, tenantB, westlands1, 48000, monthsAgo(m, 2))),
    pay(leaseC, tenantC, ruaka, 6000, monthsAgo(8, 10), { paymentType: "deposit", paymentMethod: "cash", reference: undefined }),
    ...[8, 7, 6, 5, 4, 3, 2, 1, 0].map((m) => pay(leaseC, tenantC, ruaka, 12000, monthsAgo(m, 9))),
  ];
  await Payment.insertMany(payments);

  // Repairs at different stages
  const upd = (status, note, who, daysAgo) => ({ status, note, by: who._id, byName: who.name, byRole: who.role, at: daysFromNow(-daysAgo) });
  await Complaint.insertMany([
    { tenant: tenantA._id, property: kilimani2._id, assignment: leaseA._id, title: "Kitchen sink leaking", category: "plumbing", location: "Kitchen", priority: "normal", description: "Water drips from the pipe under the sink and the cabinet floor is getting soft.", status: "scheduled", assignedTo: "Mutua Plumbing", scheduledFor: daysFromNow(1), updates: [upd("pending", "Request submitted", tenantA, 3), upd("acknowledged", "Thanks Amina, we'll send a plumber.", agent, 2), upd("scheduled", "Plumber booked for tomorrow 10am.", agent, 1)] },
    { tenant: tenantA._id, property: kilimani2._id, assignment: leaseA._id, title: "Bedroom socket not working", category: "electrical", location: "Master bedroom", priority: "urgent", description: "The double socket next to the bed has no power since the outage.", status: "pending", updates: [upd("pending", "Request submitted", tenantA, 0)] },
    { tenant: tenantB._id, property: westlands1._id, assignment: leaseB._id, title: "Shower water is cold", category: "water", location: "Bathroom", priority: "normal", description: "The instant shower stopped heating.", status: "resolved", assignedTo: "Brian (agent)", resolvedAt: daysFromNow(-1), cost: 3500, updates: [upd("pending", "Request submitted", tenantB, 6), upd("in_progress", "Replacing the heater element.", agent, 4), upd("resolved", "New element fitted and tested.", agent, 1)] },
    { tenant: tenantC._id, property: ruaka._id, assignment: leaseC._id, title: "Door lock stiff", category: "security", priority: "low", description: "Front door lock is hard to turn.", status: "closed", resolvedAt: daysFromNow(-20), tenantRating: 5, updates: [upd("pending", "Request submitted", tenantC, 25), upd("resolved", "Lock oiled and adjusted.", landlord, 21), upd("closed", "Works well now, thank you.", tenantC, 20)] },
  ]);

  // Viewings
  await ViewingRequest.insertMany([
    { property: props[2]._id, requester: hunter._id, name: hunter.name, phone: hunter.phone, preferredDate: daysFromNow(2), timeSlot: "morning", message: "Moving with family in February.", status: "requested" },
    { property: props[6]._id, requester: hunter._id, name: hunter.name, phone: hunter.phone, preferredDate: daysFromNow(4), timeSlot: "afternoon", status: "confirmed", confirmedFor: daysFromNow(4), managerNote: "Meet at the estate gate, ask for Brian." },
    { property: props[1]._id, requester: tenantB._id, name: tenantB.name, phone: tenantB.phone, preferredDate: daysFromNow(1), timeSlot: "evening", status: "requested" },
  ]);
  await User.updateOne({ _id: hunter._id }, { savedProperties: [props[2]._id, props[6]._id, props[7]._id] });

  console.log("\nSeeded Oasis demo data. Password for every account:", DEMO_PASSWORD);
  console.table([
    ["admin", "admin@oasis.test"],
    ["landlord (approved)", "landlord@oasis.test"],
    ["agent (approved)", "agent@oasis.test"],
    ["landlord (pending)", "newlandlord@oasis.test"],
    ["agent (pending)", "newagent@oasis.test"],
    ["tenant with lease", "tenant@oasis.test"],
    ["house hunter", "hunter@oasis.test"],
  ]);
  void admin;
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error("Seeding failed:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});
