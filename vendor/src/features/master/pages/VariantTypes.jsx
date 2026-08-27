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
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import variantTypeService from "@/services/variantTypeService";
import { toast } from "react-toastify";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import VariantTypeFormModal from "../components/VariantType/VariantTypeFormModal";
const VariantTypes = () => {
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedVariantType, setSelectedVariantType] = useState(null);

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
        <span className="font-medium text-gray-600 group-hover:text-gray-900 transition-colors">
          {children}
        </span>
        {isSorted ? (
          isAsc ? (
            <ArrowUp className="h-4 w-4 text-blue-600" />
          ) : (
            <ArrowDown className="h-4 w-4 text-blue-600" />
          )
        ) : (
          <ArrowUpDown className="h-4 w-4 text-gray-300 group-hover:text-gray-500 transition-colors" />
        )}
      </div>
    );
  };

  // Table columns configuration
  const columns = [
    {
      accessorKey: "name",
      header: () => <SortableHeader field="name">Variant Type</SortableHeader>,
      cell: ({ row }) => {
        const name = row.getValue("name");
        return (
          <div className="flex items-center space-x-3">
            <div>
              <div className="font-medium text-gray-900">{name || "N/A"}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "description",
      header: () => (
        <SortableHeader field="description">Description</SortableHeader>
      ),
      cell: ({ row }) => {
        const description = row.getValue("description");
        return (
          <div className="flex items-center space-x-3">
            <div className="max-w-[200px] truncate font-medium text-gray-900">
              {description || "N/A"}
            </div>
          </div>
        );
      },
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
    {
      accessorKey: "createdAt",
      header: () => <SortableHeader field="createdAt">Created</SortableHeader>,
      cell: ({ row }) => {
        const createdAt = row.getValue("createdAt");
        return (
          <div className="text-sm text-gray-900">
            {createdAt ? new Date(createdAt).toLocaleDateString() : "N/A"}
          </div>
        );
      },
    },
    {
      accessorKey: "actions",
      header: "Actions",
      cell: ({ row }) => {
        return (
          <div className="flex items-center justify-end space-x-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedVariantType(row.original);
                setIsModalOpen(true);
              }}
              className="text-gray-400 hover:text-blue-600 transition-colors p-1 rounded"
              title="Edit"
            >
              <Edit className="h-4 w-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteVariantType(row.original.id);
              }}
              className="text-gray-400 hover:text-red-600 transition-colors p-1 rounded"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      },
    },
  ];

  // Query for fetching variantTypes
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "variantTypes",
      pageIndex,
      pageSize,
      searchTerm,
      statusFilter,
      sortBy,
    ],
    queryFn: async () => {
      // Convert 0-based pageIndex to 1-based for API
      const apiPage = pageIndex + 1;
      const data = await variantTypeService.getVariantTypes(
        apiPage,
        pageSize,
        searchTerm,
        statusFilter === "all" ? "all" : statusFilter, // Send "" for "all"
        sortBy.field,
        sortBy.order
      );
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

  const refetchVariantTypes = () => {
    queryClient.invalidateQueries({
      queryKey: [
        "variantTypes",
        pageIndex,
        pageSize,
        searchTerm,
        statusFilter,
        sortBy,
      ],
    });
  };
  const handlePageChange = (newPageIndex) => {
    setPageIndex(newPageIndex);
    refetchVariantTypes();
  };

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setPageIndex(0);
    refetchVariantTypes();
  };

  const handleStatusFilterChange = (newStatus) => {
    setStatusFilter(newStatus);
    setPageIndex(0);
    refetchVariantTypes();
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0);
    refetchVariantTypes();
  };

  const handleRowClick = (row) => {
    setSelectedVariantType(row);
    setIsModalOpen(true);
  };

  const handleAddVariantType = () => {
    setSelectedVariantType(null); // Clear selected variantType
    setIsModalOpen(true);
  };

  const handleDeleteVariantType = async (variantTypeId) => {
    if (window.confirm("Are you sure you want to delete this variantType?")) {
      try {
        await variantTypeService.deleteVariantType(variantTypeId, "hard");
        toast.success("VariantType deleted successfully");
        queryClient.invalidateQueries({
          queryKey: [
            "variantTypes",
            pageIndex,
            pageSize,
            searchTerm,
            statusFilter,
            sortBy,
          ],
        });
      } catch (error) {
        console.error("Error deleting variantType:", error);
        toast.error("Failed to delete variantType. Please try again.");
      }
    }
  };

  // Mutation for creating/updating variantTypes
  const variantTypeMutation = useMutation({
    mutationFn: async (values) => {
      const variantTypeId = selectedVariantType ? selectedVariantType.id : null;
      if (variantTypeId) {
        return variantTypeService.updateVariantType(variantTypeId, values);
      }
      return variantTypeService.createVariantType(values);
    },
    onSuccess: () => {
      const action = selectedVariantType ? "updated" : "created";
      toast.success(`VariantType ${action} successfully`);
      setIsModalOpen(false);
      setSelectedVariantType(null);
      queryClient.invalidateQueries({
        queryKey: [
          "variantTypes",
          pageIndex,
          pageSize,
          searchTerm,
          statusFilter,
          sortBy,
        ],
      });
    },
    onError: (error) => {
      console.error("Error with variantType operation:", error);
      const action = selectedVariantType ? "updating" : "creating";
      toast.error(`Failed to ${action} variantType. Please try again.`);
    },
  });

  const onModalSubmit = async (values) => {
    try {
      const variantTypeData = {};
      if (values.name) variantTypeData.name = values.name;
      if (values.status) variantTypeData.status = values.status;
      if (values.description) variantTypeData.description = values.description;
      if (selectedVariantType) {
        variantTypeData.id = selectedVariantType.id; // Include id for updates
      }

      variantTypeMutation.mutate(variantTypeData);
    } catch (error) {
      console.error("Error in onModalSubmit:", error);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedVariantType(null); // Clear selected variantType when modal closes
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <div className="">
              <h1 className="text-3xl font-bold text-gray-900">VariantTypes</h1>
              <p className="mt-2 text-sm text-gray-600">
                Manage your product variantTypes and organize your inventory
              </p>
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
                onClick={handleAddVariantType}
                size="sm"
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
              >
                <PlusIcon className="h-4 w-4" />
                <span>Add VariantType</span>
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
                      d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                    />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">
                  Total VariantTypes
                </p>
                <p className="text-2xl font-bold text-gray-900">{totalRows}</p>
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
                  {data?.data?.filter((cat) => cat.status === "active")
                    ?.length || 0}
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
                  {data?.data?.filter((cat) => cat.status === "inactive")
                    ?.length || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          {/* Search and Filters */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
              <div className="flex-1 max-w-md">
                <SearchBar
                  onSearchClick={handleSearch}
                  placeholder="Search variantTypes..."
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
                <AppDataTable
                  rowIdKey="id"
                  columns={columns}
                  data={data?.data || []}
                  loading={isLoading || isFetching}
                  error={error}
                  onRowClick={handleRowClick}
                />
              </div>

              {/* Pagination */}
              {totalRows > 0 && (
                <div className="px-6 py-4 border-t border-gray-200">
                  <DataTablePagination
                    totalRows={totalRows}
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
                      No variantTypes found
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                      {searchTerm
                        ? `No variantTypes match "${searchTerm}". Try adjusting your search terms.`
                        : "Get started by creating your first variantType to manage your inventory."}
                    </p>
                    {!searchTerm && (
                      <Button
                        onClick={handleAddVariantType}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create VariantType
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
                Failed to load variantTypes
              </h3>
              <p className="text-gray-600 mb-6">
                {error.message ||
                  "There was an error loading the variantTypes. Please try again."}
              </p>
              <Button
                onClick={() =>
                  queryClient.invalidateQueries({
                    queryKey: [
                      "variantTypes",
                      pageIndex,
                      pageSize,
                      searchTerm,
                      statusFilter,
                      sortBy,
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

      {/* VariantType Form Modal */}
      <VariantTypeFormModal
        isOpen={isModalOpen}
        setIsOpen={handleModalClose}
        selectedVariantType={selectedVariantType}
        isSubmitting={variantTypeMutation.isPending}
        handleModalSubmit={onModalSubmit}
      />
    </div>
  );
};

export default VariantTypes;
