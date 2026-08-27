import React, { useMemo } from "react";
import { Package } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import PackAllConfirmModal from "./PackAllConfirmModal";
import ItemReturnSection from "./ItemReturnSection";

const OrderDetailTable = ({
  orderId,
  vendorOrderId,
  items,
  formatCurrency,
  orderStatusConfig,
  fulfillmentStatusConfig,
  paymentStatusConfig,
  itemStatusOptions,
  paymentStatusOptions, // Kept if needed for display mapping, though config is usually enough
}) => {
  const hasPackableItems = useMemo(
    () =>
      items.some(
        (item) =>
          item.logisticsStatus === "pending" && item.status === "confirmed",
      ),
    [items],
  );

  if (!items?.length) {
    return (
      <p className="text-gray-500 text-sm text-center py-8">
        No items in this order
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {/* Bulk Update Header */}
      <div className="flex items-center justify-end gap-2">
        {hasPackableItems && (
          <PackAllConfirmModal
            orderId={orderId}
            vendorOrderId={vendorOrderId}
          />
        )}
      </div>

      {/* Items Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[240px]">PRODUCT</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead className="text-center">QTY</TableHead>
              <TableHead className="text-right">PRICE</TableHead>
              <TableHead className="text-right">TOTAL</TableHead>
              <TableHead>ITEM STATUS</TableHead>
              <TableHead>LOGISTICS</TableHead>
              <TableHead>PAYMENT</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              return (
                <React.Fragment key={item.id}>
                  <TableRow>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover bg-gray-100 flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-sm break-words whitespace-normal">
                            {item.name}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500 break-words whitespace-normal">
                      {item.sku}
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-sm font-medium">
                        {item.quantity}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(item.price)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(item.total)}
                    </TableCell>

                    {/* Item Status - Read Only */}
                    <TableCell>
                      <Badge
                        className={`${
                          orderStatusConfig[item.status]?.color ||
                          "bg-gray-100 text-gray-700"
                        } text-xs`}
                      >
                        {itemStatusOptions.find(
                          (opt) => opt.value === item.status,
                        )?.label || item.status}
                      </Badge>
                    </TableCell>

                    {/* Logistics Status */}
                    <TableCell>
                      <span
                        className={`text-xs font-medium flex items-center gap-1 ${
                          fulfillmentStatusConfig[item.logisticsStatus]
                            ?.color || "text-gray-500"
                        }`}
                      >
                        <Package className="w-3 h-3" />
                        {fulfillmentStatusConfig[item.logisticsStatus]?.label ||
                          item.logisticsStatus ||
                          "N/A"}
                      </span>
                    </TableCell>

                    {/* Payment Status */}
                    <TableCell>
                      <Badge
                        className={`${
                          paymentStatusConfig[item.paymentStatus]?.color ||
                          "bg-gray-100 text-gray-700"
                        } text-xs`}
                      >
                        {paymentStatusConfig[item.paymentStatus]?.label ||
                          item.paymentStatus ||
                          "N/A"}
                      </Badge>
                    </TableCell>
                  </TableRow>

                  {/* Return Section */}
                  {item.return?.hasReturn && (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={8} className="p-1 pt-0">
                        <ItemReturnSection
                          item={item}
                          orderId={orderId}
                          vendorOrderId={vendorOrderId}
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default OrderDetailTable;
