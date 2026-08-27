import AppDataTable from "@/components/app-data-table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import React, { useEffect, useState } from "react";
import Button from "@/components/Button/Button";
import { PlusIcon, AlertCircle, Star, RefreshCw, Download } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import productService from "@/services/productService";
import { useAuth } from "@/auth/useAuth";
import { FaStar } from "react-icons/fa";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ExportButton from "../components/ExportButton/ExportButton";

const Products = () => {
  const navigate = useNavigate();
  const { loggedInUser } = useAuth();

  const [statusFilter, setStatusFilter] = useState("all");
  const handleStatusFilterChange = (newStatus) => {
    setStatusFilter(newStatus);
    setPageIndex(0);
  };

  const columns = [
    {
      accessorKey: "name",
      header: "Product Name",
      cell: ({ row }) => {
        const name = row.getValue("name");
        const product = row.original;
        const isLowQuantity = product.quantity < 5;
        const isFeatured = product.isFeatured;

        // Get categories as comma-separated string
        let categories = "No Category";
        if (Array.isArray(product.category) && product.category.length > 0) {
          categories = product.category
            .map((cat) => cat.name)
            .filter(Boolean)
            .join(", ");
        }
        return (
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              {product.thumbnailImage?.url ? (
                <HoverCard>
                  <HoverCardTrigger asChild>
                    <img
                      src={product.thumbnailImage.url}
                      alt={product.thumbnailImage.altText || "Product"}
                      className="w-8 h-8 rounded-lg object-cover cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all"
                      onError={(e) => {
                        e.target.src = "/assets/default.png";
                      }}
                    />
                  </HoverCardTrigger>
                  <HoverCardContent
                    className="w-auto p-0 border-0 shadow-xl"
                    side="right"
                    align="start"
                  >
                    <img
                      src={product.thumbnailImage.url}
                      alt={product.thumbnailImage.altText || "Product"}
                      className="max-w-xs max-h-96 rounded-lg object-contain"
                      onError={(e) => {
                        e.target.src = "/assets/default.png";
                      }}
                    />
                  </HoverCardContent>
                </HoverCard>
              ) : (
                <div
                  className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-50
                 to-indigo-100 flex items-center justify-center"
                >
                  <span className="text-xs font-medium text-blue-600">
                    {name?.charAt(0)?.toUpperCase() || "P"}
                  </span>
                </div>
              )}
            </div>
            {/* <div className="flex-shrink-0">
              {product.thumbnailImage?.url ? (
                <img
                  src={product.thumbnailImage.url}
                  alt={product.thumbnailImage.altText || "Product"}
                  className="w-8 h-8 rounded-lg object-cover"
                  onError={(e) => {
                    e.target.src = "/assets/default.png";
                  }}
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                  <span className="text-xs font-medium text-blue-600">
                    {name?.charAt(0)?.toUpperCase() || "P"}
                  </span>
                </div>
              )}
            </div> */}
            <div className="space-y-2">
              {/* Product Name Row */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-gray-900 truncate max-w-xs">
                  {name?.charAt(0)?.toUpperCase() + name?.slice(1) || "N/A"}
                </span>
              </div>
              {/* Status Badges */}
              <div className="flex items-center gap-1.5">
                {isLowQuantity && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 border border-red-200 text-red-700"
                        aria-label="Low Stock Warning"
                      >
                        <AlertCircle className="h-3.5 w-3.5 text-red-600" />
                        Low Stock
                      </span>
                    </TooltipTrigger>
                    <TooltipContent
                      side="right"
                      className="bg-red-50 border-red-200"
                    >
                      <p className="text-sm text-red-800 font-medium">
                        Low Stock Warning
                      </p>
                      <p className="text-xs text-red-600">
                        Only {product.quantity}{" "}
                        {product.quantity === 1 ? "item" : "items"} remaining
                      </p>
                    </TooltipContent>
                  </Tooltip>
                )}

                {isFeatured && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 border border-amber-200 text-amber-700"
                        aria-label="Featured Product"
                      >
                        <FaStar className="h-3.5 w-3.5 text-amber-500" />
                        Featured
                      </span>
                    </TooltipTrigger>
                    <TooltipContent
                      side="right"
                      className="bg-amber-50 border-amber-200"
                    >
                      <p className="text-sm text-amber-800 font-medium">
                        Featured Product
                      </p>
                      <p className="text-xs text-amber-600">
                        This product is featured on the storefront.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                )}

                {product.isSecondHand && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 border border-blue-200 text-blue-700">
                        <RefreshCw className="h-3 w-3" />
                        Second Hand
                      </span>
                    </TooltipTrigger>
                    <TooltipContent
                      side="right"
                      className="bg-blue-50 border-blue-200"
                    >
                      <p className="text-sm text-blue-800 font-medium">
                        Pre-Owned Item
                      </p>
                      <p className="text-xs text-blue-600">
                        This is a second-hand product.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>

              {/* Categories */}
              <span className="text-sm text-gray-500 block">{categories}</span>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "category",
      header: "Categories",
      cell: ({ row }) => {
        const product = row.original;
        let categories = "No Category";
        if (Array.isArray(product.category) && product.category.length > 0) {
          categories = product.category
            .map((cat) => cat.name)
            .filter(Boolean)
            .join(", ");
        }
        return <span className="text-gray-900 text-sm">{categories}</span>;
      },
    },
    {
      accessorKey: "price",
      header: "Price",
      cell: ({ row }) => {
        const price = row.getValue("price");
        return (
          <span className="text-gray-900">
            {price ? `Rs. ${price}` : "N/A"}
          </span>
        );
      },
    },
    {
      accessorKey: "quantity",
      header: "Quantity",
      cell: ({ row }) => {
        const quantity = row.getValue("quantity");
        return (
          <span className="text-gray-900">
            {quantity !== undefined ? quantity : "N/A"}
          </span>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status");
        const isActive = status === "active";
        return (
          <div className="flex items-center">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                isActive
                  ? "bg-green-100 text-green-800"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  isActive ? "bg-green-400" : "bg-gray-400"
                }`}
              ></span>
              {isActive ? "Active" : "Inactive"}
            </span>
          </div>
        );
      },
    },
  ];

  const [totalRows, setTotalRows] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [isActiveTab, setIsActiveTab] = useState("active");

  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "products",
      pageIndex,
      pageSize,
      searchTerm,
      isActiveTab,
      statusFilter,
      loggedInUser?.vendor?.id,
    ],
    queryFn: async ({ queryKey }) => {
      const [, currentPageIndex, currentPageSize, currentSearchTerm] = queryKey;

      const response = await productService.getProducts({
        page: currentPageIndex + 1,
        size: currentPageSize,
        searchTerm: currentSearchTerm,
        status: statusFilter === "all" ? "all" : statusFilter,
        vendorId: loggedInUser?.vendor?.id,
        sortField: "updatedAt",
        sortOrder: "desc",
      });
      return response.data;
    },
    retry: false,
  });

  const flattenProducts = () => {
    const products = data?.products || [];
    return products.map((product) => {
      const flattened = {
        id: product.id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        status: product.status,
        price: product.price,
        comparePrice: product.comparePrice,
        quantity: product.quantity,

        // Brand
        brand_name: product.brand?.name || "",
        brand_email: product.brand?.email || "",
        brand_phone: product.brand?.phone || "",

        // Vendor
        vendor_name: product.vendor?.vendorName || "",
        vendor_email: product.vendor?.vendorEmail || "",
        vendor_phone: product.vendor?.vendorPhone || "",
        vendor_status: product.vendor?.status || "",

        // Categories (comma-separated)
        categories: product.category?.map((c) => c.name).join(", ") || "",

        // Subcategories (comma-separated)
        subcategories: product.subCategory?.map((s) => s.name).join(", ") || "",

        // Basic flags
        is_second_hand: product.isSecondHand ? "Yes" : "No",
        is_featured: product.isFeatured ? "Yes" : "No",

        // Rating
        rating: product.rating?.averageRating || 0,
        total_ratings: product.rating?.totalRating || 0,

        // Other details
        return_policy: product.returnPolicy || "",
        weight: product.weight || 0,

        // Dimensions
        length: product.dimensions?.length || 0,
        width: product.dimensions?.width || 0,
        height: product.dimensions?.height || 0,

        // Dates
        created_at: product.createdAt,
        updated_at: product.updatedAt,
      };

      // Add variants dynamically
      if (product.variants && product.variants.length > 0) {
        product.variants.forEach((variant, index) => {
          const idx = index + 1;
          flattened[`variant_${idx}_name`] = variant.name || "";
          flattened[`variant_${idx}_price`] = variant.price || 0;
          flattened[`variant_${idx}_quantity`] = variant.quantity || 0;
          flattened[`variant_${idx}_compare_price`] = variant.comparePrice || 0;
          flattened[`variant_${idx}_status`] = variant.status || "";
          flattened[`variant_${idx}_weight`] = variant.weight || 0;
        });
      }

      return flattened;
    });
  };
  // Set total rows when data changes
  useEffect(() => {
    if (data?.pagination?.totalRecords) {
      setTotalRows(data.pagination.totalRecords);
    }
  }, [data]);

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0); // Reset to first page on new search
  };

  const handlePageChange = (newPageIndex) => {
    setPageIndex(newPageIndex);
  };
  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setPageIndex(0); // Reset to first page when page size changes
  };

  const handleTabChange = (value) => {
    setIsActiveTab(value);
    setPageIndex(0); // Reset to first page when changing tabs
    setSearchTerm(""); // Clear search when changing tabs
  };

  const handleRowClick = (row) => {
    navigate({
      to: `/inventory/products/$productId`,
      params: { productId: row.id },
    });
  };

  return (
    <div className="p-4 md:p-8 bg-gray-100">
      {/* Header Section */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
          <div className="">
            <h1 className="text-3xl font-bold text-gray-900">Products</h1>
            <p className="mt-2 text-sm text-gray-600">Manage your products</p>
          </div>
          <div className="flex items-center space-x-3 self-end md:self-auto">
            <ExportButton
              data={data?.products || []}
              filename="products_export"
              excludeColumns={["thumbnailImage", "medias"]}
              customFlatten={flattenProducts} // Use the custom function
            />
            <Button
              onClick={() => navigate({ to: "/inventory/products/new" })}
              size="sm"
              className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
            >
              <PlusIcon className="h-4 w-4" />
              <span>Add Product</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                  />
                </svg>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Products
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {data?.pagination?.totalRecords || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active</p>
              <p className="text-2xl font-bold text-gray-900">
                {data?.pagination?.activeRecords || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-gray-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Inactive</p>
              <p className="text-2xl font-bold text-gray-900">
                {data?.pagination?.inactiveRecords || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 mt-4 rounded-md">
        <div className="p-6 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="flex-1 max-w-md">
              <SearchBar
                onSearchClick={handleSearch}
                placeholder="Search products..."
                defaultValue={searchTerm}
              />
            </div>
            <div className="flex items-center space-x-3">
              <Select
                value={statusFilter}
                onValueChange={handleStatusFilterChange}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              {isFetching && (
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span>Updating...</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <AppDataTable
          rowIdKey="id"
          columns={columns}
          data={data?.products || []}
          loading={isLoading}
          error={error}
          onRowClick={handleRowClick}
        />
        <div className="mt-8">
          <DataTablePagination
            totalRows={data?.pagination?.totalRecordsForCurrentFilter}
            pageIndex={pageIndex}
            pageSize={pageSize}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </div>
    </div>
  );
};

export default Products;
