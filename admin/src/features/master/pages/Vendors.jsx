import AppDataTable from "@/components/app-data-table";
import React, { useEffect, useState } from "react";
import Button from "@/components/Button/Button";
import {
  PlusIcon,
  Download,
  Trash2,
  Edit,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import vendorService from "@/services/vendorService";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useNavigate } from "@tanstack/react-router";

const Vendors = () => {
  const queryClient = useQueryClient();

  // State management
  const [totalRows, setTotalRows] = useState(0);
  const [pageIndex, setPageIndex] = useState(0); // 0-based for UI
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" is the default
  const [sortBy, setSortBy] = useState({
    field: "createdAt",
    order: "desc",
  });
  const [selectedStore, setSelectedStore] = useState(null);
  const [pendingApprovalSelected, setPendingApprovalSelected] = useState(false);
  const navigate = useNavigate();

  // Reusable sort handler
  const handleSort = (field) => {
    setSortBy((prev) => {
      const newOrder =
        prev.field === field && prev.order === "asc" ? "desc" : "asc";
      return {
        field,
        order: newOrder,
      };
    });
    // Reset to first page when sorting changes
    setPageIndex(0);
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
            <ArrowUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          ) : (
            <ArrowDown className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          )
        ) : (
          <ArrowUpDown className="h-4 w-4 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
        )}
      </div>
    );
  };

  // Table columns configuration
  const columns = [
    {
      accessorKey: "vendorName",
      header: () => <SortableHeader field="vendorName">Vendor</SortableHeader>,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const name = row.getValue("vendorName");
        return (
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              {row.original.logo?.url ? (
                <img
                  src={row.original.logo.url}
                  alt={row.original.logo.altText || "Vendor Logo"}
                  className="w-8 h-8 rounded-lg object-cover"
                  onError={(e) => {
                    e.target.src = "/assets/default.png";
                  }}
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 flex items-center justify-center">
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-300">
                    {name?.charAt(0)?.toUpperCase() || "C"}
                  </span>
                </div>
              )}
            </div>
            <div>
              <div className="font-medium text-foreground">{name || "N/A"}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "vendorPhone",
      header: () => <SortableHeader field="vendorPhone">Phone</SortableHeader>,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const vendorPhone = row.getValue("vendorPhone");
        return (
          <div className="flex items-center space-x-3">
            <div>
              <div className="font-medium text-foreground">
                {vendorPhone || "N/A"}
              </div>
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "vendorEmail",
      header: () => <SortableHeader field="vendorEmail">Email</SortableHeader>,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const vendorEmail = row.getValue("vendorEmail");
        return (
          <div className="flex items-center space-x-3">
            <div>
              <div className="font-medium text-foreground">
                {vendorEmail || "N/A"}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: () => <SortableHeader field="status">Status</SortableHeader>,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const status = row.getValue("status");
        const isActive = status === "active";
        return (
          <div className="flex items-center">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                isActive
                  ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200"
                  : "bg-gray-100 dark:bg-gray-800/50 text-gray-800 dark:text-gray-300"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  isActive 
                    ? "bg-green-500 dark:bg-green-400" 
                    : "bg-gray-500 dark:bg-gray-400"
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
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const createdAt = row.getValue("createdAt");
        return (
          <div className="text-sm text-foreground">
            {createdAt ? new Date(createdAt).toLocaleDateString() : "N/A"}
          </div>
        );
      },
    },
    {
      accessorKey: "actions",
      header: "Actions",
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        return (
          <div className="flex items-center justify-start space-x-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedStore(row.original);
                navigate({
                  to: `/master/vendors/${row.original.id}`,
                });
              }}
              className="text-muted-foreground hover:text-blue-600 dark:hover:text-blue-400 transition-colors p-1 rounded"
              title="Edit"
            >
              <span className="flex items-center gap-1">
                Edit
                <Edit className="h-4 w-4" />
              </span>
            </button>
          </div>
        );
      },
    },
  ];

  // Query for fetching vendors
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "vendors",
      pageIndex,
      pageSize,
      searchTerm,
      statusFilter,
      sortBy.field,
      sortBy.order,
      statusFilter === "deleted" ? "true" : "false",
      pendingApprovalSelected ? "true" : "false",
    ],
    queryFn: async () => {
      // Convert 0-based pageIndex to 1-based for API
      const apiPage = pageIndex + 1;
      const data = await vendorService.getVendors({
        page: apiPage,
        size: pageSize,
        searchTerm,
        status:
          statusFilter === "deleted"
            ? "all"
            : statusFilter === "all"
              ? "all"
              : statusFilter,
        sortField: sortBy.field,
        sortOrder: sortBy.order,
        deleted: statusFilter === "deleted" ? "true" : "false",
        pendingApproval: pendingApprovalSelected ? "true" : "false",
      });
      return data;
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

  const handlePageChange = (newPageIndex) => {
    setPageIndex(newPageIndex);
  };

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setPageIndex(0);
  };

  const handleStatusFilterChange = (newStatus) => {
    setStatusFilter(newStatus);
    setPageIndex(0);
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0);
  };

  const handleRowClick = (row) => {
    setSelectedStore(row);
    navigate({ to: `/master/vendors/${row.id}` });
  };

  const handleAddVendor = () => {
    navigate({ to: `/master/vendors/new` });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Vendors
              </h1>
              <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground">
                Manage your vendors and suppliers
              </p>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-3 self-start sm:self-end md:self-auto">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm"
              >
                <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="inline">Export</span>
              </Button>
              <Button
                onClick={handleAddVendor}
                size="sm"
                className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm"
              >
                <PlusIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>Add Vendor</span>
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
                  Total Vendors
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
                  placeholder="Search vendors..."
                  defaultValue={searchTerm}
                />
              </div>
              <div className="flex items-center space-x-3">
                {/* Pending approval toggle */}
                <div className="flex items-center space-x-2 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg px-3 py-2">
                  <Switch
                    id="pending-approval"
                    checked={pendingApprovalSelected}
                    onCheckedChange={(checked) => {
                      setPendingApprovalSelected(checked);
                      setSearchTerm("");
                      setPageIndex(0);
                    }}
                    className="data-[state=checked]:bg-yellow-500"
                  />
                  <Label
                    htmlFor="pending-approval"
                    className="text-sm font-medium text-yellow-800 dark:text-yellow-300 cursor-pointer"
                  >
                    Pending Approvals
                  </Label>
                </div>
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
                  <div className="flex items-center space-x-2 text-sm text-gray-500">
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
                    data={data?.data || []}
                    loading={isLoading || isFetching}
                    error={error}
                    onRowClick={handleRowClick}
                  />
                </div>
              </div>

              {/* Pagination */}
              {totalRows > 0 && (
                <div className="px-6 py-4 border-t border-gray-200">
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
                (!data?.data || data.data.length === 0) && (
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
                          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                        />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      No vendors found
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                      {searchTerm
                        ? `No vendors match "${searchTerm}". Try adjusting your search terms.`
                        : "Get started by creating your first vendor to manage your suppliers."}
                    </p>
                    {!searchTerm && (
                      <Button
                        onClick={handleAddVendor}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create Vendor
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
                Failed to load vendors
              </h3>
              <p className="text-gray-600 mb-6">
                {error.message ||
                  "There was an error loading the vendors. Please try again."}
              </p>
              <Button
                onClick={() =>
                  queryClient.invalidateQueries({
                    queryKey: [
                      "vendors",
                      pageIndex,
                      pageSize,
                      searchTerm,
                      statusFilter,
                      sortBy.field,
                      sortBy.order,
                      statusFilter === "deleted" ? "true" : "false",
                    ],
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

export default Vendors;
