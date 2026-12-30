/**
 * Pure formatting utilities shared across client and server components.
 * Uses Indian numbering system (en-IN) for INR ₹ amounts (lakhs / crores).
 */

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function formatINR(value, { decimals = false } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "₹0";
  return decimals
    ? inrDecimalFormatter.format(num)
    : inrFormatter.format(Math.round(num));
}

export function formatCompactINR(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "₹0";
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

export function formatNumber(value, fractionDigits = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0";
  if (fractionDigits > 0) {
    return num.toLocaleString("en-IN", {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
  }
  return numberFormatter.format(Math.round(num));
}

export function formatPercent(value, fractionDigits = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0%";
  return `${num.toFixed(fractionDigits)}%`;
}

export function formatHour(hour) {
  const h = ((Number(hour) % 24) + 24) % 24;
  return `${String(Math.floor(h)).padStart(2, "0")}:00`;
}

export function formatShortDate(isoString) {
  if (!isoString) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(isoString));
  } catch {
    return String(isoString);
  }
}
