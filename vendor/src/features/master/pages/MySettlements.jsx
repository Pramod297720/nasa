import React, { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  RotateCcw,
  Download,
  Loader2,
  AlertCircle,
  DollarSign,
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

import vendorSettlementService from "@/services/vendorSettlementService";

const statusConfig = {
  PENDING: {
    label: "Pending",
    color: "bg-yellow-100 text-yellow-700 border-yellow-300",
  },
  PROCESSING: {
    label: "Processing",
    color: "bg-blue-100 text-blue-700 border-blue-300",
  },
  PAID: {
    label: "Paid",
    color: "bg-green-100 text-green-700 border-green-300",
  },
  FAILED: {
    label: "Failed",
    color: "bg-red-100 text-red-700 border-red-300",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "bg-gray-100 text-gray-700 border-gray-300",
  },
};

const MySettlements = () => {
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["vendor-settlements", currentPage, statusFilter],
    queryFn: () =>
      vendorSettlementService.getVendorSettlements({
        page: currentPage,
        limit: pageSize,
        payoutStatus: statusFilter !== "all" ? statusFilter : "",
      }),
    keepPreviousData: true,
  });

  // ✅ FIXED RESPONSE HANDLING (IMPORTANT)
  const settlements = data?.settlements ?? [];
  const totalItems = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatCurrency = (amt) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "NPR",
    }).format(amt || 0);

  const handleReset = () => {
    setStatusFilter("all");
    setCurrentPage(1);
  };

  const handleView = (id) => {
    navigate({ to: `/orders/my-settlements/${id}` });
  };

  return (
    <div className="min-h-screen bg-gray-50/50 p-6 max-w-[1600px] mx-auto">
      {/* HEADER */}
      <div className="flex justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">My Settlements</h1>
          <p className="text-sm text-gray-500">
            Track vendor earnings and payouts
          </p>
        </div>

        <Button>
          <Download className="w-4 h-4 mr-2" />
          Export
        </Button>
      </div>

      {/* FILTER */}
      <Card className="mb-6">
        <CardContent className="p-5 flex justify-between items-center">
          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="PROCESSING">Processing</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="ghost" onClick={handleReset}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
        </CardContent>
      </Card>

      {/* TABLE */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="animate-spin w-6 h-6 mr-2" />
              Loading...
            </div>
          ) : isError ? (
            <div className="flex items-center justify-center py-20 text-red-500">
              <AlertCircle className="mr-2" />
              {error?.message || "Failed to load settlements"}
            </div>
          ) : settlements.length === 0 ? (
            <div className="flex items-center justify-center py-20 text-gray-500">
              <DollarSign className="mr-2" />
              No settlements found
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ORDER</TableHead>
                    <TableHead>DATE</TableHead>
                    <TableHead className="text-right">GROSS</TableHead>
                    <TableHead className="text-right">NET</TableHead>
                    <TableHead className="text-center">STATUS</TableHead>
                    <TableHead className="text-center">ACTION</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {settlements.map((s) => (
                    <TableRow
                      key={s.id}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleView(s.id)}
                    >
                      <TableCell>{s.order?.orderId || "N/A"}</TableCell>

                      <TableCell>{formatDate(s.createdAt)}</TableCell>

                      <TableCell className="text-right">
                        {formatCurrency(s.grossAmount)}
                      </TableCell>

                      <TableCell className="text-right font-semibold text-teal-600">
                        {formatCurrency(s.netPayableAmount)}
                      </TableCell>

                      <TableCell className="text-center">
                        <Badge
                          className={
                            statusConfig[s.payoutStatus]?.color ||
                            "bg-gray-100 text-gray-700"
                          }
                        >
                          {statusConfig[s.payoutStatus]?.label ||
                            s.payoutStatus}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-center">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleView(s.id);
                          }}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* PAGINATION */}
              <div className="flex justify-between p-4 border-t">
                <p className="text-sm text-gray-500">
                  Page {currentPage} of {totalPages}
                </p>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => p - 1)}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MySettlements;
