import fs from "fs";
import {
  getNcmOrderDetails,
  getNcmOrderStatusHistory,
} from "../src/services/NCM/ncm.service.js";
import { withNcmRetry } from "../src/services/NCM/ncmRetry.js";

function loadLastOrder() {
  return JSON.parse(fs.readFileSync("./data/lastOrder.json", "utf8"));
}

async function main() {
  const { orderid } = loadLastOrder();
  console.log("Checking orderid:", orderid);

  const details = await withNcmRetry(() => getNcmOrderDetails(orderid), {
    maxRetries: 10,
  });
  console.log("✅ Details:", details);

  const history = await withNcmRetry(() => getNcmOrderStatusHistory(orderid), {
    maxRetries: 10,
  });
  console.log("✅ Status history:", history);
}

main().catch((e) => console.error("❌ Error:", e.response?.data || e.message));
