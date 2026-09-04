import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function formatDate(date: string | Date | null | undefined) {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(date: string | Date | null | undefined) {
  if (!date) return "—";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function statusColor(status: string) {
  const map: Record<string, string> = {
    scheduled:        "bg-blue-100 text-blue-700",
    confirmed:        "bg-green-100 text-green-700",
    completed:        "bg-gray-100 text-gray-700",
    cancelled:        "bg-red-100 text-red-700",
    in_progress:      "bg-yellow-100 text-yellow-700",
    no_show:          "bg-orange-100 text-orange-700",
    pending:          "bg-yellow-100 text-yellow-700",
    paid:             "bg-green-100 text-green-700",
    partial:          "bg-blue-100 text-blue-700",
    draft:            "bg-gray-100 text-gray-700",
    ordered:          "bg-blue-100 text-blue-700",
    sample_collected: "bg-purple-100 text-purple-700",
    processing:       "bg-yellow-100 text-yellow-700",
    available:        "bg-green-100 text-green-700",
    occupied:         "bg-red-100 text-red-700",
    maintenance:      "bg-orange-100 text-orange-700",
    active:           "bg-green-100 text-green-700",
    inactive:         "bg-gray-100 text-gray-700",
  };
  return map[status] ?? "bg-gray-100 text-gray-600";
}