// Shared labels and colours for listing availability.
export const LISTING_STATUS = {
  available: { label: "Available", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-300" },
  vacant: { label: "Available", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-300" },
  reserved: { label: "Reserved", dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-300" },
  occupied: { label: "Let", dot: "bg-slate-400", text: "text-slate-600 dark:text-slate-300" },
  unavailable: { label: "Off market", dot: "bg-slate-400", text: "text-slate-600 dark:text-slate-300" },
};

export const statusOf = (property) => {
  const s = String(property?.status || "available").toLowerCase();
  const base = LISTING_STATUS[s] || LISTING_STATUS.available;
  if ((s === "available" || s === "vacant") && property?.availableFrom && new Date(property.availableFrom) > new Date()) {
    return {
      ...base,
      label: `From ${new Date(property.availableFrom).toLocaleDateString("en-KE", { day: "numeric", month: "short" })}`,
      dot: "bg-sky-500",
      text: "text-sky-700 dark:text-sky-300",
    };
  }
  return base;
};

export const isForSale = (property) => /sale/i.test(property?.listingType || "");

export const isOpenForViewing = (property) => !["occupied", "unavailable"].includes(property?.status);

export const bedroomLabel = (n, houseType) => {
  if (!n) return /bedsitter/i.test(houseType || "") ? "Bedsitter" : /studio/i.test(houseType || "") ? "Studio" : null;
  return `${n} bed${n === 1 ? "" : "s"}`;
};

// What a tenant pays to move in: first month + deposit (+ service charge).
export const moveInCost = (property) => {
  if (!property || isForSale(property)) return 0;
  const rent = Number(property.price) || 0;
  const months = property.depositMonths ?? 1;
  return rent + rent * months + (Number(property.serviceCharge) || 0);
};
