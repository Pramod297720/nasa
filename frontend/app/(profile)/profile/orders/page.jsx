"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Package,
  Search,
  ShoppingBag,
  Truck,
} from "lucide-react";
import ProductDetailHeader from "@/components/product/ProductDetailHeader";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import orderService from "@/lib/services/orderService";

const PAGE_SIZE = 10;

const normalizeText = (value) => String(value || "").toLowerCase();

const statusStyle = (status = "") => {
  const value = status.toLowerCase();
  if (value.includes("deliver")) return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  if (value.includes("cancel") || value.includes("fail")) return "bg-rose-50 text-rose-700 ring-rose-100";
  if (value.includes("ship") || value.includes("transit")) return "bg-blue-50 text-blue-700 ring-blue-100";
  return "bg-amber-50 text-amber-700 ring-amber-100";
};

const formatStatus = (status) =>
  String(status || "Processing")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getItems = (order) =>
  (order.vendors || order.vendorOrders || []).flatMap((vendorOrder) => vendorOrder.items || []);

const getPaymentLabel = (order) => {
  const method = normalizeText(order.payment?.method || order.paymentMethod);
  if (method === "cod" || method.includes("cash")) return "Cash on Delivery";
  if (method === "connect_ips") return "ConnectIPS";
  return order.payment?.method ? formatStatus(order.payment.method) : "Online payment";
};

const getItemImage = (item) =>
  item.image || item.product?.thumbnailImage?.url || item.thumbnailImage?.url || null;

export default function OrdersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["my-orders", status, search],
    queryFn: () =>
      orderService.getUserOrders({
        page: 1,
        pageSize: 1000,
        orderStatus: status === "all" ? undefined : status,
        searchTerm: search || undefined,
      }),
    staleTime: 1000 * 30,
  });

  // Order history must include every order owned by the customer, including
  // awaiting/failed ConnectIPS attempts, COD, cancelled and completed orders.
  const orders = useMemo(() => (Array.isArray(data?.data) ? data.data : []), [data?.data]);
  const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
  const pagedOrders = useMemo(
    () => orders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [orders, page],
  );
  const visiblePages = useMemo(() => {
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    return Array.from({ length: Math.min(totalPages, 5) }, (_, index) => start + index);
  }, [page, totalPages]);

  return (
    <>
      <ProductDetailHeader />
      <main className="min-h-[70vh] bg-slate-50 px-4 py-7 text-slate-900 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-[#223d7b]">ACCOUNT</p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight">Your orders</h1>
              <p className="mt-1 text-sm text-slate-600">
                All your orders and payment attempts are shown here.
              </p>
            </div>
            <Link href="/products">
              <Button className="bg-[#223d7b] text-white hover:bg-[#172d5b]">
                <ShoppingBag className="h-4 w-4" />
                Continue shopping
              </Button>
            </Link>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setPage(1);
                setSearch(searchInput.trim());
              }}
              className="mb-5 flex flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by order number"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500"
              >
                <option value="all">All statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <Button type="submit" variant="outline" className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50">
                Search
              </Button>
            </form>

            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="h-32 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : isError ? (
              <div className="py-16 text-center">
                <Package className="mx-auto h-10 w-10 text-rose-400" />
                <h2 className="mt-3 font-semibold">Orders could not be loaded</h2>
                <p className="mt-1 text-sm text-slate-600">Please refresh and try again.</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="py-16 text-center">
                <Package className="mx-auto h-12 w-12 text-slate-300" />
                <h2 className="mt-3 text-lg font-semibold">No orders to show</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Orders you place will appear here, including those awaiting payment.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pagedOrders.map((order) => {
                  const items = getItems(order);
                  const orderId = order.orderId || order.id;
                  const total = order.pricing?.total ?? order.totalAmount ?? order.total ?? 0;
                  const paymentLabel = getPaymentLabel(order);

                  return (
                    <article
                      key={order.id || orderId}
                      className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:shadow-sm sm:p-5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">Order #{orderId}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            Placed{" "}
                            {order.placedAt || order.orderDate
                              ? new Date(order.placedAt || order.orderDate).toLocaleDateString()
                              : "recently"}{" "}
                            - {items.length} item{items.length === 1 ? "" : "s"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 sm:justify-end sm:text-right">
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                            {paymentLabel.includes("Cash") ? <Truck className="h-3 w-3" /> : <CreditCard className="h-3 w-3" />}
                            {paymentLabel}
                          </span>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusStyle(order.status)}`}>
                            {formatStatus(order.status)}
                          </span>
                          <p className="font-bold text-slate-900">Rs. {Number(total).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {items.slice(0, 4).map((item, index) => {
                          const image = getItemImage(item);
                          return (
                            <div
                              key={item.id || index}
                              className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                            >
                              {image ? (
                                <img src={image} alt={item.name || item.product?.name || "Product"} className="h-full w-full object-cover" />
                              ) : (
                                <Package className="h-5 w-5 text-slate-300" />
                              )}
                            </div>
                          );
                        })}
                        {items.length > 4 && (
                          <span className="flex h-12 items-center rounded-lg bg-slate-100 px-3 text-xs font-medium text-slate-600">
                            +{items.length - 4} more
                          </span>
                        )}
                      </div>
                      <div className="mt-4 flex justify-end">
                        <Link href={`/order/${orderId}`}>
                          <Button size="sm" variant="outline" className="border-slate-300 bg-white text-slate-700 hover:bg-slate-50">
                            View details
                          </Button>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                {visiblePages.map((value) => (
                  <Button
                    key={value}
                    size="sm"
                    variant={value === page ? "default" : "outline"}
                    className={value === page ? "bg-[#223d7b] text-white hover:bg-[#172d5b]" : "border-slate-300 bg-white text-slate-700"}
                    onClick={() => setPage(value)}
                  >
                    {value}
                  </Button>
                ))}
                <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
