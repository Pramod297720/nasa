// services/NCM/ncm.service.js
import { HTTP422Error } from "../../errors/httpErrors.js";
import { NcmOrder } from "../../model/ncmOrder.js";
import { ncmApi } from "./ncmClient.js";

/**
 * Delivery type mapping:
 */
export const DELIVERY_TYPE_MAP = {
  Door2Door: "Pickup/Collect",
  Branch2Door: "Send",
  Door2Branch: "D2B",
  Branch2Branch: "B2B",
};

export async function getBranches() {
  return (await ncmApi.get("/api/v1/branches")).data;
}

export async function getRate({
  fromBranch,
  toBranch,
  deliveryType = "Door2Door",
}) {
  const type = DELIVERY_TYPE_MAP[deliveryType] || "Pickup/Collect";

  const response = await ncmApi.get("/api/v1/shipping-rate", {
    params: {
      creation: fromBranch,
      destination: toBranch,
      type,
    },
  });


  return response.data;
}

export async function createNcmOrderRecord({ ncmOrderId, mainOrderId, vendorOrderId, orderItemId, status, type }) {
  if (!ncmOrderId) throw new HTTP422Error("NCM Order ID is required");
  if (!mainOrderId) throw new HTTP422Error("Main Order ID is required");
  if (!vendorOrderId) throw new HTTP422Error("Vendor Order ID is required");
  if (!type) throw new HTTP422Error("Type is required");
  if (type === "RETURN" && !orderItemId) throw new HTTP422Error("Order Item ID is required for return");

  const ncmOrder = new NcmOrder({ ncmOrderId, mainOrderId, vendorOrderId, orderItemId, status, type });
  await ncmOrder.save();
}

export async function getNcmOrderRecord({ ncmOrderId }) {
  return await NcmOrder.findOne({ ncmOrderId });
}

export async function updateNcmOrderRecord({ ncmOrderId, status }) {
  return await NcmOrder.findOneAndUpdate({ ncmOrderId }, { status });
}

export async function createNcmOrder({
  name, phone, address, codCharge, fromBranch, toBranch,
  deliveryType = "Door2Door", weightKg = 1, packageName = "",
  vrefId = "", instruction = "", phone2 = "",
}) {
  const payload = {
    name,
    phone,
    phone2,
    cod_charge: String(codCharge || 0),
    address,
    fbranch: fromBranch,
    branch: toBranch,
    package: packageName.replace(/[^\x20-\x7E]/g, "").trim().slice(0, 255),
    vref_id: vrefId,
    instruction,
    delivery_type: deliveryType,
    weight: String(weightKg),
  };
  console.log("PAYLOAD", payload);
  const response = await ncmApi.post("/api/v1/order/create", payload);
  return response?.data;
}

export async function getNcmOrderDetails(orderid) {
  return (await ncmApi.get("/api/v1/order", { params: { id: orderid } })).data;
}

export async function getNcmOrderStatusHistory(orderid) {
  return (await ncmApi.get("/api/v1/order/status", { params: { id: orderid } })).data;
}

export async function getNcmBulkStatuses(orderIds = []) {
  return (await ncmApi.post("/api/v1/orders/statuses", { orders: orderIds })).data;
}

export async function addNcmOrderComment({ orderid, comments }) {
  const response = await ncmApi.post("/api/v1/comment", {
    orderid: String(orderid),
    comments: String(comments),
  });
  return response?.data;
}

export async function returnNcmOrder({ orderid, comment = "Order Return" }) {

  console.log("PAYLOAD xz", { orderid, comment });
  const response = await ncmApi.post("/api/v2/vendor/order/return", { pk: Number(orderid), comment: comment || undefined });
  return response?.data
}
