export const rupeesToPaisa = (rupees) => {
  const amount = Number(rupees);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Payment amount must be positive");
  return Math.round(amount * 100);
};

export const calculateNcmCodAmount = ({ paymentMethod, items = [], shippingCharges = 0 }) => {
  if (paymentMethod === "connect_ips") return 0;
  if (paymentMethod !== "cod") throw new Error("Unsupported payment method");
  const products = items.reduce(
    (sum, item) => sum + Number(item.priceAtPurchase || 0) * Number(item.quantity || 0),
    0,
  );
  return Math.round((products + Number(shippingCharges || 0) + Number.EPSILON) * 100) / 100;
};
