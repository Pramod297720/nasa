"use client";

import { useEffect, useMemo, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  MapPin,
  Package,
  Store,
  Truck,
  X,
} from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import ProductDetailHeader from "@/components/product/ProductDetailHeader";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import SkeletonBlock from "@/components/ui/LoadingSkeleton";
import orderService from "@/lib/services/orderService";

const displayText = (value, fallback = "N/A") => {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (typeof value === "object") {
    return (
      value.name ||
      value.fullName ||
      value.vendorName ||
      value.label ||
      value.title ||
      value.value ||
      value.id ||
      fallback
    );
  }
  return String(value);
};

const normalizeText = (value) => displayText(value, "").toLowerCase();

const formatStatus = (status) =>
  displayText(status, "pending")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const formatMoney = (amount) => `Rs. ${Number(amount || 0).toLocaleString()}`;

const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const badgeClass = (status = "") => {
  const value = normalizeText(status);
  if (value.includes("deliver") || value === "completed" || value === "paid") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  }
  if (value.includes("cancel") || value.includes("fail") || value === "abandoned") {
    return "bg-rose-50 text-rose-700 ring-rose-100";
  }
  if (value.includes("ship") || value.includes("transit") || value.includes("packed")) {
    return "bg-blue-50 text-blue-700 ring-blue-100";
  }
  return "bg-amber-50 text-amber-700 ring-amber-100";
};

