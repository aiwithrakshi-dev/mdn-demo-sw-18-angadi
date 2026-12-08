/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { describe, expect, it } from "vitest";
import { canTransition, shouldReleaseStock } from "../shared/order-rules";

describe("order rules", () => {
  it("allows only the forward fulfilment workflow", () => {
    expect(canTransition("new", "confirmed")).toBe(true);
    expect(canTransition("confirmed", "packed")).toBe(true);
    expect(canTransition("packed", "shipped")).toBe(true);
    expect(canTransition("shipped", "delivered")).toBe(true);
    expect(canTransition("new", "shipped")).toBe(false);
    expect(canTransition("delivered", "packed")).toBe(false);
  });
  it("allows cancellation only before shipping and post-shipping outcomes appropriately", () => {
    expect(canTransition("new", "cancelled")).toBe(true);
    expect(canTransition("packed", "cancelled")).toBe(true);
    expect(canTransition("shipped", "cancelled")).toBe(false);
    expect(canTransition("shipped", "rto")).toBe(true);
    expect(canTransition("delivered", "returned")).toBe(true);
  });
  it("never resurrects terminal statuses or releases stock twice", () => {
    expect(canTransition("cancelled", "confirmed")).toBe(false);
    expect(canTransition("rto", "shipped")).toBe(false);
    expect(shouldReleaseStock("packed", "cancelled")).toBe(true);
    expect(shouldReleaseStock("cancelled", "returned")).toBe(false);
    expect(shouldReleaseStock("delivered", "returned")).toBe(true);
  });
});
