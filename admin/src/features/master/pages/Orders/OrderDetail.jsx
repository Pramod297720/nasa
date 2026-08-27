import React, { useState, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Route } from "@/routes/(app)/orders/orders/$orderId";
import {
  ArrowLeft,
  User,
  Phone,
  Package,
  CheckCircle2,
  DollarSign,
  Loader2,
  AlertCircle,
  CreditCard,
  RotateCcw,
  Clock,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import orderService from "@/services/orderService";
import OrderDetailVendorWiseTable from "./OrderDetailVendorWiseTable";
import OrderDetailsRefunds from "./OrderDetailsRefunds";

// Color mappings for different status types
const orderStatusColors = {
  awaiting_payment: "bg-gray-100 text-gray-700 border-gray-300",
  confirmed: "bg-blue-100 text-blue-700 border-blue-300",
  processing: "bg-yellow-100 text-yellow-700 border-yellow-300",
  partially_delivered: "bg-orange-100 text-orange-700 border-orange-300",
  delivered: "bg-green-100 text-green-700 border-green-300",
  completed: "bg-green-100 text-green-700 border-green-300",
  cancelled: "bg-red-100 text-red-700 border-red-300",
  pending: "bg-gray-100 text-gray-700 border-gray-300",
  shipped: "bg-blue-100 text-blue-700 border-blue-300",
  refunded: "bg-purple-100 text-purple-700 border-purple-300",
};

const logisticsStatusColors = {
  pending: "text-gray-500",
  not_started: "text-gray-500",
  preparing: "text-orange-500",
  processing: "text-orange-500",
  in_transit: "text-blue-500",
  shipped: "text-blue-500",
  out_for_delivery: "text-blue-500",
  delivered: "text-green-500",
  cancelled: "text-red-500",
  returned: "text-purple-500",
};

const paymentStatusColors = {
  pending: "bg-yellow-100 text-yellow-700",
  awaiting: "bg-yellow-100 text-yellow-700",
  paid: "bg-green-100 text-green-700",
  completed: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
  refunded: "bg-purple-100 text-purple-700",
  partially_refunded: "bg-purple-100 text-purple-700",
};

// Helper function to transform backend constants to config object
const transformConstantsToConfig = (data, colorMap) => {
  if (!data) return {};
  return Object.values(data).reduce((acc, item) => {
    acc[item.value] = {
      label: item.label,
      description: item.description,
      color: colorMap[item.value] || "bg-gray-100 text-gray-700",
    };
    return acc;
  }, {});
};

// Helper function to transform backend constants to options array
const transformConstantsToOptions = (data) => {
  if (!data) return [];
  return Object.values(data).map((item) => ({
    value: item.value,
    label: item.label,
  }));
};

const OrderDetail = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { orderId } = Route.useLoaderData();
  const [isCustomerDialogOpen, setIsCustomerDialogOpen] = useState(false);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isStatsDialogOpen, setIsStatsDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("details");

  // Fetch order status constants
  const { data: orderStatusData } = useQuery({
    queryKey: ["orderConstants", "order_status"],
    queryFn: () => orderService.getOrderConstants("order_status"),
    select: (res) => res?.data ?? null,
    staleTime: 1000 * 60 * 30, // Cache for 30 minutes
  });

  // Fetch order item status constants
  const { data: orderItemStatusData } = useQuery({
    queryKey: ["orderConstants", "order_item_status"],
    queryFn: () => orderService.getOrderConstants("order_item_status"),
    select: (res) => res?.data ?? null,
    staleTime: 1000 * 60 * 30,
  });

  // Fetch payment status constants
  const { data: paymentStatusData } = useQuery({
    queryKey: ["orderConstants", "payment_status"],
    queryFn: () => orderService.getOrderConstants("payment_status"),
    select: (res) => res?.data ?? null,
    staleTime: 1000 * 60 * 30,
  });

  // Fetch logistics status constants
  const { data: logisticsStatusData } = useQuery({
    queryKey: ["orderConstants", "logistics_status"],
    queryFn: () => orderService.getOrderConstants("logistics_status"),
    select: (res) => res?.data ?? null,
    staleTime: 1000 * 60 * 30,
  });

  // Transform constants to config objects
  const orderStatusConfig = useMemo(
    () => transformConstantsToConfig(orderStatusData, orderStatusColors),
    [orderStatusData],
  );

  const fulfillmentStatusConfig = useMemo(
    () =>
      transformConstantsToConfig(logisticsStatusData, logisticsStatusColors),
    [logisticsStatusData],
  );

  const paymentStatusConfig = useMemo(
    () => transformConstantsToConfig(paymentStatusData, paymentStatusColors),
    [paymentStatusData],
  );

  // Transform constants to options arrays for Select components
  const itemStatusOptions = useMemo(
    () => transformConstantsToOptions(orderItemStatusData),
    [orderItemStatusData],
  );

  const logisticsStatusOptions = useMemo(
    () => transformConstantsToOptions(logisticsStatusData),
    [logisticsStatusData],
  );

  const paymentStatusOptions = useMemo(
    () => transformConstantsToOptions(paymentStatusData),
    [paymentStatusData],
  );

  const orderStatusOptions = useMemo(
    () => transformConstantsToOptions(orderStatusData),
    [orderStatusData],
  );

  // Fetch order data using TanStack Query
  const {
    data: order,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["order", orderId],
    queryFn: () => orderService.getOrderById(orderId),
    select: (res) => res?.data ?? null,
    enabled: !!orderId,
  });

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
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
    }).format(amount || 0);
  };

  const handleBack = () => {
    navigate({ to: "/orders/orders" });
  };

  const handleStatusChange = (vendorId, itemId, newStatus) => {
    // TODO: Implement API call to update item status
    console.log("Update item status:", { vendorId, itemId, newStatus });
  };

  // Mutation for updating main order status
  const updateMainOrderStatusMutation = useMutation({
    mutationFn: ({ status }) =>
      orderService.updateMainOrderStatus(orderId, status),
    onSuccess: () => {
      toast.success("Main order status updated successfully");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update main order status";
      toast.error(errorMessage);
    },
  });

  // Mutation for updating vendor order status
  const updateVendorOrderStatusMutation = useMutation({
    mutationFn: ({ vendorOrderId, status }) =>
      orderService.updateVendorOrderStatus(orderId, vendorOrderId, status),
    onSuccess: () => {
      toast.success("Vendor order status updated successfully");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update vendor order status";
      toast.error(errorMessage);
    },
  });

  // Mutation for updating order item logistics status
  const updateItemLogisticsStatusMutation = useMutation({
    mutationFn: ({ vendorOrderId, orderItemId, logisticsStatus }) =>
      orderService.updateOrderItemLogisticsStatus(
        orderId,
        vendorOrderId,
        orderItemId,
        logisticsStatus,
      ),
    onSuccess: () => {
      toast.success("Logistics status updated successfully");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update logistics status";
      toast.error(errorMessage);
    },
  });

  // Mutation for updating order item payment status
  const updateItemPaymentStatusMutation = useMutation({
    mutationFn: ({ vendorOrderId, orderItemId, paymentStatus }) =>
      orderService.updateOrderItemPaymentStatus(
        orderId,
        vendorOrderId,
        orderItemId,
        paymentStatus,
      ),
    onSuccess: () => {
      toast.success("Payment status updated successfully");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update payment status";
      toast.error(errorMessage);
    },
  });

  const handleItemStatusUpdate = async (vendorId, itemId, editedValues) => {
    const vendor = order?.vendors?.find((v) => v.id === vendorId);
    const item = vendor?.items?.find((i) => i.id === itemId);

    if (!vendor || !item) return;

    const promises = [];

    if (
      editedValues.logisticsStatus &&
      editedValues.logisticsStatus !== item.logisticsStatus
    ) {
      promises.push(
        updateItemLogisticsStatusMutation.mutateAsync({
          vendorOrderId: vendor.vendorOrderId,
          orderItemId: itemId,
          logisticsStatus: editedValues.logisticsStatus,
        }),
      );
    }

    if (
      editedValues.paymentStatus &&
      editedValues.paymentStatus !== item.paymentStatus
    ) {
      promises.push(
        updateItemPaymentStatusMutation.mutateAsync({
          vendorOrderId: vendor.vendorOrderId,
          orderItemId: itemId,
          paymentStatus: editedValues.paymentStatus,
        }),
      );
    }

    if (promises.length === 0) {
      toast.info("No changes to update");
      return;
    }

    try {
      await Promise.all(promises);
    } catch (error) {
      // Errors are handled by mutations
    }
  };

  const handleBulkStatusChange = (vendorId, newStatus) => {
    const vendor = order?.vendors?.find((v) => v.id === vendorId);
    if (!vendor) return;

    updateVendorOrderStatusMutation.mutate({
      vendorOrderId: vendor.vendorOrderId,
      status: newStatus,
    });
  };

  const handleMainStatusChange = (newStatus) => {
    updateMainOrderStatusMutation.mutate({ status: newStatus });
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-gray-500">Loading order details...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4 text-center">
              <AlertCircle className="w-12 h-12 text-red-500" />
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Error Loading Order
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {error?.message || "Failed to load order details"}
                </p>
              </div>
              <Button variant="outline" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Orders
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // No data state
  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4 text-center">
              <AlertCircle className="w-12 h-12 text-yellow-500" />
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Order Not Found
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  The order you&apos;re looking for doesn&apos;t exist or has
                  been removed.
                </p>
              </div>
              <Button variant="outline" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Orders
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalVendors = order.vendors?.length || 0;
  const totalItems =
    order.vendors?.reduce(
      (sum, vendor) => sum + (vendor.items?.length || 0),
      0,
    ) || 0;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gray-50/50">
        <div className="p-6 max-w-[1600px] mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-2xl font-bold text-gray-900">
                    Order #{order.orderId}
                  </h1>
                  <div className="flex items-center gap-2">
                    <Badge
                      className={`${orderStatusConfig[order.status]?.color || "bg-gray-100 text-gray-700"} border h-fit`}
                    >
                      {orderStatusConfig[order.status]?.label || order.status}
                    </Badge>
                    <Select
                      value={order.status}
                      onValueChange={handleMainStatusChange}
                      disabled={updateMainOrderStatusMutation.isPending}
                    >
                      <SelectTrigger className="w-[180px] h-8 text-sm">
                        {updateMainOrderStatusMutation.isPending ? (
                          <span className="flex items-center gap-2">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Updating...
                          </span>
                        ) : (
                          <SelectValue placeholder="Update Status" />
                        )}
                      </SelectTrigger>
                      <SelectContent>
                        {orderStatusOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="text-sm text-gray-500">
                  Placed on {formatDate(order.placedAt)}
                </p>
              </div>
            </div>
            <Button variant="outline" onClick={handleBack}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Orders
            </Button>
          </div>

          {/* Tabs Navigation */}
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid w-full max-w-md grid-cols-3 mb-6">
              <TabsTrigger value="details" className="flex items-center gap-2">
                <Package className="w-4 h-4" />
                Order Details
              </TabsTrigger>
              <TabsTrigger value="payments" className="flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                Payments
                {order.customerPayments?.length > 0 && (
                  <Badge
                    variant="secondary"
                    className="ml-1 h-5 px-1.5 text-xs"
                  >
                    {order.customerPayments.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="refunds" className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4" />
                Refunds
                {order.refunds?.summary?.total > 0 && (
                  <Badge
                    variant="secondary"
                    className={`ml-1 h-5 px-1.5 text-xs ${
                      order.refunds?.summary?.pending > 0
                        ? "bg-orange-100 text-orange-700"
                        : ""
                    }`}
                  >
                    {order.refunds.summary.total}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            {/* Order Details Tab */}
            <TabsContent value="details" className="space-y-6">
              {/* Order Overview Card */}
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">
                    Order Overview
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Pricing Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Subtotal</p>
                      <p className="text-lg font-semibold">
                        {formatCurrency(order.pricing?.subtotal)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Tax</p>
                      <p className="text-lg font-semibold">
                        {formatCurrency(order.pricing?.tax)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Shipping</p>
                      <p className="text-lg font-semibold">
                        {formatCurrency(order.pricing?.shipping)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Discount</p>
                      <p className="text-lg font-semibold text-red-500">
                        -{formatCurrency(order.pricing?.discount)}
                      </p>
                    </div>
                  </div>

                  {/* Payment Summary Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-6">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Total Amount</p>
                      <p className="text-2xl font-bold">
                        {formatCurrency(order.pricing?.total)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Total Paid</p>
                      <p className="text-lg font-semibold text-green-600">
                        {formatCurrency(order.pricing?.totalPaid)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Total Refunded
                      </p>
                      <p className="text-lg font-semibold text-purple-600">
                        {formatCurrency(order.pricing?.totalRefunded)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Remaining Amount
                      </p>
                      <p
                        className={`text-lg font-semibold ${(order.pricing?.remainingAmount || 0) > 0 ? "text-orange-600" : "text-green-600"}`}
                      >
                        {formatCurrency(order.pricing?.remainingAmount)}
                      </p>
                    </div>
                  </div>

                  <Separator className="my-4" />

                  {/* Customer, Payment, Stats Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Customer Summary */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                          <User className="w-5 h-5 text-teal-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Customer</p>
                          <p className="font-medium">
                            {order.customer?.name || "N/A"}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="link"
                        size="sm"
                        className="text-teal-600"
                        onClick={() => setIsCustomerDialogOpen(true)}
                      >
                        View Full
                      </Button>
                    </div>

                    {/* Payment Summary */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                          <DollarSign className="w-5 h-5 text-teal-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Payment</p>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">
                              {order.payment?.method || "N/A"}
                            </p>
                            <Badge
                              className={`${paymentStatusConfig[order.payment?.status]?.color || "bg-gray-100 text-gray-700"} text-xs`}
                            >
                              {paymentStatusConfig[order.payment?.status]
                                ?.label ||
                                order.payment?.status ||
                                "N/A"}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="link"
                        size="sm"
                        className="text-teal-600"
                        onClick={() => setIsPaymentDialogOpen(true)}
                      >
                        View Full
                      </Button>
                    </div>

                    {/* Stats Summary */}
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                          <Package className="w-5 h-5 text-teal-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Order Stats</p>
                          <p className="font-medium">
                            {order.statistics?.totalItems || 0} items •{" "}
                            {order.statistics?.delivered || 0} delivered
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="link"
                        size="sm"
                        className="text-teal-600"
                        onClick={() => setIsStatsDialogOpen(true)}
                      >
                        View Full
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Order Items Card */}
              <Card>
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold">
                      Order Items
                    </CardTitle>
                    <span className="text-sm text-gray-500">
                      {totalItems} items from {totalVendors} vendors
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <OrderDetailVendorWiseTable
                    vendors={order.vendors}
                    formatCurrency={formatCurrency}
                    orderStatusConfig={orderStatusConfig}
                    fulfillmentStatusConfig={fulfillmentStatusConfig}
                    paymentStatusConfig={paymentStatusConfig}
                    itemStatusOptions={itemStatusOptions}
                    orderStatusOptions={orderStatusOptions}
                    logisticsStatusOptions={logisticsStatusOptions}
                    paymentStatusOptions={paymentStatusOptions}
                    onBulkStatusChange={handleBulkStatusChange}
                    onItemStatusUpdate={handleItemStatusUpdate}
                    isUpdating={
                      updateItemLogisticsStatusMutation.isPending ||
                      updateItemPaymentStatusMutation.isPending
                    }
                    isBulkUpdating={updateVendorOrderStatusMutation.isPending}
                  />
                </CardContent>
              </Card>

              {/* Timeline & History Card */}
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">
                    Timeline & History
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {order.timeline?.length > 0 ? (
                      order.timeline.map((event, index) => (
                        <div key={event.id || index} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center">
                              <CheckCircle2 className="w-4 h-4 text-white" />
                            </div>
                            {index < order.timeline.length - 1 && (
                              <div className="w-0.5 h-full bg-gray-200 mt-2" />
                            )}
                          </div>
                          <div className="flex-1 pb-6">
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="font-semibold text-gray-900">
                                  {event.title}
                                </h4>
                                <p className="text-sm text-gray-500 mt-0.5">
                                  {event.description}
                                </p>
                                <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                  <User className="w-3 h-3" />
                                  {event.actor}
                                </p>
                              </div>
                              <span className="text-sm text-gray-400 whitespace-nowrap">
                                {formatDate(event.timestamp)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-sm text-center py-4">
                        No timeline events yet
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Payments Tab */}
            <TabsContent value="payments" className="space-y-6">
              {/* Payment Summary Card */}
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">
                    Payment Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div className="p-4 bg-gray-50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-gray-900">
                        {formatCurrency(order.pricing?.total)}
                      </p>
                      <p className="text-sm text-gray-500">Total Amount</p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {formatCurrency(order.pricing?.totalPaid)}
                      </p>
                      <p className="text-sm text-gray-500">Total Paid</p>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-purple-600">
                        {formatCurrency(order.pricing?.totalRefunded)}
                      </p>
                      <p className="text-sm text-gray-500">Total Refunded</p>
                    </div>
                    <div
                      className={`p-4 rounded-lg text-center ${(order.pricing?.remainingAmount || 0) > 0 ? "bg-orange-50" : "bg-green-50"}`}
                    >
                      <p
                        className={`text-2xl font-bold ${(order.pricing?.remainingAmount || 0) > 0 ? "text-orange-600" : "text-green-600"}`}
                      >
                        {formatCurrency(order.pricing?.remainingAmount)}
                      </p>
                      <p className="text-sm text-gray-500">Remaining</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Customer Payments List */}
              <Card>
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold">
                      Customer Payments
                    </CardTitle>
                    <span className="text-sm text-gray-500">
                      {order.customerPayments?.length || 0} payment(s)
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  {order.customerPayments?.length > 0 ? (
                    <div className="space-y-3">
                      {order.customerPayments.map((payment, index) => (
                        <div
                          key={payment.id || index}
                          className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center">
                                <CreditCard className="w-6 h-6 text-teal-600" />
                              </div>
                              <div>
                                <p className="font-bold text-xl">
                                  {formatCurrency(payment.amount)}
                                </p>
                                <p className="text-sm text-gray-500 capitalize">
                                  {payment.method?.replace(/_/g, " ") || "N/A"}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <Badge
                                className={`${
                                  paymentStatusConfig[payment.status]?.color ||
                                  "bg-gray-100 text-gray-700"
                                }`}
                              >
                                {paymentStatusConfig[payment.status]?.label ||
                                  payment.status ||
                                  "N/A"}
                              </Badge>
                              {payment.refundStatus && (
                                <Badge
                                  variant="outline"
                                  className={`${
                                    payment.refundStatus === "pending_refund"
                                      ? "border-orange-300 text-orange-700 bg-orange-50"
                                      : payment.refundStatus === "refunded"
                                        ? "border-purple-300 text-purple-700 bg-purple-50"
                                        : ""
                                  }`}
                                >
                                  {payment.refundStatus?.replace(/_/g, " ")}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-gray-500">Transaction ID</p>
                              <p className="font-mono text-xs mt-1">
                                {payment.txnId || "N/A"}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-500">Payment Date</p>
                              <p className="mt-1 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {formatDate(payment.paidDate)}
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-500">Payment ID</p>
                              <p className="font-mono text-xs mt-1">
                                {payment.id?.slice(-12) || "N/A"}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12">
                      <CreditCard className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-gray-500 font-medium">
                        No payments recorded
                      </p>
                      <p className="text-sm text-gray-400 mt-1">
                        Customer payments will appear here
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Refunds Tab */}
            <TabsContent value="refunds" className="space-y-6">
              {order.refunds?.summary?.total > 0 ? (
                <OrderDetailsRefunds
                  refundsData={order.refunds}
                  formatCurrency={formatCurrency}
                  orderId={orderId}
                />
              ) : (
                <Card>
                  <CardContent className="py-12">
                    <div className="flex flex-col items-center justify-center">
                      <RotateCcw className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-gray-500 font-medium">No refunds</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Refund requests will appear here
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Customer Details Dialog */}
        <Dialog
          open={isCustomerDialogOpen}
          onOpenChange={setIsCustomerDialogOpen}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Customer Details</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center">
                  <User className="w-6 h-6 text-teal-600" />
                </div>
                <div>
                  <p className="font-semibold text-lg">
                    {order.customer?.name || "N/A"}
                  </p>
                  <p className="text-sm text-gray-500">
                    {order.customer?.email || "N/A"}
                  </p>
                </div>
              </div>
              <Separator />
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <span className="text-sm">
                    {order.customer?.phone || "N/A"}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">
                    Shipping Address
                  </p>
                  <div className="text-sm text-gray-600 space-y-1 pl-2 border-l-2 border-teal-200">
                    <p className="font-medium">
                      {order.customer?.shippingAddress?.receiverFullName ||
                        order.customer?.shippingAddress?.name ||
                        "N/A"}
                    </p>
                    <p>{order.customer?.shippingAddress?.area || "N/A"}</p>
                    <p>
                      {order.customer?.shippingAddress?.municipality || "N/A"},{" "}
                      {order.customer?.shippingAddress?.district || "N/A"}
                    </p>
                    <p>{order.customer?.shippingAddress?.province || "N/A"}</p>
                    <p className="text-gray-500">
                      Delivery branch: {order.logistics?.destinationBranchName || "Not assigned"}
                    </p>
                    <div className="flex flex-col gap-1 pt-1">
                      <p className="flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {order.shippingAddress?.phone || "N/A"}
                      </p>
                      {order.customer?.shippingAddress?.phone2 && (
                        <p className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {order.customer.shippingAddress.phone2}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsCustomerDialogOpen(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Payment Details Dialog */}
        <Dialog
          open={isPaymentDialogOpen}
          onOpenChange={setIsPaymentDialogOpen}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Payment Details</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-teal-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-lg">
                      {formatCurrency(order.payment?.amount)}
                    </p>
                    <p className="text-sm text-gray-500">
                      {order.payment?.method || "N/A"}
                    </p>
                  </div>
                </div>
                <Badge
                  className={`${
                    paymentStatusConfig[order.payment?.status]?.color ||
                    "bg-gray-100 text-gray-700"
                  }`}
                >
                  {paymentStatusConfig[order.payment?.status]?.label ||
                    order.payment?.status ||
                    "N/A"}
                </Badge>
              </div>
              <Separator />
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Transaction ID</span>
                  <span className="text-sm font-medium">
                    {order.payment?.txnId || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Paid Date</span>
                  <span className="text-sm">
                    {formatDate(order.payment?.paidDate)}
                  </span>
                </div>
                {order.payment?.provider && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Provider</span>
                    <span className="text-sm font-medium">
                      {order.payment.provider}
                    </span>
                  </div>
                )}
                {order.payment?.cardType && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Card Type</span>
                    <span className="text-sm font-medium">
                      {order.payment.cardType}
                    </span>
                  </div>
                )}
                {order.payment?.cardLast4 && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Card Number</span>
                    <span className="text-sm font-medium">
                      **** **** **** {order.payment.cardLast4}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsPaymentDialogOpen(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Order Statistics Dialog */}
        <Dialog open={isStatsDialogOpen} onOpenChange={setIsStatsDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Order Statistics</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg text-center">
                  <p className="text-3xl font-bold text-gray-900">
                    {order.statistics?.totalItems || 0}
                  </p>
                  <p className="text-sm text-gray-500">Total Items</p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg text-center">
                  <p className="text-3xl font-bold text-green-600">
                    {order.statistics?.delivered || 0}
                  </p>
                  <p className="text-sm text-gray-500">Delivered</p>
                </div>
                <div className="p-4 bg-yellow-50 rounded-lg text-center">
                  <p className="text-3xl font-bold text-yellow-600">
                    {order.statistics?.inProgress || 0}
                  </p>
                  <p className="text-sm text-gray-500">In Progress</p>
                </div>
                <div className="p-4 bg-red-50 rounded-lg text-center">
                  <p className="text-3xl font-bold text-red-600">
                    {order.statistics?.cancelled || 0}
                  </p>
                  <p className="text-sm text-gray-500">Cancelled</p>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsStatsDialogOpen(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
};

export default OrderDetail;
