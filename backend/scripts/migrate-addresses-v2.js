import "dotenv/config";
import mongoose from "mongoose";
import { User } from "../src/model/user.js";
import { Vendor } from "../src/model/vendor.js";
import { Order } from "../src/model/order.js";

const apply = process.argv.includes("--apply");
const fallback = (value, message) => String(value || "").trim() || message;

function migrateAddress(address = {}) {
  const { branch, branchId, label, city, cityName, street, streetAddress, ...clean } = address;
  return {
    ...clean,
    type: fallback(clean.type, "other").toLowerCase(),
    area: fallback(clean.area, "Not provided"),
    landmark: fallback(clean.landmark, "Not provided"),
    isDefault: Boolean(clean.isDefault),
  };
}

async function migrateUsers() {
  const users = await User.find({ "addresses.0": { $exists: true } }).lean();
  for (const user of users) {
    const addresses = user.addresses.map(migrateAddress);
    if (apply) await User.updateOne({ _id: user._id }, { $set: { addresses } });
  }
  return users.length;
}

async function migrateVendors() {
  const vendors = await Vendor.find({ $or: [{ registeredAddress: { $exists: true } }, { physicalAddress: { $exists: true } }] }).lean();
  for (const vendor of vendors) {
    const update = {};
    if (vendor.registeredAddress) update.registeredAddress = migrateAddress(vendor.registeredAddress);
    if (vendor.physicalAddress) update.physicalAddress = migrateAddress(vendor.physicalAddress);
    if (apply) await Vendor.updateOne({ _id: vendor._id }, { $set: update });
  }
  return vendors.length;
}

async function migrateOrders() {
  const orders = await Order.find({ shippingAddress: { $exists: true } }).lean();
  for (const order of orders) {
    const legacy = order.shippingAddress || {};
    const { branch, ...cleanAddress } = legacy;
    const shippingAddress = {
      ...migrateAddress(cleanAddress),
      fullName: fallback(cleanAddress.fullName || cleanAddress.receiverFullName, "Unknown"),
      phone: fallback(cleanAddress.phone || cleanAddress.phoneNumber1, ""),
    };
    const logistics = order.logistics || (branch ? {
      courier: "NCM",
      destinationBranch: branch,
      destinationBranchCode: "LEGACY",
      destinationBranchName: "Legacy branch",
      shippingZone: "legacy",
    } : undefined);
    if (apply) await Order.updateOne({ _id: order._id }, { $set: { shippingAddress, ...(logistics ? { logistics } : {}) } });
  }
  return orders.length;
}

if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required.");
await mongoose.connect(process.env.MONGO_URI);
const [users, vendors, orders] = await Promise.all([migrateUsers(), migrateVendors(), migrateOrders()]);
console.log(`${apply ? "Migrated" : "Dry run"}: ${users} users, ${vendors} vendors, ${orders} orders.`);
if (!apply) console.log("Run with --apply after reviewing a database backup.");
await mongoose.disconnect();
