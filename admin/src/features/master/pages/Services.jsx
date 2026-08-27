import AppDataTable from "@/components/app-data-table";
import React, { useEffect, useState } from "react";
import Button from "@/components/Button/Button";
import {
  PlusIcon,
  Download,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import serviceService from "@/services/serviceService";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Services = () => {
  const navigate = useNavigate();

  // State management
  const [totalRows, setTotalRows] = useState(0);
  const [pageIndex, setPageIndex] = useState(0); // 0-based for UI
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("active"); // "active" is the default
  const [sortBy, setSortBy] = useState({
    field: "createdAt",
    order: "desc",
  });

  // Reusable sort handler
  const handleSort = (field) => {
    setSortBy((prev) => ({
      field,
      order: prev.field === field && prev.order === "asc" ? "desc" : "asc",
    }));
  };

  // Component for sortable table headers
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
      accessorKey: "name",
      header: () => <SortableHeader field="name">Service Name</SortableHeader>,
      cell: ({ row }) => {
        const name = row.getValue("name");
        return (
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              {row.original.thumbnailImage?.url ? (
                <img
                  src={row.original.thumbnailImage.url}
                  alt={row.original.thumbnailImage.altText || "Service"}
                  className="w-8 h-8 rounded-lg object-cover"
                  onError={(e) => {
                    e.target.src = "/assets/default.png";
                  }}
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 flex items-center justify-center">
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    {name?.charAt(0)?.toUpperCase() || "S"}
                  </span>
                </div>
              )}
            </div>
            <div>
              <div className="font-medium text-foreground dark:text-foreground">{name || "N/A"}</div>
              <div className="text-sm text-muted-foreground dark:text-muted-foreground">Service</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "price",
      header: () => <SortableHeader field="price">Price</SortableHeader>,
      cell: ({ row }) => {
        const price = row.getValue("price");
        const pricingUnit = row.original.pricingUnit;
        if (!price && price !== 0) return <span>N/A</span>;

        const formattedPrice = `Rs.${price.toFixed(2)}`;
        const unitText = pricingUnit
          ? ` ${pricingUnit.replace("per_", "/")}`
          : "";

        return (
          <span className="text-foreground dark:text-foreground">
            {formattedPrice}
            {unitText}
          </span>
        );
      },
    },
    {
      accessorKey: "vendor.vendorName",
      header: () => <SortableHeader field="vendor">Vendor</SortableHeader>,
    },
    {
      accessorKey: "serviceCategory.name",
      header: () => (
        <SortableHeader field="serviceCategory">
          Service Category
        </SortableHeader>
      ),
    },
    {
      accessorKey: "status",
      header: () => <SortableHeader field="status">Status</SortableHeader>,
      cell: ({ row }) => {
        const status = row.getValue("status");
        const isActive = status === "active";
        return (
          <div className="flex items-center">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                isActive
                  ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  isActive ? "bg-green-500" : "bg-muted-foreground"
                }`}
              ></span>
              {isActive ? "Active" : "Inactive"}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: () => <SortableHeader field="createdAt">Created</SortableHeader>,
      cell: ({ row }) => {
        const createdAt = row.getValue("createdAt");
        return (
          <div className="text-sm text-foreground">
            {createdAt ? new Date(createdAt).toLocaleDateString() : "N/A"}
          </div>
        );
      },
    },
  ];

  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "services",
      pageIndex,
      pageSize,
      searchTerm,
      statusFilter,
      sortBy,
    ],
    queryFn: async () => {
      // Convert 0-based pageIndex to 1-based for API
      const apiPage = pageIndex + 1;

      // Determine deleted and status parameters
      let deleted = "false";
      let status = statusFilter;

      if (statusFilter === "deleted") {
        deleted = "true";
        status = "inactive";
      } else if (statusFilter === "all") {
        status = "all";
      }

      const response = await serviceService.getServices({
        page: apiPage,
        size: pageSize,
        searchTerm: searchTerm,
        status: status,
        deleted: deleted,
        sortField: sortBy.field,
        sortOrder: sortBy.order,
      });
      return response.data;
    },
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Update pagination state when data changes
  useEffect(() => {
    if (data?.pagination) {
      setTotalRows(data.pagination.totalRecords || 0);
      // Convert 1-based API page to 0-based for UI
      const apiPage = data.pagination.page || 1;
      const uiPage = apiPage - 1;
      if (uiPage !== pageIndex) {
        setPageIndex(uiPage);
      }
      if (data.pagination.size !== pageSize) {
        setPageSize(data.pagination.size || 10);
      }
    }
  }, [data, pageIndex, pageSize]);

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

  const handleStatusFilterChange = (newStatus) => {
    setStatusFilter(newStatus);
    setPageIndex(0);
  };

  const handleRowClick = (row) => {
    navigate({
      to: `/inventory/services/${row.id}`,
      params: { serviceId: row.id },
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <div className="">
              <h1 className="text-3xl font-bold text-foreground">Services</h1>
              <p className="mt-2 text-sm text-muted-foreground">Manage your services</p>
            </div>
            <div className="flex items-center space-x-3 self-end md:self-auto">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Export</span>
              </Button>
              <Button
                onClick={() => navigate({ to: "/inventory/services/new" })}
                size="sm"
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Add Service</span>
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
                      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                    />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-muted-foreground">
                  Total Services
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
                <p className="text-sm font-medium text-muted-foreground">
                  {statusFilter === "deleted" ? "Deleted" : "Inactive"}
                </p>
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
                  placeholder="Search services..."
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
                <AppDataTable
                  rowIdKey="id"
                  columns={columns}
                  data={data?.services || []}
                  loading={isLoading || isFetching}
                  error={error}
                  onRowClick={handleRowClick}
                />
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
                (!data?.services || data.services.length === 0) && (
                  <div className="text-center py-16 px-6">
                    <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
                      <svg
                        className="w-12 h-12 text-muted-foreground"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                        />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      No services found
                    </h3>
                    <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                      {searchTerm
                        ? `No services match "${searchTerm}". Try adjusting your search terms.`
                        : "Get started by creating your first service to offer to customers."}
                    </p>
                    {!searchTerm && (
                      <Button
                        onClick={() =>
                          navigate({ to: "/inventory/services/new" })
                        }
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create Service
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
                Failed to load services
              </h3>
              <p className="text-gray-600 mb-6">
                {error.message ||
                  "There was an error loading the services. Please try again."}
              </p>
              <Button
                onClick={() => window.location.reload()}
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

export default Services;
