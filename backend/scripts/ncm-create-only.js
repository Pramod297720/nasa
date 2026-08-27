import fs from "fs";
import { createNcmOrder } from "../src/services/NCM/ncm.service.js";

function saveLastOrder(orderid) {
  fs.writeFileSync(
    "./data/lastOrder.json",
    JSON.stringify({ orderid }, null, 2),
  );
}

async function main() {
  const created = await createNcmOrder({
    name: "Test Customer",
    phone: "9841234567",
    address: "Test Address, Ward 10, Kathmandu, Nepal",
    codCharge: 999,
    fromBranch: "TINKUNE",
    toBranch: "POKHARA",
    deliveryType: "Door2Door",
    weightKg: 1,
    packageName: "Test Package",
    vrefId: "PO830827S001V1",
    instruction: "Call before delivery",
  });

  console.log("✅ Created:", created);
  saveLastOrder(created.orderid);
  console.log("✅ Saved orderid to data/lastOrder.json");
}

main().catch((e) => console.error("❌ Error:", e.response?.data || e.message));
