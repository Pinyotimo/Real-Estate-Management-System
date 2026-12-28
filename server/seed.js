// Demo data for Oasis Property Management.
// Usage: npm run seed   (wipes users, properties, leases, payments, repairs and viewings)
//        npm run seed -- --yes   to seed a hosted (non-local) database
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
const ListingReport = require("./models/ListingReport");
const PaymentIntent = require("./models/PaymentIntent");
const AuditLog = require("./models/AuditLog");
const { locate } = require("./utils/geo");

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

// Loads the demo data into the database mongoose is already connected to.
// Deletes users, listings, leases, payments, repairs and viewings first.
const seedDemoData = async () => {
  console.log("Clearing demo collections...");

  await Promise.all([
    User.deleteMany({}),
    Property.deleteMany({}),
    TenantAssignment.deleteMany({}),
    Payment.deleteMany({}),
    Complaint.deleteMany({}),
    ViewingRequest.deleteMany({}),
    Notification.deleteMany({}),
    ListingReport.deleteMany({}),
    PaymentIntent.deleteMany({}),
    AuditLog.deleteMany({}),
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

  const landlord2 = await make({
    name: "Peter Mwangi",
    email: "landlord2@oasis.test",
    phone: "+254711000010",
    role: "landlord",
    onboarding: approved({
      businessName: "Mwangi Court",
      counties: ["Nairobi"],
      unitCount: 6,
      payoutMethod: "mpesa_paybill",
      payoutReference: "247247",
      // A pending change of Paybill, to show the admin check
      payoutChange: { method: "mpesa_till", reference: "556677", requestedAt: daysFromNow(0) },
    }),
  });

  const tenantA = await make({ name: "Amina Mohamed", email: "tenant@oasis.test", phone: "+254755000006", role: "tenant" });
  const tenantB = await make({ name: "Kevin Mwangi", email: "kevin@oasis.test", phone: "+254766000007", role: "tenant" });
  const tenantC = await make({ name: "Faith Achieng", email: "faith@oasis.test", phone: "+254777000008", role: "tenant" });
  const hunter = await make({ name: "Daniel Kiprop", email: "hunter@oasis.test", phone: "+254788000009", role: "tenant" });
  const tenantD = await make({ name: "Joyce Wambui", email: "joyce@oasis.test", phone: "+254799000011", role: "tenant" });
  const tenantE = await make({ name: "Samuel Kariuki", email: "samuel@oasis.test", phone: "+254700000012", role: "tenant" });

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
    { title: "1-bed with balcony, Kileleshwa", estate: "Kileleshwa", houseType: "Apartment", price: 55000, bedrooms: 1, bathrooms: 1, squareMeters: 65, amenities: ["Lift", "Borehole", "Parking", "Balcony"], images: [img("photo-1536376072261-38c75010e6c9")], status: "occupied", landlord: landlord2._id, user: landlord2._id },
    { title: "2-bed garden flat, Lavington", estate: "Lavington", houseType: "Apartment", price: 90000, bedrooms: 2, bathrooms: 2, squareMeters: 120, amenities: ["Garden", "DSQ", "Parking", "CCTV"], images: [img("photo-1600607687939-ce8a6c25118c")], status: "occupied", landlord: landlord2._id, agent: agent._id, user: agent._id, depositMonths: 2 },
    { title: "Studio near Sarit, Westlands", estate: "Westlands", houseType: "Studio", price: 35000, bedrooms: 0, bathrooms: 1, squareMeters: 34, amenities: ["Wi-Fi", "Gym", "Lift"], images: [img("photo-1554995207-c18c203602cb")], status: "available", agent: agent._id, user: agent._id },
    { title: "3-bed bungalow, Karen", estate: "Karen", houseType: "Bungalow", price: 180000, bedrooms: 3, bathrooms: 3, squareMeters: 260, amenities: ["Garden", "Borehole", "Electric fence", "DSQ"], images: [img("photo-1580587771525-78b9dba3b914")], status: "available", landlord: landlord._id, user: landlord._id, depositMonths: 2 },
    { title: "2-bed apartment, Kasarani", estate: "Kasarani", houseType: "Apartment", price: 25000, bedrooms: 2, bathrooms: 1, squareMeters: 70, amenities: ["Parking", "Water 24/7"], images: [img("photo-1493663284031-b7e3aefcae8e")], status: "available", agent: agent._id, user: agent._id },
    { title: "Bedsitter, Rongai", estate: "Rongai", county: "Kajiado", houseType: "Bedsitter", price: 9000, bedrooms: 0, bathrooms: 1, squareMeters: 20, amenities: ["Water 24/7"], images: [img("photo-1505873242700-f289a29e1e0f")], status: "reserved", landlord: landlord._id, user: landlord._id },
    { title: "Sea-view 2-bed, Nyali", estate: "Nyali", county: "Mombasa", houseType: "Apartment", price: 60000, bedrooms: 2, bathrooms: 2, squareMeters: 105, amenities: ["Swimming pool", "Backup generator", "Balcony"], images: [img("photo-1499793983690-e29da59ef1c2")], status: "available", agent: agent._id, user: agent._id },
    { title: "Plot for sale, Kitengela", estate: "Kitengela", county: "Kajiado", houseType: "Land / Plot", listingType: "For Sale", propertyCategory: "Land", price: 1800000, bedrooms: 0, bathrooms: 0, squareMeters: 450, amenities: ["Title deed ready", "Water connection"], images: [img("photo-1500382017468-9049fed747ef")], status: "available", agent: agent._id, user: agent._id, depositMonths: 0 },
  ];
  const RULES = [
    "Rent is due on the date in your lease. Pay only to the Paybill or Till shown in Oasis.",
    "Quiet hours are 10pm to 6am.",
    "No subletting or Airbnb without written permission.",
    "Visitors staying more than 7 nights must be registered with the caretaker.",
    "Keep corridors and parking clear. Park only in your allocated bay.",
    "Report leaks and electrical faults in Oasis as soon as you notice them.",
    "Give one month's written notice before moving out.",
  ];
  const props = await Property.insertMany(
    list.map((p, i) => {
      const seedKey = `seed-${i}`;
      const merged = { ...base, ...p };
      return {
        ...merged,
        description: `${p.title}. Quiet, secure and close to shops and matatu routes. Viewings by appointment through Oasis.`,
        depositMonths: p.depositMonths ?? 1,
        createdAt: daysFromNow(-i * 2),
        geo: locate({ estate: merged.estate, county: merged.county, seed: seedKey }) || undefined,
        houseRules: i % 3 === 0 ? RULES : [],
      };
    })
  );
  const [kilimani2, , , westlands1, ruaka] = props;
  const kileleshwa1 = props.find((p) => p.title.startsWith("1-bed with balcony"));
  const lavington2 = props.find((p) => p.title.startsWith("2-bed garden flat"));

  // Leases
  const leaseA = await TenantAssignment.create({ property: kilimani2._id, tenant: tenantA._id, assignedBy: agent._id, unitLabel: "B4", agreedRent: 65000, depositRequired: 65000, billingCycleDay: 5, status: "active", startDate: monthsAgo(5, 5) });
  const leaseB = await TenantAssignment.create({ property: westlands1._id, tenant: tenantB._id, assignedBy: agent._id, unitLabel: "7C", agreedRent: 48000, depositRequired: 48000, billingCycleDay: 1, status: "active", startDate: monthsAgo(3, 1) });
  const leaseC = await TenantAssignment.create({ property: ruaka._id, tenant: tenantC._id, assignedBy: landlord._id, unitLabel: "G2", agreedRent: 12000, depositRequired: 12000, billingCycleDay: 10, status: "active", startDate: monthsAgo(8, 10) });
  // A tenant moving out, with a deposit settlement waiting for her answer
  const leaseD = await TenantAssignment.create({
    property: kileleshwa1._id, tenant: tenantD._id, assignedBy: landlord2._id, unitLabel: "4A", agreedRent: 55000, depositRequired: 55000,
    billingCycleDay: 1, status: "notice_given", startDate: monthsAgo(11, 1), moveOutDate: daysFromNow(3), rulesAcceptedAt: monthsAgo(11, 1),
    moveInConfirmedAt: monthsAgo(11, 2),
    depositSettlement: { status: "proposed", deductions: [{ reason: "Repaint scuffed living room wall", amount: 6000 }, { reason: "Replace broken kitchen cabinet hinge", amount: 1500 }], proposedAt: daysFromNow(-1), proposedBy: landlord2._id, refundAmount: 47500 },
  });
  // A brand-new tenant still working through the move-in steps
  const leaseE = await TenantAssignment.create({
    property: lavington2._id, tenant: tenantE._id, assignedBy: agent._id, unitLabel: "2", agreedRent: 90000, depositRequired: 180000,
    billingCycleDay: 1, status: "active", startDate: daysFromNow(-6),
  });
  await Property.updateOne({ _id: kileleshwa1._id }, { tenantUser: tenantD._id, tenantName: tenantD.name });
  await Property.updateOne({ _id: lavington2._id }, { tenantUser: tenantE._id, tenantName: tenantE.name });
  await TenantAssignment.updateOne({ _id: leaseA._id }, { rulesAcceptedAt: monthsAgo(5, 5), moveInConfirmedAt: monthsAgo(5, 6), moveInChecklist: [{ item: "Keys (2 sets)", ok: true }, { item: "Kitchen taps", ok: false, note: "Slow drip" }, { item: "Windows and locks", ok: true }] });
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
    pay(leaseD, tenantD, kileleshwa1, 55000, monthsAgo(11, 1), { paymentType: "deposit" }),
    ...[11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((m) => pay(leaseD, tenantD, kileleshwa1, 55000, monthsAgo(m, 1))),
    pay(leaseE, tenantE, lavington2, 90000, daysFromNow(-6), { paymentType: "deposit", paymentMethod: "paystack", gateway: "paystack_test", reference: "PSK_TEST_SEED1", note: "Paystack test mode, no real money moved" }),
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

  // An open report on one listing, for the admin queue
  await ListingReport.create({
    property: props[13]._id,
    reporter: hunter._id,
    reason: "asked_payment_before_viewing",
    details: "Someone on WhatsApp said they were the agent and asked for KES 5,000 to hold the unit before I could view it.",
  });

  console.log("\nSeeded Oasis demo data. Password for every account:", DEMO_PASSWORD);
  console.table([
    ["admin", "admin@oasis.test"],
    ["landlord (approved)", "landlord@oasis.test"],
    ["landlord (payout change pending)", "landlord2@oasis.test"],
    ["agent (approved)", "agent@oasis.test"],
    ["landlord (pending)", "newlandlord@oasis.test"],
    ["agent (pending)", "newagent@oasis.test"],
    ["tenant with lease", "tenant@oasis.test"],
    ["tenant moving out (deposit settlement)", "joyce@oasis.test"],
    ["new tenant (move-in steps)", "samuel@oasis.test"],
    ["house hunter", "hunter@oasis.test"],
  ]);
  void admin;
};

const run = async () => {
  const connStr = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!connStr) throw new Error("MONGO_URI is missing from your .env file");
  // Seeding deletes everything first. On a hosted database, ask for an explicit --yes.
  const local = /(localhost|127\.0\.0\.1|mongo:27017)/.test(connStr);
  if (!local && !process.argv.includes("--yes")) {
    console.error("This database is not local. Seeding DELETES all users, listings, leases, payments and repairs first.");
    console.error("If that's what you want (e.g. a demo or test database), run: npm run seed -- --yes");
    process.exit(1);
  }
  await mongoose.connect(connStr);
  console.log("Connected.");
  await seedDemoData();
  await mongoose.disconnect();
};

module.exports = { seedDemoData, DEMO_PASSWORD };

if (require.main === module) {
  run().catch(async (err) => {
    console.error("Seeding failed:", err.message);
    await mongoose.disconnect();
    process.exit(1);
  });
}
