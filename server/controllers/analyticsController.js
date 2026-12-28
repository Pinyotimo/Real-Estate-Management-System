const Property = require("../models/Property");
const Payment = require("../models/Payment");
const TenantAssignment = require("../models/TenantAssignment");
const ViewingRequest = require("../models/ViewingRequest");
const Inquiry = require("../models/Inquiry");
const { managedPropertyIds } = require("../utils/access");
const { buildLedger } = require("../utils/ledger");

// Analytics for the properties a user manages (admins see everything).
// Every figure is worked out from stored payments, leases, listings, viewings
// and enquiries. Where the data can't answer a question the value is null,
// so the client can say "not enough data" instead of showing a false zero.

const RANGES = {
  "7d": { days: 7, bucket: "day" },
  "30d": { days: 30, bucket: "day" },
  "3m": { months: 3, bucket: "week" },
  "6m": { months: 6, bucket: "month" },
  "12m": { months: 12, bucket: "month" },
};

const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const startOfWeek = (d) => {
  const s = startOfDay(d);
  const shift = (s.getDay() + 6) % 7; // weeks start on Monday
  s.setDate(s.getDate() - shift);
  return s;
};

const rangeWindow = (key, now = new Date()) => {
  const cfg = RANGES[key] || RANGES["6m"];
  let from;
  if (cfg.days) {
    from = startOfDay(now);
    from.setDate(from.getDate() - (cfg.days - 1));
  } else if (cfg.bucket === "week") {
    from = startOfWeek(now);
    from.setDate(from.getDate() - 7 * 12); // 13 weeks ≈ 3 months
  } else {
    from = new Date(now.getFullYear(), now.getMonth() - (cfg.months - 1), 1);
  }
  const length = now - from;
  const prevFrom = new Date(from.getTime() - length);
  return { key: RANGES[key] ? key : "6m", from, to: now, prevFrom, bucket: cfg.bucket };
};

// Ordered list of buckets from `from` to `to`.
const makeBuckets = (from, to, bucket) => {
  const out = [];
  const cur = new Date(from);
  while (cur <= to && out.length < 400) {
    const start = new Date(cur);
    let end;
    if (bucket === "day") {
      end = new Date(cur);
      end.setDate(end.getDate() + 1);
    } else if (bucket === "week") {
      end = new Date(cur);
      end.setDate(end.getDate() + 7);
    } else {
      end = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    }
    out.push({ key: bucket === "month" ? monthKey(start) : dayKey(start), start, end });
    cur.setTime(end.getTime());
  }
  return out;
};

const bucketOf = (buckets, date) => {
  if (!date) return null;
  const t = new Date(date).getTime();
  return buckets.find((b) => t >= b.start.getTime() && t < b.end.getTime()) || null;
};

const areaOf = (p) => (p.estate || "").trim() || (p.county || "").trim() || "Area not set";

