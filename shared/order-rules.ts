/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
export const ORDER_STATUSES = ["new", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned", "rto"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const TERMINAL = new Set<OrderStatus>(["cancelled", "returned", "rto"]);

/** Explicit workflow: terminal states cannot be resurrected. */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to || TERMINAL.has(from)) return false;
  if (to === "confirmed") return from === "new";
  if (to === "packed") return from === "confirmed";
  if (to === "shipped") return from === "packed";
  if (to === "delivered") return from === "shipped";
  if (to === "cancelled") return ["new", "confirmed", "packed"].includes(from);
  if (to === "returned") return from === "delivered";
  if (to === "rto") return from === "shipped";
  return false;
}

export function isTerminal(status: OrderStatus): boolean { return TERMINAL.has(status); }
export function shouldReleaseStock(oldStatus: OrderStatus, newStatus: OrderStatus): boolean {
  return ["cancelled", "returned", "rto"].includes(newStatus) && !isTerminal(oldStatus);
}
