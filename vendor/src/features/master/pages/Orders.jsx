import React, { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Download,
  Eye,
  Printer,
  MoreVertical,
  Package,
  CheckCircle2,
  Clock,
  XCircle,
  DollarSign,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import orderService from "@/services/orderService";
import PrintInvoiceModal from "./PrintInvoiceModal";

// Status configurations
const orderStatusConfig = {
  awaiting_payment: {
    label: "Awaiting Payment",
    color: "bg-orange-100 text-orange-700 border-orange-300",
  },
  pending: {
    label: "Pending",
    color: "bg-gray-100 text-gray-700 border-gray-300",
  },
  processing: {
    label: "Processing",
    color: "bg-yellow-100 text-yellow-700 border-yellow-300",
  },
  shipped: {
    label: "Shipped",
    color: "bg-blue-100 text-blue-700 border-blue-300",
  },
  delivered: {
    label: "Delivered",
    color: "bg-green-100 text-green-700 border-green-300",
  },
  cancelled: {
    label: "Cancelled",
    color: "bg-red-100 text-red-700 border-red-300",
  },
  returned: {
    label: "Returned",
    color: "bg-orange-100 text-orange-700 border-orange-300",
  },
};

const paymentStatusConfig = {
  initiated: {
    label: "Initiated",
    color: "bg-blue-100 text-blue-700",
  },
  pending: {
    label: "Pending",
    color: "bg-yellow-100 text-yellow-700",
  },
  paid: {
    label: "Paid",
    color: "bg-green-100 text-green-700",
  },
  failed: {
    label: "Failed",
    color: "bg-red-100 text-red-700",
  },
  refunded: {
    label: "Refunded",
    color: "bg-purple-100 text-purple-700",
  },
};

const Orders = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [dateRangeFilter, setDateRangeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [selectedInvoiceOrderId, setSelectedInvoiceOrderId] = useState(null);
  const pageSize = 10;

  // Debounce search input
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1); // Reset to first page on search
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [orderStatusFilter, paymentStatusFilter, sortBy]);

  // Fetch orders using TanStack Query
  const {
    data: ordersData,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: [
      "orders",
      {
        page: currentPage,
        pageSize,
        sortOrder: sortBy === "newest" || sortBy === "highest" ? "desc" : "asc",
        orderStatus: orderStatusFilter !== "all" ? orderStatusFilter : "",
        paymentStatus: paymentStatusFilter !== "all" ? paymentStatusFilter : "",
        search: debouncedSearch,
      },
    ],
    queryFn: () =>
      orderService.getOrders({
        page: currentPage,
        pageSize,
        sortOrder: sortBy === "newest" || sortBy === "highest" ? "desc" : "asc",
        orderStatus: orderStatusFilter !== "all" ? orderStatusFilter : "",
        paymentStatus: paymentStatusFilter !== "all" ? paymentStatusFilter : "",
        search: debouncedSearch,
      }),
    keepPreviousData: true,
  });

  // Extract data from response - matching backend structure
  const orders = ordersData?.data || [];
  const pagination = ordersData?.pagination || {};
  const totalOrders = pagination.totalOrders || 0;
  const totalPages = pagination.totalPages || 1;

  // Calculate stats from orders (since backend doesn't provide aggregated stats)
  const stats = React.useMemo(() => {
    const delivered = orders.filter((o) => o.status === "delivered").length;
    const processing = orders.filter((o) => o.status === "processing").length;
    const cancelled = orders.filter((o) => o.status === "cancelled").length;
    const totalRevenue = orders.reduce(
      (sum, o) => sum + (o.pricing?.total || 0),
      0,
    );
    return {
      totalOrders: pagination.totalOrders || orders.length,
      delivered,
      processing,
      cancelled,
      totalRevenue,
    };
  }, [orders, pagination.totalOrders]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "NPR",
    }).format(amount);
  };

  const handleViewOrder = (orderId) => {
    navigate({ to: `/orders/${orderId}` });
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setOrderStatusFilter("all");
    setPaymentStatusFilter("all");
    setDateRangeFilter("all");
    setSortBy("newest");
    setCurrentPage(1);
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gray-50/50">
        <div className="p-6 max-w-[1600px] mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Orders Management
              </h1>
              <p className="text-sm text-gray-500">
                Manage and track all customer orders
              </p>
            </div>
            <Button className="bg-teal-500 hover:bg-teal-600">
              <Download className="w-4 h-4 mr-2" />
              Export Orders
            </Button>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            {/* Total Orders */}
            <Card className="border">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Total Orders</p>
                    <p className="text-2xl font-bold">{stats.totalOrders}</p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-teal-100 flex items-center justify-center">
                    <Package className="w-5 h-5 text-teal-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Delivered */}
            <Card className="border">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Delivered</p>
                    <p className="text-2xl font-bold text-green-600">
                      {stats.delivered}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Processing */}
            <Card className="border">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Processing</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {stats.processing}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-yellow-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Cancelled */}
            <Card className="border">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Cancelled</p>
                    <p className="text-2xl font-bold text-red-600">
                      {stats.cancelled}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                    <XCircle className="w-5 h-5 text-red-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Total Revenue */}
            <Card className="border bg-teal-500 text-white">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-teal-100">Total Revenue</p>
                    <p className="text-2xl font-bold">
                      {formatCurrency(stats.totalRevenue)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters & Search Card */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Filters & Search</h3>
                <Button
                  variant="ghost"
                  className="text-teal-600 hover:text-teal-700 hover:bg-teal-50"
                  onClick={handleResetFilters}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset All
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                {/* Search Input */}
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                    Search Orders
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Search by Order ID, Customer Name, Email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>

                {/* Order Status */}
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                    Order Status
                  </label>
                  <Select
                    value={orderStatusFilter}
                    onValueChange={setOrderStatusFilter}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="processing">Processing</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                      <SelectItem value="returned">Returned</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Payment Status */}
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                    Payment Status
                  </label>
                  <Select
                    value={paymentStatusFilter}
                    onValueChange={setPaymentStatusFilter}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="All Payment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Payment</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="paid">Paid</SelectItem>
                      <SelectItem value="failed">Failed</SelectItem>
                      <SelectItem value="refunded">Refunded</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Date Range */}
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                    Date Range
                  </label>
                  <Select
                    value={dateRangeFilter}
                    onValueChange={setDateRangeFilter}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="All Time" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="yesterday">Yesterday</SelectItem>
                      <SelectItem value="last7days">Last 7 Days</SelectItem>
                      <SelectItem value="last30days">Last 30 Days</SelectItem>
                      <SelectItem value="thisMonth">This Month</SelectItem>
                      <SelectItem value="lastMonth">Last Month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Results Count and Sort */}
              <div className="flex items-center justify-between pt-4 border-t">
                <p className="text-sm text-gray-500">
                  Showing{" "}
                  <span className="font-medium text-gray-900">
                    {orders.length}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium text-gray-900">
                    {totalOrders}
                  </span>{" "}
                  orders
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">Sort by:</span>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                      <SelectItem value="highest">Highest Amount</SelectItem>
                      <SelectItem value="lowest">Lowest Amount</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Orders Table */}
          <Card>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="w-8 h-8 animate-spin text-teal-500" />
                  <span className="ml-2 text-gray-500">Loading orders...</span>
                </div>
              ) : isError ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                  <p className="text-red-500 font-medium">
                    Failed to load orders
                  </p>
                  <p className="text-gray-500 text-sm mt-1">
                    {error?.message ||
                      "An error occurred while fetching orders"}
                  </p>
                </div>
              ) : orders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <Package className="w-12 h-12 text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">No orders found</p>
                  <p className="text-gray-400 text-sm mt-1">
                    Try adjusting your filters or search query
                  </p>
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50">
                        <TableHead className="font-semibold">
                          ORDER ID
                        </TableHead>
                        <TableHead className="font-semibold">
                          CUSTOMER
                        </TableHead>
                        <TableHead className="font-semibold">DATE</TableHead>
                        <TableHead className="font-semibold text-center">
                          ITEMS
                        </TableHead>
                        <TableHead className="font-semibold text-right">
                          TOTAL
                        </TableHead>
                        <TableHead className="font-semibold text-center">
                          PAYMENT
                        </TableHead>
                        <TableHead className="font-semibold text-center">
                          STATUS
                        </TableHead>
                        <TableHead className="font-semibold text-center">
                          ACTIONS
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {orders.map((order) => (
                        <TableRow
                          key={order.orderId}
                          className="hover:bg-gray-50 cursor-pointer"
                          onClick={() => handleViewOrder(order.orderId)}
                        >
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-gray-400" />
                              <span className="font-medium font-mono text-xs">
                                {order.orderId}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">
                                {order.customer?.name || "N/A"}
                              </p>
                              <p className="text-sm text-gray-500">
                                {order.customer?.email ||
                                  order.customer?.phone ||
                                  "N/A"}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-600">
                            {formatDate(order.placedAt)}
                          </TableCell>
                          <TableCell className="text-center">
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-teal-100 text-teal-700 text-sm font-medium">
                              {order.statistics?.totalItems || 0}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {formatCurrency(order.pricing?.total || 0)}
                          </TableCell>
                          <TableCell className="text-center">
                            {paymentStatusConfig[order.payment?.status] ? (
                              <Badge
                                className={
                                  paymentStatusConfig[order.payment?.status]
                                    .color
                                }
                              >
                                {
                                  paymentStatusConfig[order.payment?.status]
                                    .label
                                }
                              </Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-700">
                                {order.payment?.status || "Unknown"}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {orderStatusConfig[order.status] ? (
                              <Badge
                                className={`${orderStatusConfig[order.status].color} border`}
                              >
                                {orderStatusConfig[order.status].label}
                              </Badge>
                            ) : (
                              <Badge className="bg-gray-100 text-gray-700 border">
                                {order.status || "Unknown"}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div
                              className="flex items-center justify-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() =>
                                      handleViewOrder(order.orderId)
                                    }
                                  >
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>View Order</p>
                                </TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      setSelectedInvoiceOrderId(order.orderId);
                                      setIsInvoiceModalOpen(true);
                                    }}
                                  >
                                    <Printer className="w-4 h-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Print Invoice</p>
                                </TooltipContent>
                              </Tooltip>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                  >
                                    <MoreVertical className="w-4 h-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() =>
                                      handleViewOrder(order.orderId)
                                    }
                                  >
                                    <Eye className="w-4 h-4 mr-2" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedInvoiceOrderId(order.orderId);
                                      setIsInvoiceModalOpen(true);
                                    }}
                                  >
                                    <Printer className="w-4 h-4 mr-2" />
                                    Print Invoice
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Download className="w-4 h-4 mr-2" />
                                    Download PDF
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {/* Pagination */}
                  <div className="flex items-center justify-between px-6 py-4 border-t">
                    <p className="text-sm text-gray-500">
                      Page {currentPage} of {totalPages}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Previous
                      </Button>
                      {Array.from(
                        { length: Math.min(totalPages, 5) },
                        (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          return (
                            <Button
                              key={pageNum}
                              variant={
                                currentPage === pageNum ? "default" : "outline"
                              }
                              size="sm"
                              className={
                                currentPage === pageNum
                                  ? "bg-teal-500 hover:bg-teal-600"
                                  : ""
                              }
                              onClick={() => setCurrentPage(pageNum)}
                            >
                              {pageNum}
                            </Button>
                          );
                        },
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={currentPage === totalPages}
                      >
                        Next
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <PrintInvoiceModal
          isOpen={isInvoiceModalOpen}
          onClose={() => setIsInvoiceModalOpen(false)}
          orderId={selectedInvoiceOrderId}
        />
      </div>
    </TooltipProvider>
  );
};

export default Orders;
