import assert from "node:assert/strict";
import test from "node:test";
import addressContract from "../../shared/address.schema.json" with { type: "json" };
import { addressSchema } from "../src/validators/addressSchema.js";
import { shippingAddressSchema } from "../src/validators/orderSchema.js";
import { requireBranchCode } from "../src/services/order/ship.order.js";

const address = {
  type: "home",
  province: "507f1f77bcf86cd799439011",
  district: "507f1f77bcf86cd799439012",
  municipality: "507f1f77bcf86cd799439013",
  area: "Lakeside",
  landmark: "Near the temple",
};

test("address CRUD contract accepts only the canonical delivery fields", () => {
  assert.deepEqual(addressSchema.parse(address), address);
  assert.throws(() => addressSchema.parse({ ...address, branch: "KTM01" }));
  assert.throws(() => addressSchema.parse({ ...address, phoneNumber1: "9800000000" }));
});

test("checkout payload normalizes ID-suffixed fields to the canonical address", () => {
  const parsed = shippingAddressSchema.parse({
    ...address,
    province: undefined,
    district: undefined,
    municipality: undefined,
    provinceId: address.province,
    districtId: address.district,
    municipalityId: address.municipality,
    areaId: address.area,
  });
  assert.equal(parsed.province, address.province);
  assert.equal(parsed.municipality, address.municipality);
  assert.equal(parsed.area, address.area);
});

test("canonical address contract has no customer courier or legacy fields", () => {
  for (const forbidden of ["branch", "branchId", "phoneNumber1", "label", "cityName"]) {
    assert.equal(Object.hasOwn(addressContract.properties, forbidden), false);
  }
});

test("NCM dispatch is blocked before any courier call when branch is absent", () => {
  assert.throws(
    () => requireBranchCode(undefined, "No delivery branch is available for this order location."),
    /No delivery branch is available/,
  );
  assert.equal(requireBranchCode("KTM01", "unused"), "KTM01");
});
