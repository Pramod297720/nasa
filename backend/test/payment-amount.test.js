import test from "node:test";
import assert from "node:assert/strict";
import { calculateNcmCodAmount, rupeesToPaisa } from "../src/services/paymentAmount.js";

test("ConnectIPS receives NPR in paisa", () => {
  assert.equal(rupeesToPaisa(1160), 116000);
  assert.equal(rupeesToPaisa(11.6), 1160);
});

test("prepaid NCM shipment collects zero COD", () => {
  assert.equal(calculateNcmCodAmount({
    paymentMethod: "connect_ips",
    items: [{ priceAtPurchase: 990, quantity: 1 }],
    shippingCharges: 170,
  }), 0);
});

test("COD NCM shipment receives product plus delivery in rupees", () => {
  assert.equal(calculateNcmCodAmount({
    paymentMethod: "cod",
    items: [{ priceAtPurchase: 990, quantity: 1 }],
    shippingCharges: 170,
  }), 1160);
});
