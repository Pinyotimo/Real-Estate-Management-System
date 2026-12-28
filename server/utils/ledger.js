// Rent and deposit balances for a lease, worked out from the lease terms and
// the payments that a landlord or agent has confirmed. Nothing here is stored,
// so a correction to a payment or a lease always shows up straight away.

const pad = (n) => String(n).padStart(2, "0");
const periodKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

const dueDateFor = (year, month, day, startDate) => {
  const due = new Date(year, month, Math.min(day || 1, 28));
  // The first month is due on the move-in date, not before it.
  if (startDate && due < startDate) return new Date(startDate);
  return due;
};

/**
 * @param {object} lease    TenantAssignment (plain object or document)
 * @param {Array}  payments Payments for this lease (any status)
 * @param {Date}   now
 */
const buildLedger = (lease, payments = [], now = new Date()) => {
  const rent = Number(lease.agreedRent) || 0;
  const start = lease.startDate ? new Date(lease.startDate) : new Date(lease.createdAt || now);
  const endCap = lease.moveOutDate ? new Date(lease.moveOutDate) : null;
  const stopAt = endCap && endCap < now ? endCap : now;
  const billingDay = lease.billingCycleDay || 1;
  const counts = !["pending_invite", "pending_documents"].includes(lease.status);

  const confirmed = payments.filter((p) => (p.status || "confirmed") === "confirmed");
  const pending = payments.filter((p) => p.status === "pending");
  const sum = (list, types) =>
    list.filter((p) => types.includes(p.paymentType || "rent")).reduce((a, p) => a + Number(p.amount || 0), 0);

  // Monthly rent charges up to today
  const periods = [];
  if (counts && rent > 0) {
    let y = start.getFullYear();
    let m = start.getMonth();
    for (let i = 0; i < 240; i += 1) {
      const due = dueDateFor(y, m, billingDay, i === 0 ? start : null);
      if (due > stopAt) break;
      periods.push({ period: `${y}-${pad(m + 1)}`, dueDate: due, amount: rent });
      m += 1;
      if (m > 11) { m = 0; y += 1; }
    }
  }

  const opening = Number(lease.openingBalance || 0) + (periods.length === 0 ? 0 : 0);
  const rentCharged = periods.reduce((a, p) => a + p.amount, 0) + opening;
  const rentPaid = sum(confirmed, ["rent"]);

  // Allocate rent paid to the oldest month first
  let pool = rentPaid - opening;
  const statement = periods.map((p) => {
    const applied = Math.max(0, Math.min(p.amount, pool));
    pool -= applied;
    const outstanding = p.amount - applied;
    let state = "paid";
    if (outstanding > 0) state = applied > 0 ? "partial" : "unpaid";
    return { ...p, paid: applied, outstanding, state };
  });

  // Next due date
  let nextDue = null;
  if (counts && rent > 0 && lease.status !== "terminated") {
    const last = periods[periods.length - 1];
    const base = last ? new Date(last.dueDate) : start;
    nextDue = last
      ? dueDateFor(base.getFullYear(), base.getMonth() + 1, billingDay)
      : dueDateFor(start.getFullYear(), start.getMonth(), billingDay, start);
  }

  const depositRequired = Number(lease.depositRequired || 0);
  const depositHeld =
    Number(lease.securityDepositPaid || 0) + sum(confirmed, ["deposit"]) - sum(confirmed, ["deposit_refund"]);

  const balance = rentCharged - rentPaid;
  const overdueMonths = statement.filter((s) => s.outstanding > 0).length;

  return {
    rent,
    currency: "KES",
    rentCharged,
    rentPaid,
    balance, // positive = tenant owes, negative = credit
    credit: balance < 0 ? -balance : 0,
    overdueMonths,
    nextDueDate: nextDue,
    nextDueAmount: nextDue ? Math.max(0, rent + Math.max(0, balance)) : 0,
    depositRequired,
    depositHeld,
    depositOutstanding: Math.max(0, depositRequired - depositHeld),
    pendingAmount: pending.reduce((a, p) => a + Number(p.amount || 0), 0),
    pendingCount: pending.length,
    statement: statement.reverse(), // newest month first
    currentPeriod: periodKey(now),
  };
};

module.exports = { buildLedger, periodKey };
