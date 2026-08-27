import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Package,
  CreditCard,
  Clock,
  CheckCircle,
  Loader2,
  X,
  FileText,
  ExternalLink,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import DocumentUploader from "@/features/master/components/DocumentUploader";
import orderService from "@/services/orderService";

// Refund status color mapping
const refundStatusColors = {
  pending: "bg-yellow-100 text-yellow-700 border-yellow-300",
  approved: "bg-blue-100 text-blue-700 border-blue-300",
  processing: "bg-orange-100 text-orange-700 border-orange-300",
  completed: "bg-green-100 text-green-700 border-green-300",
  rejected: "bg-red-100 text-red-700 border-red-300",
  cancelled: "bg-gray-100 text-gray-700 border-gray-300",
};

// Refund attachment types
const REFUND_ATTACHMENT_TYPES = [
  "Refund Proof",
  "Receipt",
  "Screenshot",
  "Other",
];

// Zod schema for refund form
const doRefundSchema = z.object({
  refundId: z.string().min(1, "Refund ID is required"),
  refundTxnId: z.string().min(1, "Transaction ID is required"),
  attachments: z
    .array(
      z.object({
        url: z
          .string()
          .url("Invalid document URL")
          .min(1, "Document URL is required"),
        publicId: z.string().min(1, "Document publicId is required"),
        resourceType: z.string().default("raw"),
        type: z.enum(REFUND_ATTACHMENT_TYPES, {
          errorMap: () => ({ message: "Invalid attachment type" }),
        }),
        createdAt: z.coerce.date().default(() => new Date()),
        altText: z.string().optional(),
      }),
    )
    .optional(),
});

