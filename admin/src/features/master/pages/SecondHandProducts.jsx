import AppDataTable from "@/components/app-data-table";
import React, { useEffect, useState } from "react";
import Button from "@/components/Button/Button";
import {
  PlusIcon,
  Download,
  Star,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import secondHandProductService from "@/services/secondHandProductService";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const SecondHandProducts = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [totalRows, setTotalRows] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleted, setDeleted] = useState(false);
  const [sortBy, setSortBy] = useState({
    field: "createdAt",
    order: "desc",
  });

  const handleSort = (field) => {
    setSortBy((prev) => {
      const newOrder =
        prev.field === field && prev.order === "asc" ? "desc" : "asc";
      return {
        field,
        order: newOrder,
      };
    });
    setPageIndex(0);
  };

  const SortableHeader = ({ field, children }) => {
    const isSorted = sortBy.field === field;
    const isAsc = sortBy.order === "asc";

    return (
      <div
        className="flex items-center space-x-2 cursor-pointer select-none group"
        onClick={() => handleSort(field)}
      >
        <span className="font-medium text-muted-foreground group-hover:text-foreground transition-colors">
          {children}
        </span>
        {isSorted ? (
          isAsc ? (
            <ArrowUp className="h-4 w-4 text-blue-600" />
          ) : (
            <ArrowDown className="h-4 w-4 text-blue-600" />
          )
        ) : (
          <ArrowUpDown className="h-4 w-4 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
        )}
      </div>
    );
  };

  const columns = [
    {
      accessorKey: "image",
      header: "Image",
      width: "10%",
      cell: ({ row }) => {
        const imageUrl = row?.original?.thumbnailImage?.url;

        return (
          <div className="flex items-center justify-center">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={row.original.name}
                className="w-12 h-12 object-cover rounded-lg border border-border"
              />
            ) : (
              <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "name",
      header: () => <SortableHeader field="name">Name</SortableHeader>,
      width: "25%",
      cell: ({ row }) => {
        const name = row.getValue("name");
        const isFeatured = row.original.isFeatured;
        const isSold = row.original.isSold;

        return (
          <TooltipProvider>
            <div className="flex items-center gap-2">
              <span className="text-sm">{name}</span>
              {isFeatured === true && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Featured Product</p>
                  </TooltipContent>
                </Tooltip>
              )}
              {isSold === true && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Sold</p>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </TooltipProvider>
        );
      },
    },
    {
      accessorKey: "price",
      header: () => <SortableHeader field="price">Price</SortableHeader>,
      width: "10%",
      cell: ({ row }) => `Rs. ${row.getValue("price")}`,
    },
    {
      accessorKey: "user",
      header: () => <SortableHeader field="seller">Seller</SortableHeader>,
      width: "15%",
      cell: ({ row }) => {
        const user = row.original.user;
        if (user && typeof user === "object" && user.name) {
          return user.name;
        }
        return "-";
      },
    },
    {
      accessorKey: "subCategory",
      header: () => (
        <SortableHeader field="subCategory">Subcategory</SortableHeader>
      ),
      width: "15%",
      cell: ({ row }) => {
        const subCategories = row.getValue("subCategory");
        if (!Array.isArray(subCategories) || subCategories.length === 0) {
          return <span className="text-gray-400">-</span>;
        }
        const names = subCategories
          .map((subCat) => subCat.name)
          .filter(Boolean);
        return <span className="text-sm">{names.join(", ")}</span>;
      },
    },
    {
      accessorKey: "condition",
      header: () => (
        <SortableHeader field="condition">Condition</SortableHeader>
      ),
      width: "12%",
      cell: ({ row }) => {
        const condition = row.getValue("condition");
        const conditionColors = {
          new: "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400",
          "like-new": "bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400",
          good: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400",
          fair: "bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-400",
          poor: "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400",
        };

        return (
          <span
            className={`px-2 py-1 rounded-full text-xs capitalize ${
              conditionColors[condition] || "bg-gray-100 text-gray-800"
            }`}
          >
            {condition || "Unknown"}
          </span>
        );
      },
    },
    {
      accessorKey: "status",
      header: () => <SortableHeader field="status">Status</SortableHeader>,
      width: "13%",
      cell: ({ row }) => {
        const status = row.getValue("status");
        return (
          <span
            className={`px-2 py-1 rounded-full text-xs ${
              status === "active"
                ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400"
                : "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400"
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        );
      },
    },
  ];

  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "secondHandProducts",
      pageIndex,
      pageSize,
      searchTerm,
      statusFilter,
      deleted,
      sortBy.field,
      sortBy.order,
    ],
    queryFn: async () => {
      const apiPage = pageIndex + 1;
      const response = await secondHandProductService.getProducts({
        page: apiPage,
        size: pageSize,
        searchTerm: searchTerm,
        status:
          statusFilter === "deleted"
            ? "inactive"
            : statusFilter === "all"
              ? "all"
              : statusFilter,
        deleted: statusFilter === "deleted" ? "true" : "false",
        sortField: sortBy.field,
        sortOrder: sortBy.order,
      });

      return response.data;
    },
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (data?.pagination) {
      setTotalRows(data.pagination.totalRecords || 0);
    }
  }, [data]);

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0);
  };

  const handlePageChange = (newPageIndex) => {
    setPageIndex(newPageIndex);
  };

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setPageIndex(0);
  };

  const handleStatusFilterChange = (newStatus) => {
    setDeleted(newStatus === "deleted");
    setStatusFilter(newStatus);
    setPageIndex(0);
    queryClient.invalidateQueries({
      queryKey: ["secondHandProducts"],
    });
  };

  const handleRowClick = (row) => {
    navigate({
      to: `/inventory/second-hand-products/$productId`,
      params: { productId: row.id },
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Second-Hand Products
              </h1>
              <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground">
                Manage your second-hand product inventory
              </p>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-3 self-start sm:self-end md:self-auto">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm"
              >
                <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Export</span>
              </Button>
              <Button
                onClick={() =>
                  navigate({ to: "/inventory/second-hand-products/new" })
                }
                size="sm"
                className="flex items-center space-x-1 sm:space-x-2 bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm text-white"
              >
                <PlusIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>Add Product</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-card rounded-xl shadow-sm border border-border p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-blue-600 dark:text-blue-400"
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
                <p className="text-sm font-medium text-muted-foreground">
                  Total Products
                </p>
                <p className="text-2xl font-bold text-foreground">
                  {data?.pagination?.totalRecords || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl shadow-sm border border-border p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-green-600 dark:text-green-400"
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
                <p className="text-sm font-medium text-muted-foreground">Active</p>
                <p className="text-2xl font-bold text-foreground">
                  {data?.pagination?.activeRecords || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl shadow-sm border border-border p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-muted-foreground"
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
                <p className="text-sm font-medium text-muted-foreground">Inactive</p>
                <p className="text-2xl font-bold text-foreground">
                  {data?.pagination?.inactiveRecords || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-card rounded-xl shadow-sm border border-border">
          {/* Search and Filters */}
          <div className="p-6 border-b border-border">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
              <div className="flex-1 max-w-md">
                <SearchBar
                  onSearchClick={handleSearch}
                  placeholder="Search second-hand products..."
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
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="deleted">Deleted</SelectItem>
                  </SelectContent>
                </Select>
                {isFetching && (
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span>Updating...</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Data Table */}
          {!error && (
            <>
              <div className="overflow-x-auto">
                <div className="min-w-[1080px]">
                  <AppDataTable
                    rowIdKey="id"
                    columns={columns}
                    data={data?.products || []}
                    loading={isLoading || isFetching}
                    error={error}
                    onRowClick={handleRowClick}
                  />
                </div>
              </div>

              {/* Pagination */}
              {totalRows > 0 && (
                <div className="px-6 py-4 border-t border-border">
                  <DataTablePagination
                    totalRows={
                      data?.pagination?.totalRecordsForCurrentFilter || 0
                    }
                    pageIndex={pageIndex}
                    pageSize={pageSize}
                    onPageChange={handlePageChange}
                    onPageSizeChange={handlePageSizeChange}
                  />
                </div>
              )}

              {/* Empty State */}
              {!isLoading &&
                !isFetching &&
                (!data?.products || data.products.length === 0) && (
                  <div className="text-center py-16 px-6">
                    <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                      <svg
                        className="w-12 h-12 text-gray-400"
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
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      No products found
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                      {searchTerm
                        ? `No products match "${searchTerm}". Try adjusting your search terms.`
                        : "Get started by creating your first second-hand product."}
                    </p>
                    {!searchTerm && (
                      <Button
                        onClick={() =>
                          navigate({
                            to: "/inventory/second-hand-products/new",
                          })
                        }
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create Product
                      </Button>
                    )}
                  </div>
                )}
            </>
          )}

          {/* Error State */}
          {error && (
            <div className="text-center py-16 px-6">
              <div className="mx-auto w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6">
                <svg
                  className="w-12 h-12 text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Failed to load products
              </h3>
              <p className="text-gray-600 mb-6">
                {error.message ||
                  "There was an error loading the products. Please try again."}
              </p>
              <Button
                onClick={() =>
                  queryClient.invalidateQueries({
                    queryKey: ["secondHandProducts"],
                  })
                }
                variant="outline"
              >
                Try Again
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SecondHandProducts;
