import React from "react";
import { useRouter } from "next/navigation";
import {
  FaStore,
  FaExclamationTriangle,
  FaBox,
  FaClock,
  FaCheckCircle,
  FaTruck,
  FaCreditCard,
} from "react-icons/fa";

const VendorWiseTable = ({
  cartItems = [],
  vendors = null, // For existing orders with pre-grouped vendor data
  invalidItems = [],
  isItemInvalid,
  getInvalidReason,
  vendorWiseCharge = {},
  showStatus = false, // Show status badges for existing orders
  StatusBadge = null, // Status badge component for existing orders
}) => {
  const router = useRouter();

  // Use pre-grouped vendors if provided, otherwise group cart items
  const vendorData = vendors || groupCartItemsByVendor(cartItems);

  function groupCartItemsByVendor(items) {
    const grouped = items.reduce((acc, item) => {
      const vendorId = item.product?.vendor?.id || "unknown";
      const vendorName = item.product?.vendor?.vendorName || "Unknown Vendor";

      if (!acc[vendorId]) {
        acc[vendorId] = {
          id: vendorId,
          vendorName,
          items: [],
        };
      }

      acc[vendorId].items.push(item);
      return acc;
    }, {});

    return Object.values(grouped);
  }

  // Calculate vendor subtotal
  const calculateVendorSubtotal = (items, isOrderDetail = false) => {
    return items.reduce((sum, item) => {
      const price = isOrderDetail 
        ? item.priceAtOrder 
        : (item.priceAtAddition || item.product?.price);
      return sum + (price * item.quantity);
    }, 0);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
      <div className="p-4 sm:p-6 border-b border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900">
          Order Items ({cartItems.length} items)
        </h3>
      </div>
      <div className="divide-y divide-gray-100">
        {vendorData.map((vendor) => (
          <div key={vendor.id} className="p-4 sm:p-6">
            {/* Vendor Header */}
            <div className="flex items-center gap-2 mb-4">
              <FaStore className="text-gray-500" size={16} />
              <h4 className="font-semibold text-gray-900">{vendor.vendorName}</h4>
              {vendorWiseCharge[vendor.id] && (
                <span className="text-sm text-gray-500">
                  Shipping: Rs. {vendorWiseCharge[vendor.id]?.toLocaleString()}
                </span>
              )}
            </div>

            {/* Items for this vendor */}
            <div className="space-y-4">
              {vendor.items.map((item, index) => (
                <div key={item.id || index} className="flex gap-4">
                  {/* Product Image */}
                  <button
                    onClick={() =>
                      router.push(`/products/${item.product?.id}`)
                    }
                    className="w-20 h-20 flex-shrink-0 bg-white rounded-lg overflow-hidden hover:ring-2 hover:ring-blue-500 transition-all"
                  >
                    {item.product?.thumbnailImage?.url ? (
                      <img
                        src={item.product.thumbnailImage.url}
                        alt={item.product.name}
                        className="w-full h-full object-contain p-1"
                      />
                    ) : item.product?.image ? (
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-full h-full object-contain p-1"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400">
                        <FaBox size={24} />
                      </div>
                    )}
                  </button>

                  {/* Product Details */}
                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() =>
                        router.push(`/products/${item.product?.id}`)
                      }
                      className="font-medium text-gray-900 line-clamp-2 text-left hover:text-blue-600 transition-colors"
                    >
                      {item.product?.name}
                    </button>
                    <p className="text-sm text-gray-500 mt-1">
                      SKU: {item.product?.sku}
                    </p>
                    <p className="text-sm text-gray-500">
                      Qty: {item.quantity} × Rs.{" "}
                      {(item.priceAtAddition || item.product?.price)?.toLocaleString()}
                    </p>

                    {/* Invalid Item Warning */}
                    {isItemInvalid && isItemInvalid(item) && (
                      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                        <FaExclamationTriangle size={12} className="inline mr-1" />
                        {getInvalidReason && getInvalidReason(item)}
                      </div>
                    )}

                    {/* Status Badge for existing orders */}
                    {showStatus && StatusBadge && item.status && (
                      <div className="mt-2">
                        <StatusBadge status={item.status} />
                      </div>
                    )}
                  </div>

                  {/* Price */}
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">
                      Rs.{" "}
                      {((item.priceAtAddition || item.product?.price) * item.quantity)?.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Vendor Subtotal */}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Vendor Subtotal</span>
                <span className="font-semibold text-gray-900">
                  Rs. {calculateVendorSubtotal(vendor.items)?.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VendorWiseTable;
