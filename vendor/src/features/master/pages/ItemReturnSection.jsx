import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Truck,
  Loader2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import orderService from "@/services/orderService";

const returnStatusConfig = {
  requested: {
    label: "Return Requested",
    color: "bg-orange-100 text-orange-700 border-orange-300",
    icon: Clock,
  },
  accepted: {
    label: "Return Accepted",
    color: "bg-green-100 text-green-700 border-green-300",
    icon: CheckCircle2,
  },
  approved: {
    label: "Return Approved",
    color: "bg-green-100 text-green-700 border-green-300",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Return Rejected",
    color: "bg-red-100 text-red-700 border-red-300",
    icon: XCircle,
  },
};

const ItemReturnSection = ({ item, orderId, vendorOrderId }) => {
  const queryClient = useQueryClient();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [approvedReason, setApprovedReason] = useState("");
  const [rejectedReason, setRejectedReason] = useState("");

  const returnData = item.return;

  // Don't render if no return
  if (!returnData?.hasReturn) return null;

  const statusInfo = returnStatusConfig[returnData.status] || {
    label: returnData.status,
    color: "bg-gray-100 text-gray-700 border-gray-300",
    icon: RotateCcw,
  };
  const StatusIcon = statusInfo.icon;
  const isRequested = returnData.status === "requested";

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

  const approveMutation = useMutation({
    mutationFn: (reason) =>
      orderService.approveReturn(orderId, vendorOrderId, item.id, reason),
    onSuccess: () => {
      toast.success("Return request approved successfully");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      setIsApproveDialogOpen(false);
      setApprovedReason("");
    },
    onError: (error) => {
      const msg =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        "Failed to approve return request";
      toast.error(msg);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (reason) =>
      orderService.rejectReturn(orderId, vendorOrderId, item.id, reason),
    onSuccess: () => {
      toast.success("Return request rejected");
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      setIsRejectDialogOpen(false);
      setRejectedReason("");
    },
    onError: (error) => {
      const msg =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        "Failed to reject return request";
      toast.error(msg);
    },
  });

  const handleApprove = () => {
    approveMutation.mutate(approvedReason);
  };

  const handleReject = () => {
    if (!rejectedReason.trim()) {
      toast.error("Please provide a reason for rejection");
      return;
    }
    rejectMutation.mutate(rejectedReason);
  };

  const logistics = returnData.logisticsInfo;
  const hasLogisticsDetails =
    logistics &&
    (logistics.name ||
      logistics.phone ||
      logistics.address ||
      logistics.fromBranch ||
      logistics.toBranch);

  return (
    <>
      {/* Return Banner Row */}
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mt-1 mb-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
              <RotateCcw className="w-4 h-4 text-orange-600" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className={`${statusInfo.color} border text-xs`}>
                <StatusIcon className="w-3 h-3 mr-1" />
                {statusInfo.label}
              </Badge>
              <span className="text-sm text-gray-600">
                Reason:{" "}
                <span className="font-medium text-gray-800">
                  {returnData.reason || "N/A"}
                </span>
              </span>
              <span className="text-xs text-gray-400">
                • {formatDate(returnData.requestedAt)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {isRequested && (
              <>
                <Button
                  size="sm"
                  className="bg-green-600 hover:bg-green-700 text-white h-8 text-xs"
                  onClick={() => setIsApproveDialogOpen(true)}
                  disabled={
                    approveMutation.isPending || rejectMutation.isPending
                  }
                >
                  {approveMutation.isPending ? (
                    <Loader2 className="w-3 h-3 animate-spin mr-1" />
                  ) : (
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                  )}
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-8 text-xs"
                  onClick={() => setIsRejectDialogOpen(true)}
                  disabled={
                    approveMutation.isPending || rejectMutation.isPending
                  }
                >
                  {rejectMutation.isPending ? (
                    <Loader2 className="w-3 h-3 animate-spin mr-1" />
                  ) : (
                    <XCircle className="w-3 h-3 mr-1" />
                  )}
                  Reject
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-orange-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Return Details */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Return Details
                </h4>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Status</span>
                    <Badge className={`${statusInfo.color} border text-xs`}>
                      {statusInfo.label}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Reason</span>
                    <span className="font-medium text-gray-800 text-right max-w-[60%]">
                      {returnData.reason || "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Requested At</span>
                    <span className="text-gray-700">
                      {formatDate(returnData.requestedAt)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Logistics Info */}
              {hasLogisticsDetails && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                    <Truck className="w-3 h-3" />
                    Return Logistics
                  </h4>
                  <div className="space-y-1.5 text-sm">
                    {logistics.deliveryType && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Delivery Type</span>
                        <span className="text-gray-700">
                          {logistics.deliveryType}
                        </span>
                      </div>
                    )}
                    {logistics.weightKg > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Weight</span>
                        <span className="text-gray-700">
                          {logistics.weightKg} kg
                        </span>
                      </div>
                    )}
                    {logistics.fromBranch && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">From Branch</span>
                        <span className="text-gray-700">
                          {logistics.fromBranch}
                        </span>
                      </div>
                    )}
                    {logistics.toBranch && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">To Branch</span>
                        <span className="text-gray-700">
                          {logistics.toBranch}
                        </span>
                      </div>
                    )}
                    {logistics.name && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Contact</span>
                        <span className="text-gray-700">{logistics.name}</span>
                      </div>
                    )}
                    {logistics.phone && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Phone</span>
                        <span className="text-gray-700">{logistics.phone}</span>
                      </div>
                    )}
                    {logistics.instruction && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Instructions</span>
                        <span className="text-gray-700 text-right max-w-[60%]">
                          {logistics.instruction}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Approve Dialog */}
      <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Return Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve the return for{" "}
              <span className="font-semibold">{item.name}</span>?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="p-3 bg-orange-50 rounded-lg text-sm">
              <p className="text-gray-600">
                <span className="font-medium">Customer's reason:</span>{" "}
                {returnData.reason || "N/A"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Approval Reason (optional)
              </label>
              <Textarea
                placeholder="Add a note about why you're approving this return..."
                value={approvedReason}
                onChange={(e) => setApprovedReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsApproveDialogOpen(false);
                setApprovedReason("");
              }}
              disabled={approveMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              className="bg-green-600 hover:bg-green-700"
              onClick={handleApprove}
              disabled={approveMutation.isPending}
            >
              {approveMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mr-2" />
              )}
              Approve Return
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Return Request</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting the return of{" "}
              <span className="font-semibold">{item.name}</span>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="p-3 bg-orange-50 rounded-lg text-sm">
              <p className="text-gray-600">
                <span className="font-medium">Customer's reason:</span>{" "}
                {returnData.reason || "N/A"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Rejection Reason <span className="text-red-500">*</span>
              </label>
              <Textarea
                placeholder="Explain why this return is being rejected..."
                value={rejectedReason}
                onChange={(e) => setRejectedReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsRejectDialogOpen(false);
                setRejectedReason("");
              }}
              disabled={rejectMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={rejectMutation.isPending || !rejectedReason.trim()}
            >
              {rejectMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <XCircle className="w-4 h-4 mr-2" />
              )}
              Reject Return
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ItemReturnSection;
