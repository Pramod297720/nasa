import React, { useState, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Route } from "@/routes/(app)/orders/$orderId";
import {
  ArrowLeft,
  User,
  Phone,
  Package,
  CheckCircle2,
  DollarSign,
  Loader2,
  AlertCircle,
  Printer,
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
import orderService from "@/services/orderService";
import OrderDetailTable from "./OrderDetailTable";
import PrintInvoiceModal from "./PrintInvoiceModal";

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
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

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
    navigate({ to: "/orders" });
  };

  // Mutation for updating order item status
  const updateItemStatusMutation = useMutation({
    mutationFn: ({ orderItemId, updateData }) =>
      orderService.updateOrderItemStatus(orderId, orderItemId, updateData),
    onSuccess: () => {
      toast.success("Order item status updated successfully");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        "Failed to update order item status";
      toast.error(errorMessage);
    },
  });

  // Mutation for bulk updating all items
  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ newStatus }) => {
      const items = order?.items || [];
      if (!items.length) {
        throw new Error("No items found in order");
      }

      // Update all items in parallel
      const updatePromises = items.map((item) =>
        orderService.updateOrderItemStatus(orderId, item.id, {
          logisticsStatus: newStatus,
        }),
      );

      return Promise.all(updatePromises);
    },
    onSuccess: () => {
      toast.success("All vendor items updated successfully");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        "Failed to bulk update vendor items";
      toast.error(errorMessage);
    },
  });

  const handleItemStatusUpdate = async (itemId, editedValues) => {
    // Only send the fields that the API accepts: logisticsStatus, paymentStatus, cancellation
    const updateData = {};
    if (editedValues.logisticsStatus) {
      updateData.logisticsStatus = editedValues.logisticsStatus;
    }
    if (editedValues.paymentStatus) {
      updateData.paymentStatus = editedValues.paymentStatus;
    }
    if (editedValues.cancellation !== undefined) {
      updateData.cancellation = editedValues.cancellation;
    }

    // Check if there's at least one field to update
    if (Object.keys(updateData).length === 0) {
      toast.error("No valid status changes to update");
      return;
    }

    updateItemStatusMutation.mutate({
      orderItemId: itemId,
      updateData,
    });
  };

  const handleBulkStatusChange = (newStatus) => {
    bulkUpdateMutation.mutate({ newStatus });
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

  const totalItems = order.items?.length || 0;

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
                  <Badge
                    className={`${orderStatusConfig[order.status]?.color || "bg-gray-100 text-gray-700"} border`}
                  >
                    {orderStatusConfig[order.status]?.label || order.status}
                  </Badge>
                </div>
                <p className="text-sm text-gray-500">
                  Placed on {formatDate(order.placedAt)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                className="text-teal-600 border-teal-200 hover:bg-teal-50"
                onClick={() => setIsInvoiceModalOpen(true)}
              >
                <Printer className="w-4 h-4 mr-2" />
                Print Invoice
              </Button>
              <Button variant="outline" onClick={handleBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Orders
              </Button>
            </div>
          </div>

          <div className="space-y-6">
            {/* Order Overview Card */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-semibold">
                  Order Overview
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Pricing Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-6">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Subtotal</p>
                    <p className="text-lg font-semibold">
                      {formatCurrency(order.pricing?.subtotal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Discount</p>
                    <p className="text-lg font-semibold text-red-500">
                      -{formatCurrency(order.pricing?.discount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Total Amount</p>
                    <p className="text-2xl font-bold">
                      {formatCurrency(order.pricing?.total)}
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
                    {totalItems} items
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <OrderDetailTable
                  orderId={orderId}
                  vendorOrderId={order.vendorOrderId}
                  items={order.items}
                  formatCurrency={formatCurrency}
                  orderStatusConfig={orderStatusConfig}
                  fulfillmentStatusConfig={fulfillmentStatusConfig}
                  paymentStatusConfig={paymentStatusConfig}
                  itemStatusOptions={itemStatusOptions}
                  logisticsStatusOptions={logisticsStatusOptions}
                  paymentStatusOptions={paymentStatusOptions}
                  onBulkStatusChange={handleBulkStatusChange}
                  onItemStatusUpdate={handleItemStatusUpdate}
                  isUpdating={updateItemStatusMutation.isPending}
                  isBulkUpdating={bulkUpdateMutation.isPending}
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
          </div>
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
                      {order.customer?.shippingAddress?.province || "N/A"}
                    </p>
                    <p>{order.customer?.shippingAddress?.district || "N/A"}</p>
                    {order.customer?.shippingAddress?.municipality && (
                      <p>{order.customer.shippingAddress.municipality}</p>
                    )}
                    <p>{order.customer?.shippingAddress?.area || "N/A"}</p>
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
                    {order.payment?.transactionId || "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Paid At</span>
                  <span className="text-sm">
                    {formatDate(order.payment?.paidAt)}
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

        <PrintInvoiceModal
          isOpen={isInvoiceModalOpen}
          onClose={() => setIsInvoiceModalOpen(false)}
          orderId={orderId}
        />
      </div>
    </TooltipProvider>
  );
};

export default OrderDetail;