// Refund Form Component
const RefundForm = ({ refund, formatCurrency, onClose, orderId }) => {
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(doRefundSchema),
    defaultValues: {
      refundId: refund.refundId,
      refundTxnId: "",
      attachments: [],
    },
  });

  const processRefundMutation = useMutation({
    mutationFn: (data) => orderService.processRefund(orderId, data),
    onSuccess: () => {
      toast.success("Refund processed successfully");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      onClose();
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        "Failed to process refund";
      toast.error(errorMessage);
    },
  });

  const onSubmit = (data) => {
    processRefundMutation.mutate(data);
  };

  const handleAttachmentsChange = (files) => {
    // Transform the files to match the schema format (includes 'type' from DocumentUploader)
    const attachments = files.map((file) => ({
      url: file.url,
      publicId: file.publicId,
      resourceType: file.resourceType || "raw",
      type: file.type || "Other",
      createdAt: file.createdAt || new Date(),
      altText: file.altText || "",
    }));
    form.setValue("attachments", attachments, { shouldValidate: true });
  };

  return (
    <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-gray-900">Process Refund</h4>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onClose}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="mb-4 p-3 bg-white rounded-lg border border-orange-100">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Refund Amount</p>
            <p className="text-xl font-bold text-gray-900">
              {formatCurrency(refund.amount)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Original Payment</p>
            <p className="text-sm font-medium capitalize">
              {refund.originalPaymentMethod?.replace(/_/g, " ") || "N/A"}
            </p>
          </div>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="refundTxnId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Refund Transaction ID *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Enter the refund transaction ID"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="attachments"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Proof of Refund (Optional)</FormLabel>
                <FormControl>
                  <DocumentUploader
                    value={field.value}
                    onChange={handleAttachmentsChange}
                    uploadButtonText="Upload Proof Document"
                    fileCount={5}
                    documentTypes={REFUND_ATTACHMENT_TYPES}
                    fileTitle="Refund Proof"
                    maxFileSizeMB={2}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex items-center gap-3 pt-2">
            <Button
              type="submit"
              className="bg-green-600 hover:bg-green-700"
              disabled={processRefundMutation.isPending}
            >
              {processRefundMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm Refund
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={processRefundMutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
};

const OrderDetailsRefunds = ({ refundsData, formatCurrency, orderId }) => {
  const [isOpen, setIsOpen] = useState(true);
  const [activeRefundForm, setActiveRefundForm] = useState(null);

  const summary = refundsData?.summary || {};
  const refunds = refundsData?.records || [];
  const hasPendingRefunds = summary.pending > 0 || summary.pendingAmount > 0;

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

  // Card styling based on refund status
  const cardStyles = hasPendingRefunds
    ? "border-orange-200 bg-orange-50/50"
    : "border-green-200 bg-green-50/50";

  return (
    <Card className={cardStyles}>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <CardHeader
            className={`pb-4 cursor-pointer transition-colors rounded-t-lg ${hasPendingRefunds ? "hover:bg-orange-100/50" : "hover:bg-green-100/50"}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${hasPendingRefunds ? "bg-orange-100" : "bg-green-100"}`}
                >
                  {hasPendingRefunds ? (
                    <AlertTriangle className="w-5 h-5 text-orange-600" />
                  ) : (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  )}
                </div>
                <div>
                  <CardTitle
                    className={`text-lg font-semibold ${hasPendingRefunds ? "text-orange-800" : "text-green-800"}`}
                  >
                    Refunds {summary.total > 0 && `(${summary.total})`}
                  </CardTitle>
                  <p
                    className={`text-sm mt-0.5 ${hasPendingRefunds ? "text-orange-600" : "text-green-600"}`}
                  >
                    {hasPendingRefunds
                      ? `${summary.pending} pending refund${summary.pending > 1 ? "s" : ""} - ${formatCurrency(summary.pendingAmount)}`
                      : `${summary.completed} refund${summary.completed > 1 ? "s" : ""} completed - ${formatCurrency(summary.refundedAmount)}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {hasPendingRefunds && (
                  <Badge className="bg-orange-200 text-orange-800 border-orange-300">
                    Action Required
                  </Badge>
                )}
                {summary.completed > 0 && (
                  <Badge className="bg-green-100 text-green-700 border-green-300">
                    {summary.completed} Completed
                  </Badge>
                )}
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  {isOpen ? (
                    <ChevronUp
                      className={`w-4 h-4 ${hasPendingRefunds ? "text-orange-600" : "text-green-600"}`}
                    />
                  ) : (
                    <ChevronDown
                      className={`w-4 h-4 ${hasPendingRefunds ? "text-orange-600" : "text-green-600"}`}
                    />
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <CardContent className="pt-0">
            {/* Summary Stats */}
            {summary.total > 0 && (
              <div
                className={`grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 p-3 bg-white rounded-lg border ${hasPendingRefunds ? "border-orange-100" : "border-green-100"}`}
              >
                <div className="text-center">
                  <p className="text-2xl font-bold text-gray-900">
                    {summary.total}
                  </p>
                  <p className="text-xs text-gray-500">Total Refunds</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-yellow-600">
                    {summary.pending}
                  </p>
                  <p className="text-xs text-gray-500">Pending</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {summary.completed}
                  </p>
                  <p className="text-xs text-gray-500">Completed</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-orange-600">
                    {formatCurrency(summary.pendingAmount)}
                  </p>
                  <p className="text-xs text-gray-500">Pending Amount</p>
                </div>
              </div>
            )}

            {refunds.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <RotateCcw className="w-10 h-10 text-gray-300 mb-2" />
                <p className="text-gray-500">No refund details available</p>
              </div>
            ) : (
              <div className="space-y-4">
                {refunds.map((refund, index) => (
                  <div
                    key={refund.refundId || index}
                    className={`border rounded-lg p-4 bg-white ${
                      refund.status === "completed"
                        ? "border-green-200"
                        : refund.status === "pending"
                          ? "border-orange-200"
                          : "border-gray-200"
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">
                            Refund #{refund.refundId?.slice(-8) || index + 1}
                          </span>
                          <Badge
                            className={`${
                              refundStatusColors[refund.status] ||
                              "bg-gray-100 text-gray-700"
                            } text-xs border`}
                          >
                            {refund.status?.charAt(0).toUpperCase() +
                              refund.status?.slice(1) || "Unknown"}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          Requested on {formatDate(refund.requestedAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg text-gray-900">
                          {formatCurrency(refund.amount)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {refund.currency || "NPR"}
                        </p>
                      </div>
                    </div>

                    {/* Product Info */}
                    {refund.product && (
                      <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Package className="w-4 h-4 text-gray-500" />
                          <p className="text-xs font-medium text-gray-500">
                            Product
                          </p>
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {refund.product.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              SKU: {refund.product.sku} • Qty:{" "}
                              {refund.product.quantity}
                            </p>
                          </div>
                          <p className="text-sm font-medium text-gray-700">
                            {formatCurrency(refund.product.pricePerUnit)} / unit
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Refund Reason */}
                    {refund.reason && (
                      <div className="mb-3">
                        <p className="text-xs font-medium text-gray-500 mb-1">
                          Reason
                        </p>
                        <Badge variant="outline" className="capitalize">
                          {refund.reason.replace(/_/g, " ")}
                        </Badge>
                      </div>
                    )}

                    {/* Payment Method Info */}
                    <div className="mb-3 grid grid-cols-2 gap-3">
                      <div className="p-2 bg-gray-50 rounded">
                        <div className="flex items-center gap-1 mb-1">
                          <CreditCard className="w-3 h-3 text-gray-500" />
                          <p className="text-xs text-gray-500">
                            Original Payment
                          </p>
                        </div>
                        <p className="text-sm font-medium text-gray-900 capitalize">
                          {refund.originalPaymentMethod?.replace(/_/g, " ") ||
                            "N/A"}
                        </p>
                      </div>
                      <div className="p-2 bg-gray-50 rounded">
                        <div className="flex items-center gap-1 mb-1">
                          <RotateCcw className="w-3 h-3 text-gray-500" />
                          <p className="text-xs text-gray-500">Refund Method</p>
                        </div>
                        <p className="text-sm font-medium text-gray-900 capitalize">
                          {refund.refundMethod?.replace(/_/g, " ") || "Not set"}
                        </p>
                      </div>
                    </div>

                    {/* Remarks */}
                    {refund.remarks && (
                      <div className="mb-3">
                        <p className="text-xs font-medium text-gray-500 mb-1">
                          Remarks
                        </p>
                        <p className="text-sm text-gray-700 bg-gray-50 rounded p-2">
                          {refund.remarks}
                        </p>
                      </div>
                    )}

                    {/* Attachments - Show for completed refunds */}
                    {refund.attachments?.length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs font-medium text-gray-500 mb-2">
                          Proof Documents ({refund.attachments.length})
                        </p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {refund.attachments.map((attachment, attachIndex) => (
                            <a
                              key={attachment.publicId || attachIndex}
                              href={attachment.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group relative border rounded-lg overflow-hidden hover:border-green-400 transition-colors"
                            >
                              {attachment.url?.match(
                                /\.(jpg|jpeg|png|gif|webp)$/i,
                              ) ? (
                                <img
                                  src={attachment.url}
                                  alt={
                                    attachment.altText ||
                                    `Proof ${attachIndex + 1}`
                                  }
                                  className="w-full h-20 object-cover"
                                />
                              ) : (
                                <div className="w-full h-20 bg-gray-100 flex items-center justify-center">
                                  <div className="text-center">
                                    <FileText className="w-6 h-6 text-gray-400 mx-auto" />
                                    <p className="text-xs text-gray-500 mt-1">
                                      Document
                                    </p>
                                  </div>
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                <ExternalLink className="w-4 h-4 text-white opacity-0 group-hover:opacity-100" />
                              </div>
                              {attachment.type && (
                                <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-1 py-0.5">
                                  <p className="text-[10px] text-white truncate">
                                    {attachment.type}
                                  </p>
                                </div>
                              )}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Timeline Info */}
                    <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
                      <div className="flex items-center gap-4">
                        {refund.refundTxnId && (
                          <span>
                            TXN:{" "}
                            <span className="font-mono">
                              {refund.refundTxnId}
                            </span>
                          </span>
                        )}
                        {refund.processedAt && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Processed: {formatDate(refund.processedAt)}
                          </span>
                        )}
                        {refund.completedAt && (
                          <span className="flex items-center gap-1 text-green-600">
                            <CheckCircle className="w-3 h-3" />
                            Completed: {formatDate(refund.completedAt)}
                          </span>
                        )}
                      </div>
                      {/* Make Refund Button - Only show for pending refunds */}
                      {refund.status === "pending" && (
                        <Button
                          size="sm"
                          className="bg-orange-600 hover:bg-orange-700 text-white"
                          onClick={() =>
                            setActiveRefundForm(
                              activeRefundForm === refund.refundId
                                ? null
                                : refund.refundId,
                            )
                          }
                        >
                          <RotateCcw className="w-4 h-4 mr-2" />
                          {activeRefundForm === refund.refundId
                            ? "Cancel"
                            : "Make Refund"}
                        </Button>
                      )}
                    </div>

                    {/* Refund Form */}
                    {activeRefundForm === refund.refundId && (
                      <RefundForm
                        refund={refund}
                        formatCurrency={formatCurrency}
                        orderId={orderId}
                        onClose={() => setActiveRefundForm(null)}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};

export default OrderDetailsRefunds;
