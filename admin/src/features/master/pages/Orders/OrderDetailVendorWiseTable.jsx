import React, { useState } from "react";
import {
  Store,
  Package,
  MoreHorizontal,
  Pencil,
  Save,
  X,
  Loader2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const OrderDetailVendorWiseTable = ({
  vendors,
  formatCurrency,
  orderStatusConfig,
  fulfillmentStatusConfig,
  paymentStatusConfig,
  itemStatusOptions,
  orderStatusOptions,
  logisticsStatusOptions,
  paymentStatusOptions,
  onBulkStatusChange,
  onItemStatusUpdate,
  isUpdating = false,
  isBulkUpdating = false,
}) => {
  const [editingItemId, setEditingItemId] = useState(null);
  const [editedValues, setEditedValues] = useState({});
  const [bulkStatusSelection, setBulkStatusSelection] = useState({});

  const handleBulkStatusSelect = (vendorId, value) => {
    setBulkStatusSelection((prev) => ({
      ...prev,
      [vendorId]: value,
    }));
  };

  const handleBulkStatusConfirm = (vendorId) => {
    const selectedStatus = bulkStatusSelection[vendorId];
    if (selectedStatus) {
      onBulkStatusChange?.(vendorId, selectedStatus);
      setBulkStatusSelection((prev) => {
        const newState = { ...prev };
        delete newState[vendorId];
        return newState;
      });
    }
  };

  const handleBulkStatusCancel = (vendorId) => {
    setBulkStatusSelection((prev) => {
      const newState = { ...prev };
      delete newState[vendorId];
      return newState;
    });
  };

  const handleEditClick = (item) => {
    setEditingItemId(item.id);
    setEditedValues({
      logisticsStatus: item.logisticsStatus,
      paymentStatus: item.paymentStatus,
    });
  };

  const handleCancelEdit = () => {
    setEditingItemId(null);
    setEditedValues({});
  };

  const handleSaveEdit = (vendorId, itemId) => {
    // Call the parent handler to update the item
    onItemStatusUpdate?.(vendorId, itemId, editedValues);
    setEditingItemId(null);
    setEditedValues({});
  };

  const handleValueChange = (field, value) => {
    setEditedValues((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  if (!vendors?.length) {
    return (
      <p className="text-gray-500 text-sm text-center py-8">
        No items in this order
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {vendors.map((vendor) => (
        <div key={vendor.id} className="border rounded-lg overflow-hidden">
          {/* Vendor Header */}
          <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-b">
            <div className="flex items-center gap-3">
              <Store className="w-5 h-5 text-gray-500" />
              <div>
                <span className="font-medium">{vendor.vendorName}</span>
                {vendor.vendorOrderId && (
                  <span className="ml-2 text-xs text-gray-400 font-mono">
                    #{vendor.vendorOrderId}
                  </span>
                )}
              </div>
              <span className="text-sm text-gray-500">
                ({vendor.items?.length || 0} items)
              </span>
              {vendor.orderOpen !== undefined && (
                <Badge
                  className={`text-xs ${
                    vendor.orderOpen
                      ? "bg-blue-100 text-blue-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {vendor.orderOpen ? "Open" : "Closed"}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium">
                Subtotal: {formatCurrency(vendor.subtotal)}
              </span>
              <div className="flex items-center gap-2">
                <Select
                  value={bulkStatusSelection[vendor.id] || ""}
                  onValueChange={(value) =>
                    handleBulkStatusSelect(vendor.id, value)
                  }
                  disabled={isBulkUpdating}
                >
                  <SelectTrigger className="w-[160px] h-8 text-sm">
                    {isBulkUpdating ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Updating...
                      </span>
                    ) : (
                      <SelectValue placeholder="Bulk Update Status" />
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
                {bulkStatusSelection[vendor.id] && !isBulkUpdating && (
                  <>
                    <Button
                      size="sm"
                      className="h-8 bg-green-600 hover:bg-green-700"
                      onClick={() => handleBulkStatusConfirm(vendor.id)}
                    >
                      <Save className="w-3 h-3 mr-1" />
                      Apply
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8"
                      onClick={() => handleBulkStatusCancel(vendor.id)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Items Table */}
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
                <TableHead className="text-center">ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendor.items.map((item) => {
                const isEditing = editingItemId === item.id;

                return (
                  <TableRow key={item.id}>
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
                      {formatCurrency(item.priceAtPurchase || item.price)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(
                        (item.priceAtPurchase || item.price) * item.quantity,
                      )}
                    </TableCell>

                    {/* Item Status - Read Only (cannot be updated via API) */}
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
                      {isEditing ? (
                        <Select
                          value={editedValues.logisticsStatus}
                          onValueChange={(value) =>
                            handleValueChange("logisticsStatus", value)
                          }
                        >
                          <SelectTrigger className="w-[130px] h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {logisticsStatusOptions.map((option) => (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span
                          className={`text-xs font-medium flex items-center gap-1 ${
                            fulfillmentStatusConfig[item.logisticsStatus]
                              ?.color || "text-gray-500"
                          }`}
                        >
                          <Package className="w-3 h-3" />
                          {fulfillmentStatusConfig[item.logisticsStatus]
                            ?.label ||
                            item.logisticsStatus ||
                            "N/A"}
                        </span>
                      )}
                    </TableCell>

                    {/* Payment Status */}
                    <TableCell>
                      {isEditing ? (
                        <Select
                          value={editedValues.paymentStatus}
                          onValueChange={(value) =>
                            handleValueChange("paymentStatus", value)
                          }
                        >
                          <SelectTrigger className="w-[130px] h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {paymentStatusOptions.map((option) => (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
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
                      )}
                    </TableCell>

                    {/* Actions */}
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        {isEditing ? (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                              onClick={() => handleSaveEdit(vendor.id, item.id)}
                              disabled={isUpdating}
                            >
                              {isUpdating ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Save className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={handleCancelEdit}
                              disabled={isUpdating}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </>
                        ) : (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleEditClick(item)}
                              >
                                <Pencil className="w-4 h-4 mr-2" />
                                Edit Status
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ))}
    </div>
  );
};

export default OrderDetailVendorWiseTable;