const StatusBadge = ({ status, icon: Icon }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${badgeClass(status)}`}>
    {Icon ? <Icon className="h-3 w-3" /> : null}
    {formatStatus(status)}
  </span>
);

const getItemsFromOrder = (order) =>
  (order?.vendors || order?.vendorOrders || []).flatMap((vendorOrder) => vendorOrder.items || []);

const normalizeVendor = (vendorOrder, index) => {
  const items = (vendorOrder.items || []).map((item) => {
    const price = item.price ?? item.priceAtPurchase ?? item.priceAtOrder ?? 0;
    const quantity = item.quantity || 1;
    return {
      id: displayText(item.id || item._id || `${vendorOrder.id || vendorOrder.vendorOrderId || index}-${item.sku || item.name}`, `item-${index}`),
      name: displayText(item.name || item.nameSnapshot || item.product?.name, "Product"),
      sku: displayText(item.sku || item.skuSnapshot || item.product?.sku, "N/A"),
      quantity,
      price,
      total: item.total ?? price * quantity,
      image: item.image || item.product?.thumbnailImage?.url || item.thumbnailImage?.url || null,
      status: item.status || item.fulfillmentStatus || item.logisticsStatus || "pending",
      paymentStatus: item.paymentStatus || "pending",
      logisticsStatus: item.logisticsStatus || item.fulfillmentStatus || "pending",
    };
  });

  return {
    id: displayText(vendorOrder.id || vendorOrder.vendorOrderId || vendorOrder._id || `vendor-${index}`, `vendor-${index}`),
    name: displayText(vendorOrder.vendorName || vendorOrder.vendor?.name || vendorOrder.vendor?.vendorName || vendorOrder.vendor, "Seller"),
    status: vendorOrder.status,
    subtotal: vendorOrder.subtotal ?? items.reduce((sum, item) => sum + item.total, 0),
    items,
  };
};

const getPaymentLabel = (method) => {
  const value = normalizeText(method);
  if (value === "cod" || value.includes("cash")) return "Cash on Delivery";
  if (value === "connect_ips") return "ConnectIPS";
  return method ? formatStatus(method) : "N/A";
};

const getApiErrorMessage = (error, fallback) =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const OrderDetailsSkeleton = () => (
  <>
    <ProductDetailHeader />
    <main className="min-h-[72vh] bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SkeletonBlock className="mb-5 h-5 w-28" />
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1 space-y-4">
              <SkeletonBlock className="h-4 w-28" />
              <SkeletonBlock className="h-9 w-64 max-w-full" />
              <SkeletonBlock className="h-4 w-48" />
              <div className="flex flex-wrap gap-2">
                <SkeletonBlock className="h-7 w-24 rounded-full" />
                <SkeletonBlock className="h-7 w-28 rounded-full" />
                <SkeletonBlock className="h-7 w-32 rounded-full" />
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 lg:min-w-72">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="mt-3 h-8 w-36" />
              <SkeletonBlock className="mt-4 h-10 w-32" />
            </div>
          </div>
        </section>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            {[0, 1].map((item) => (
              <section key={item} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 bg-slate-50 px-4 py-4">
                  <SkeletonBlock className="h-5 w-40" />
                </div>
                <div className="p-4 sm:p-5">
                  <div className="flex gap-4">
                    <SkeletonBlock className="h-20 w-20 shrink-0" />
                    <div className="min-w-0 flex-1 space-y-3">
                      <SkeletonBlock className="h-5 w-3/4" />
                      <SkeletonBlock className="h-4 w-1/2" />
                      <SkeletonBlock className="h-4 w-1/3" />
                    </div>
                  </div>
                </div>
              </section>
            ))}
          </div>
          <aside className="space-y-4">
            {[0, 1, 2].map((item) => (
              <section key={item} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <SkeletonBlock className="h-5 w-32" />
                <div className="mt-4 space-y-3">
                  <SkeletonBlock className="h-4 w-full" />
                  <SkeletonBlock className="h-4 w-5/6" />
                  <SkeletonBlock className="h-4 w-2/3" />
                </div>
              </section>
            ))}
          </aside>
        </div>
      </div>
    </main>
    <Footer />
  </>
);

export default function OrderTrackingPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = params.orderId;
  const queryClient = useQueryClient();
  const verifiedTxnRef = useRef(null);

  useEffect(() => {
    const txnId = searchParams.get("TXNID") || searchParams.get("txnid");
    if (!txnId || verifiedTxnRef.current === txnId) return;
    verifiedTxnRef.current = txnId;

    const verify = async () => {
      try {
        await orderService.verifyPayment(txnId);
        toast.success("ConnectIPS payment verified successfully.");
        await queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      } catch (verificationError) {
        toast.error(getApiErrorMessage(verificationError, "Unable to verify ConnectIPS payment."));
      } finally {
        router.replace(`/order/${orderId}`, { scroll: false });
      }
    };

    verify();
  }, [orderId, queryClient, router, searchParams]);

  const {
    data: orderDetails,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const res = await orderService.getOrderById(orderId);
      return res.data;
    },
    enabled: !!orderId,
  });

  const vendors = useMemo(
    () => (orderDetails?.vendors || orderDetails?.vendorOrders || []).map(normalizeVendor),
    [orderDetails],
  );
  const items = useMemo(() => vendors.flatMap((vendor) => vendor.items), [vendors]);
  const payment = orderDetails?.payment || {};
  const pricing = orderDetails?.pricing || {};
  const total = pricing.total ?? orderDetails?.totalAmount ?? orderDetails?.total ?? 0;
  const isOnlinePayment = normalizeText(payment.method) === "connect_ips";
  const shippingAddress = orderDetails?.customer?.shippingAddress || orderDetails?.shippingAddress || {};
  const deliveryName =
    shippingAddress.receiverFullName ||
    shippingAddress.fullName ||
    shippingAddress.name ||
    orderDetails?.customer?.name;
  const deliveryPhone =
    shippingAddress.phoneNumber1 ||
    shippingAddress.phone1 ||
    shippingAddress.phone ||
    orderDetails?.customer?.phone;
  const deliveryPhone2 = shippingAddress.phoneNumber2 || shippingAddress.phone2;

  const createPaymentMutation = useMutation({
    mutationFn: (id) => orderService.createPayment(id),
    onSuccess: (data) => {
      if (typeof data === "string" && data.includes("<form")) {
        const container = document.createElement("div");
        container.innerHTML = data;
        container.style.display = "none";
        document.body.appendChild(container);
        const form = container.querySelector("form");
        if (form) form.submit();
        return;
      }
      if (data?.redirectUrl) window.location.href = data.redirectUrl;
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError, "Failed to initiate payment"));
    },
  });

  const cancelOrderMutation = useMutation({
    mutationFn: (id) => orderService.cancelOrder(id),
    onSuccess: () => {
      toast.success("Order cancelled successfully.");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    },
    onError: (mutationError) => {
      toast.error(getApiErrorMessage(mutationError, "Failed to cancel order"));
    },
  });

  const canCancelOrder = () => {
    const status = normalizeText(orderDetails?.status);
    return !["delivered", "cancelled", "shipped", "completed"].includes(status);
  };

  const handleCancelOrder = () => {
    if (window.confirm("Cancel this order?")) {
      cancelOrderMutation.mutate(orderId);
    }
  };

  if (isLoading) {
    return <OrderDetailsSkeleton />;
  }

  return (
    <>
      <ProductDetailHeader />
      <main className="min-h-[72vh] bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <button
            onClick={() => router.push("/profile/orders")}
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-[#223d7b]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to orders
          </button>

          {error || !orderDetails ? (
            <div className="rounded-xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm">
              <AlertTriangle className="mx-auto h-10 w-10 text-rose-500" />
              <h1 className="mt-3 text-lg font-semibold text-slate-900">Order could not be loaded</h1>
              <p className="mt-1 text-sm text-slate-600">Please go back and open the order again.</p>
            </div>
          ) : (
            <>
              <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#223d7b]">ORDER DETAILS</p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                      Order #{displayText(orderDetails.orderId || orderId)}
                    </h1>
                    <p className="mt-2 text-sm text-slate-600">
                      Placed {formatDate(orderDetails.placedAt || orderDetails.orderDate || orderDetails.createdAt)}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <StatusBadge status={orderDetails.status} />
                      <StatusBadge status={payment.status} icon={CreditCard} />
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                        {normalizeText(payment.method) === "cod" ? <Truck className="h-3 w-3" /> : <CreditCard className="h-3 w-3" />}
                        {getPaymentLabel(payment.method)}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 lg:min-w-72">
                    <p className="text-sm text-slate-600">Order total</p>
                    <p className="mt-1 text-2xl font-bold text-slate-950">{formatMoney(total)}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {orderDetails.status === "awaiting_payment" && isOnlinePayment && (
                        <Button
                          onClick={() => createPaymentMutation.mutate(orderId)}
                          disabled={createPaymentMutation.isPending}
                          className="bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <CreditCard className="h-4 w-4" />
                          {createPaymentMutation.isPending ? "Redirecting..." : "Continue to pay"}
                        </Button>
                      )}
                      {canCancelOrder() && (
                        <Button
                          onClick={handleCancelOrder}
                          disabled={cancelOrderMutation.isPending}
                          variant="outline"
                          className="border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                        >
                          <X className="h-4 w-4" />
                          {cancelOrderMutation.isPending ? "Cancelling..." : "Cancel order"}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div className="space-y-4">
                  {vendors.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                      <Package className="mx-auto h-10 w-10 text-slate-300" />
                      <p className="mt-3 font-medium text-slate-700">No item details available.</p>
                    </div>
                  ) : (
                    vendors.map((vendor) => (
                      <section key={vendor.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <h2 className="flex items-center gap-2 font-semibold text-slate-950">
                              <Store className="h-4 w-4 text-slate-500" />
                              {displayText(vendor.name, "Seller")}
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                              {vendor.items.length} item{vendor.items.length === 1 ? "" : "s"}
                            </p>
                          </div>
                          <p className="font-semibold text-slate-900">{formatMoney(vendor.subtotal)}</p>
                        </div>

                        <div className="divide-y divide-slate-100">
                          {vendor.items.map((item) => (
                            <div key={item.id} className="p-4 sm:p-5">
                              <div className="flex gap-4">
                                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                                  {item.image ? (
                                    <img src={item.image} alt={displayText(item.name, "Product")} className="h-full w-full object-cover" />
                                  ) : (
                                    <Package className="h-6 w-6 text-slate-300" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-slate-950">{displayText(item.name, "Product")}</p>
                                  <p className="mt-1 text-sm text-slate-500">SKU: {displayText(item.sku)}</p>
                                  <p className="mt-1 text-sm text-slate-500">
                                    Qty {item.quantity} x {formatMoney(item.price)}
                                  </p>
                                  <div className="mt-3 flex flex-wrap gap-2">
                                    <StatusBadge status={item.status} />
                                    <StatusBadge status={item.paymentStatus} icon={CreditCard} />
                                    <StatusBadge status={item.logisticsStatus} icon={Truck} />
                                  </div>
                                </div>
                                <p className="hidden text-right font-semibold text-slate-950 sm:block">{formatMoney(item.total)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    ))
                  )}
                </div>

                <aside className="space-y-4">
                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="flex items-center gap-2 font-semibold text-slate-950">
                      <CreditCard className="h-4 w-4 text-slate-500" />
                      Payment
                    </h2>
                    <dl className="mt-4 space-y-3 text-sm">
                      <div className="flex justify-between gap-4">
                        <dt className="text-slate-500">Method</dt>
                        <dd className="font-medium text-slate-900">{getPaymentLabel(payment.method)}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-slate-500">Status</dt>
                        <dd><StatusBadge status={payment.status} /></dd>
                      </div>
                      {payment.txnId && payment.txnId !== "N/A" && (
                        <div className="flex justify-between gap-4">
                          <dt className="text-slate-500">Transaction</dt>
                          <dd className="break-all text-right font-medium text-slate-900">{payment.txnId}</dd>
                        </div>
                      )}
                      {payment.paidDate && (
                        <div className="flex justify-between gap-4">
                          <dt className="text-slate-500">Paid at</dt>
                          <dd className="text-right font-medium text-slate-900">{formatDate(payment.paidDate)}</dd>
                        </div>
                      )}
                    </dl>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="flex items-center gap-2 font-semibold text-slate-950">
                      <MapPin className="h-4 w-4 text-slate-500" />
                      Delivery address
                    </h2>
                    <div className="mt-4 space-y-1 text-sm text-slate-700">
                      <p className="font-medium text-slate-950">
                        {displayText(
                          deliveryName,
                        )}
                      </p>
                      <p>
                        {displayText(deliveryPhone)}
                      </p>
                      {deliveryPhone2 ? (
                        <p className="text-slate-500">Alt phone: {displayText(deliveryPhone2)}</p>
                      ) : null}
                      <p>{displayText(shippingAddress.area)}</p>
                      <p>
                        {displayText(shippingAddress.municipality)}
                        {shippingAddress.district
                          ? `, ${displayText(shippingAddress.district)}`
                          : ""}
                      </p>
                      <p>{displayText(shippingAddress.province)}</p>
                      {shippingAddress.postalCode ? (
                        <p className="text-slate-500">Postal code: {displayText(shippingAddress.postalCode)}</p>
                      ) : null}
                      {shippingAddress.landmark && (
                        <p className="pt-1 text-slate-500">
                          Landmark: {displayText(shippingAddress.landmark)}
                        </p>
                      )}
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="font-semibold text-slate-950">Summary</h2>
                    <dl className="mt-4 space-y-3 text-sm">
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Subtotal</dt>
                        <dd className="font-medium text-slate-900">{formatMoney(pricing.subtotal ?? items.reduce((sum, item) => sum + item.total, 0))}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-slate-500">Shipping</dt>
                        <dd className="font-medium text-slate-900">{pricing.shippingCharges ? formatMoney(pricing.shippingCharges) : "Free"}</dd>
                      </div>
                      {Number(pricing.discount || 0) > 0 && (
                        <div className="flex justify-between">
                          <dt className="text-slate-500">Discount</dt>
                          <dd className="font-medium text-emerald-700">-{formatMoney(pricing.discount)}</dd>
                        </div>
                      )}
                      <div className="border-t border-slate-200 pt-3">
                        <div className="flex justify-between text-base font-bold">
                          <dt>Total</dt>
                          <dd>{formatMoney(total)}</dd>
                        </div>
                      </div>
                    </dl>
                  </section>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
