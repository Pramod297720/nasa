import fs from "fs";
import { getNcmBulkStatuses } from "../src/services/NCM/ncm.service.js";
import { withNcmRetry } from "../src/services/NCM/ncmRetry.js";

function loadOrderIds() {
  // 1) Prefer lastOrder.json
  if (fs.existsSync("./data/lastOrder.json")) {
    const { orderid } = JSON.parse(
      fs.readFileSync("./data/lastOrder.json", "utf8"),
    );
    if (orderid) return [Number(orderid)];
  }

  // 2) Otherwise read from shipments.json (if you have it)
  if (fs.existsSync("./data/storage/shipments.json")) {
    const shipments = JSON.parse(
      fs.readFileSync("./data/storage/shipments.json", "utf8"),
    );
    const ids = shipments.map((s) => Number(s?.ncm?.orderid)).filter(Boolean);
    if (ids.length) return ids;
  }

  return [];
}

async function main() {
  const ids = loadOrderIds();
  if (!ids.length) {
    console.log("❌ No order IDs found. Create an order first.");
    process.exit(1);
  }

  console.log("Checking NCM statuses for:", ids);

  const bulk = await withNcmRetry(() => getNcmBulkStatuses(ids), {
    maxRetries: 10,
  });

  console.log("✅ Bulk status result:", bulk);

  // Simple PASS/FAIL check
  const resultKeys = Object.keys(bulk?.result || {});
  if (resultKeys.length) {
    console.log("✅ WORKING: Got statuses for", resultKeys.length, "order(s)");
  } else {
    console.log("⚠️ No statuses returned. Check if order IDs are valid.");
  }
}

main().catch((e) => {
  console.error("❌ Error:", e.response?.data || e.message);
});