// @route GET /api/analytics?range=7d|30d|3m|6m|12m   (landlord / agent / admin)
const getAnalytics = async (req, res) => {
  try {
    const now = new Date();
    const win = rangeWindow(String(req.query.range || "6m"), now);
    const buckets = makeBuckets(win.from, now, win.bucket);
    const propertyIds = await managedPropertyIds(req.user);

    const [properties, leases, payments, viewings, inquiries] = await Promise.all([
      Property.find({ _id: { $in: propertyIds } })
        .select("title estate county price status listingType createdAt hidden bedrooms")
        .lean(),
      TenantAssignment.find({ property: { $in: propertyIds } }).lean(),
      Payment.find({ property: { $in: propertyIds }, status: { $ne: "rejected" } })
        .select("property assignment amount paymentType status paidAt createdAt")
        .lean(),
      ViewingRequest.find({ property: { $in: propertyIds }, createdAt: { $gte: win.from } })
        .select("property createdAt")
        .lean(),
      Inquiry.find({ propertyId: { $in: propertyIds }, createdAt: { $gte: win.from } })
        .select("propertyId createdAt")
        .lean(),
    ]);

    const propById = new Map(properties.map((p) => [String(p._id), p]));
    const paidAt = (p) => new Date(p.paidAt || p.createdAt);
    const inWindow = (d, from = win.from, to = now) => d >= from && d <= to;

    // Ledgers for every lease that has started billing (terminated ones included,
    // so older months still count what was due).
    const byLease = new Map();
    payments.forEach((p) => {
      const k = String(p.assignment);
      if (!byLease.has(k)) byLease.set(k, []);
      byLease.get(k).push(p);
    });
    const ledgers = leases.map((l) => ({ lease: l, ledger: buildLedger(l, byLease.get(String(l._id)) || [], now) }));
    const liveLedgers = ledgers.filter(({ lease }) => ["active", "notice_given"].includes(lease.status));

    // ---- Revenue and collections per bucket --------------------------------
    const series = buckets.map((b) => ({
      period: b.key,
      collected: 0, // confirmed rent
      deposits: 0, // confirmed deposits received
      refunds: 0, // deposits paid back
      other: 0, // service charge and utilities, confirmed
      pending: 0, // tenant-recorded, awaiting confirmation
      expected: 0, // rent that fell due in this bucket
      overdue: 0, // part of that rent still unpaid today
    }));
    const seriesByKey = new Map(series.map((s) => [s.period, s]));

    payments.forEach((p) => {
      const d = paidAt(p);
      const b = bucketOf(buckets, d);
      if (!b) return;
      const row = seriesByKey.get(b.key);
      const type = p.paymentType || "rent";
      if (p.status === "pending") {
        row.pending += p.amount;
        return;
      }
      if (type === "rent") row.collected += p.amount;
      else if (type === "deposit") row.deposits += p.amount;
      else if (type === "deposit_refund") row.refunds += p.amount;
      else row.other += p.amount;
    });

    let anyCharges = false;
    ledgers.forEach(({ ledger }) => {
      ledger.statement.forEach((s) => {
        const b = bucketOf(buckets, s.dueDate);
        if (!b) return;
        anyCharges = true;
        const row = seriesByKey.get(b.key);
        row.expected += s.amount;
        row.overdue += s.outstanding;
      });
    });

    const sumIn = (from, to, pred) =>
      payments.filter((p) => pred(p) && inWindow(paidAt(p), from, to)).reduce((a, p) => a + p.amount, 0);
    const isConfirmedRent = (p) => p.status !== "pending" && (p.paymentType || "rent") === "rent";
    const isConfirmedDeposit = (p) => p.status !== "pending" && p.paymentType === "deposit";

    const collected = sumIn(win.from, now, isConfirmedRent);
    const collectedPrev = sumIn(win.prevFrom, win.from, isConfirmedRent);
    const expected = series.reduce((a, s) => a + s.expected, 0);
    const deposits = sumIn(win.from, now, isConfirmedDeposit);

    // ---- Where money stands today -------------------------------------------
    const outstanding = liveLedgers.reduce((a, { ledger }) => a + Math.max(0, ledger.balance), 0);
    const overdueNow = liveLedgers.reduce(
      (a, { ledger }) => a + ledger.statement.filter((s) => s.outstanding > 0 && new Date(s.dueDate) < now).reduce((x, s) => x + s.outstanding, 0),
      0
    );
    const pendingNow = payments.filter((p) => p.status === "pending").reduce((a, p) => a + p.amount, 0);
    const pendingCount = payments.filter((p) => p.status === "pending").length;
    const depositsHeld = liveLedgers.reduce((a, { ledger }) => a + ledger.depositHeld, 0);
    const depositsOutstanding = liveLedgers.reduce((a, { ledger }) => a + ledger.depositOutstanding, 0);

    // ---- Occupancy ------------------------------------------------------------
    const statuses = ["occupied", "available", "reserved", "unavailable"];
    const occupancy = statuses.map((s) => ({ status: s, count: properties.filter((p) => (p.status || "available") === s).length }));
    const total = properties.length;
    const occupied = occupancy[0].count;
    const lettable = total - occupancy[3].count;

    // ---- Per property ------------------------------------------------------------
    const perProperty = properties.map((p) => {
      const id = String(p._id);
      const income = payments
        .filter((x) => String(x.property) === id && isConfirmedRent(x) && inWindow(paidAt(x)))
        .reduce((a, x) => a + x.amount, 0);
      const own = liveLedgers.filter(({ lease }) => String(lease.property) === id);
      return {
        id,
        title: p.title,
        area: areaOf(p),
        status: p.status || "available",
        price: p.price || 0,
        listingType: p.listingType || "For Rent",
        income,
        owed: own.reduce((a, { ledger }) => a + Math.max(0, ledger.balance), 0),
        viewings: viewings.filter((v) => String(v.property) === id).length,
        enquiries: inquiries.filter((q) => String(q.propertyId) === id).length,
      };
    });
    const rentals = perProperty.filter((p) => !/sale/i.test(p.listingType));

    // ---- Per neighbourhood ------------------------------------------------------
    const areas = new Map();
    perProperty.forEach((p) => {
      if (!areas.has(p.area)) {
        areas.set(p.area, { area: p.area, count: 0, occupied: 0, available: 0, reserved: 0, unavailable: 0, rentPrices: [], income: 0, viewings: 0, enquiries: 0 });
      }
      const a = areas.get(p.area);
      a.count += 1;
      a[p.status] += 1;
      if (!/sale/i.test(p.listingType) && p.price > 0) a.rentPrices.push(p.price);
      a.income += p.income;
      a.viewings += p.viewings;
      a.enquiries += p.enquiries;
    });
    const neighbourhoods = [...areas.values()]
      .map(({ rentPrices, ...a }) => ({
        ...a,
        avgRent: rentPrices.length ? Math.round(rentPrices.reduce((x, y) => x + y, 0) / rentPrices.length) : null,
        occupancyRate: a.count - a.unavailable > 0 ? Math.round((a.occupied / (a.count - a.unavailable)) * 100) : null,
      }))
      .sort((x, y) => y.count - x.count || x.area.localeCompare(y.area));

    // ---- Activity over time: demand and supply -------------------------------------
    const activity = buckets.map((b) => ({ period: b.key, viewings: 0, enquiries: 0, listings: 0, moveIns: 0 }));
    const actByKey = new Map(activity.map((a) => [a.period, a]));
    const bump = (date, field) => {
      const b = bucketOf(buckets, date);
      if (b) actByKey.get(b.key)[field] += 1;
    };
    viewings.forEach((v) => bump(v.createdAt, "viewings"));
    inquiries.forEach((q) => bump(q.createdAt, "enquiries"));
    properties.forEach((p) => bump(p.createdAt, "listings"));
    leases.filter((l) => !["pending_invite", "pending_documents"].includes(l.status)).forEach((l) => bump(l.startDate, "moveIns"));

    const recentPayments = await Payment.find({ property: { $in: propertyIds } })
      .sort({ paidAt: -1, createdAt: -1 })
      .limit(6)
      .populate("tenant", "name")
      .populate("property", "title")
      .select("amount paymentType paymentMethod status paidAt createdAt tenant property")
      .lean();

    res.json({
      success: true,
      data: {
        recentPayments: recentPayments.map((p) => ({
          id: String(p._id),
          tenant: p.tenant?.name || "Tenant",
          property: p.property?.title || "",
          amount: p.amount,
          type: p.paymentType || "rent",
          method: p.paymentMethod,
          status: p.status || "confirmed",
          date: p.paidAt || p.createdAt,
        })),
        range: { key: win.key, from: win.from, to: now, bucket: win.bucket },
        currency: "KES",
        summary: {
          collected,
          collectedPrev: collectedPrev > 0 ? collectedPrev : null,
          collectedChange: collectedPrev > 0 ? Math.round(((collected - collectedPrev) / collectedPrev) * 1000) / 10 : null,
          expected: anyCharges ? expected : null,
          collectionRate: anyCharges && expected > 0 ? Math.round((collected / expected) * 1000) / 10 : null,
          deposits,
          outstanding,
          overdue: overdueNow,
          pending: pendingNow,
          pendingCount,
          depositsHeld,
          depositsOutstanding,
          activeLeases: liveLedgers.length,
          properties: total,
          occupancyRate: lettable > 0 ? Math.round((occupied / lettable) * 1000) / 10 : null,
        },
        series,
        hasCharges: anyCharges,
        occupancy,
        properties: perProperty,
        topEarners: [...rentals].filter((p) => p.income > 0).sort((a, b) => b.income - a.income).slice(0, 8),
        neighbourhoods,
        activity,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAnalytics, rangeWindow, makeBuckets };
