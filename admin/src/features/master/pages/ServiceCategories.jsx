import AppDataTable from "@/components/app-data-table";
import React, { useEffect, useState } from "react";
import Button from "@/components/Button/Button";
import {
  PlusIcon,
  Search,
  Filter,
  Download,
  MoreHorizontal,
  Trash2,
  Edit,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ViewIcon,
  View,
} from "lucide-react";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import serviceCategoryService from "@/services/serviceCategoryService";
import { ServiceCategoryFormModal } from "../components/ServiceCategoryForm/ServiceCategoryForm";
import { toast } from "react-toastify";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { FaTrashRestore } from "react-icons/fa";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

const ServiceCategories = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Delete and restore related states
  const [deletePopoverOpen, setDeletePopoverOpen] = useState(null);
  const [deleted, setDeleted] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [serviceCategoryToDelete, setServiceCategoryToDelete] = useState(null);
  const [deleteType, setDeleteType] = useState("soft");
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
  const [selectedServiceCategory, setSelectedServiceCategory] = useState(null);

  // Restore mutation
  const restoreMutation = useMutation({
    mutationFn: (serviceCategoryId) =>
      serviceCategoryService.restoreSubCategory(serviceCategoryId),
    onSuccess: () => {
      toast.success("Service category restored successfully");
      queryClient.invalidateQueries({
        queryKey: [
          "categories",
          pageIndex,
          pageSize,
          searchTerm,
          statusFilter,
          sortBy,
        ],
      });
    },
    onError: (error) => {
      console.error("Error restoring category:", error);
      toast.error("Failed to restore service category. Please try again.");
    },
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
            <ArrowUp className="h-4 w-4 text-primary" />
          ) : (
            <ArrowDown className="h-4 w-4 text-primary" />
          )
        ) : (
          <ArrowUpDown className="h-4 w-4 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
        )}
      </div>
    );
  };

  // Function definitions
  // Define handlers first
  const handleRestoreServiceCategory = async (serviceCategoryId) => {
    try {
      await restoreMutation.mutateAsync(serviceCategoryId);
    } catch (error) {
      console.error("Error in handleRestoreServiceCategory:", error);
    }
  };

  const handleDeleteServiceCategory = async (
    serviceCategoryId,
    deleteType = "soft"
  ) => {
    setServiceCategoryToDelete(serviceCategoryId);
    setDeleteType(deleteType);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await serviceCategoryService.deleteServiceCategory(
        serviceCategoryToDelete,
        deleteType
      );
      const successText =
        deleteType === "hard" ? "permanently deleted" : "deactivated";
      toast.success(`Service category ${successText} successfully`);
      queryClient.invalidateQueries({
        queryKey: [
          "categories",
          pageIndex,
          pageSize,
          searchTerm,
          statusFilter,
          sortBy,
        ],
      });
    } catch (error) {
      console.error("Error deleting category:", error);
      const actionText = deleteType === "hard" ? "delete" : "deactivate";
      toast.error(
        `Failed to ${actionText} service category. Please try again.`
      );
    }
  };

  // Table columns configuration
  const columns = React.useMemo(
    () => [
      {
        accessorKey: "name",
        header: () => (
          <SortableHeader field="name">Service Category Name</SortableHeader>
        ),
        size: 180,
        minSize: 180,
        meta: {
          className: "min-w-[180px]",
        },
        cell: ({ row }) => {
          const name = row.getValue("name");
          return (
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                {row.original.image?.url ? (
                  <img
                    src={row.original.image.url}
                    alt={row.original.image.altText || "Service Category"}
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
                <div className="text-sm text-muted-foreground">Service Category</div>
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
        header: () => (
          <SortableHeader field="createdAt">Created</SortableHeader>
        ),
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
          const currentStatus = row.original.status;
          console.log(
            currentStatus,
            row.original.markedForDeletion,
            row.original.deletionDate
          );
          // If marked for deletion or has deletionDate or status === 'deleted' show Restore
          if (
            row.original.markedForDeletion === true ||
            row.original.deletionDate ||
            currentStatus === "deleted"
          ) {
            return (
              <div className="flex items-center justify-end space-x-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedServiceCategory(row.original);
                    setIsModalOpen(true);
                  }}
                  className="text-muted-foreground hover:text-primary transition-colors p-1 rounded flex items-center gap-2"
                  title="View"
                >
                  <View className="h-4 w-4" />
                  <span className="text-sm">View</span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRestoreServiceCategory(row.original.id);
                    e.preventDefault(); // Prevent row click
                  }}
                  className="text-muted-foreground hover:text-primary transition-colors p-1 rounded flex items-center gap-2"
                  title="Restore"
                >
                  <FaTrashRestore className="h-4 w-4" />
                  <span className="text-sm">Restore</span>
                </button>
              </div>
            );
          }

          // Show edit and delete options only for non-deleted items
          return (
            <div className="flex items-center justify-end space-x-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedServiceCategory(row.original);
                  setIsModalOpen(true);
                }}
                className="text-muted-foreground hover:text-primary transition-colors p-1 rounded"
                title="Edit"
              >
                <Edit className="h-4 w-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteServiceCategory(row.original.id, "hard");
                }}
                className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                title="Delete Permanently"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        },
      },
    ],
    [
      handleRestoreServiceCategory,
      handleDeleteServiceCategory,
      setSelectedServiceCategory,
      setIsModalOpen,
    ]
  );

  // Query for fetching categories
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "categories",
      pageIndex,
      pageSize,
      searchTerm,
      statusFilter,
      sortBy,
      deleted,
    ],
    queryFn: async () => {
      // Convert 0-based pageIndex to 1-based for API
      const apiPage = pageIndex + 1;
      const data = await serviceCategoryService.getServiceCategory({
        page: apiPage,
        size: pageSize,
        searchTerm: searchTerm,
        status:
          statusFilter === "all"
            ? "all"
            : statusFilter === "deleted"
              ? ""
              : statusFilter,
        deleted: statusFilter === "deleted" ? "true" : "false",
        sortField: sortBy.field,
        sortOrder: sortBy.order,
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

  const refetchCategories = () => {
    queryClient.invalidateQueries({
      queryKey: [
        "service-categories",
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
    refetchCategories();
  };

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setPageIndex(0);
    refetchCategories();
  };

  const handleStatusFilterChange = (newStatus) => {
    setStatusFilter(newStatus);
    setPageIndex(0);
    refetchCategories();
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0);
    refetchCategories();
  };

  const handleRowClick = (row) => {
    // Prevent opening edit modal for deleted items
    const isDeleted =
      row.deleted || row.deletionDate || row.status === "deleted";
    if (!isDeleted) {
      setSelectedServiceCategory(row);
      setIsModalOpen(true);
    }
  };

  const handleAddServiceCategory = () => {
    setSelectedServiceCategory(null); // Clear selected service category
    setIsModalOpen(true);
  };

  const serviceCategoryMutation = useMutation({
    mutationFn: async (values) => {
      const serviceCategoryId = selectedServiceCategory
        ? selectedServiceCategory.id
        : null;
      if (serviceCategoryId) {
        return serviceCategoryService.updateServiceCategory(
          serviceCategoryId,
          values
        );
      }
      return serviceCategoryService.createServiceCategory(values);
    },
    onSuccess: () => {
      const action = selectedServiceCategory ? "updated" : "created";
      toast.success(`Service category ${action} successfully`);
      setIsModalOpen(false);
      setSelectedServiceCategory(null);
      queryClient.invalidateQueries({
        queryKey: [
          "categories",
          pageIndex,
          pageSize,
          searchTerm,
          statusFilter,
          sortBy,
        ],
      });
    },
    onError: (error) => {
      console.error("Error with service category operation:", error);
      const action = selectedServiceCategory ? "updating" : "creating";
      toast.error(`Failed to ${action} service category. Please try again.`);
    },
  });

  const onModalSubmit = async (values) => {
    try {
      const serviceCategoryData = {};
      if (values.name) serviceCategoryData.name = values.name;
      if (values.status) serviceCategoryData.status = values.status;
      if (values.image) serviceCategoryData.image = values.image;
      if (selectedServiceCategory) {
        serviceCategoryData.id = selectedServiceCategory.id;
      }
      serviceCategoryMutation.mutate(serviceCategoryData);
    } catch (error) {
      console.error("Error in onModalSubmit:", error);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedServiceCategory(null); // Clear selected service category when modal closes
  };

  return (
    <div className="min-h-screen bg-background dark:bg-background-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground dark:text-foreground-dark">
                Service Categories
              </h1>
              <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground dark:text-muted-foreground-dark">
                Manage your service categories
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
                onClick={handleAddServiceCategory}
                size="sm"
                className="flex items-center space-x-1 sm:space-x-2 bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm"
              >
                <PlusIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>Add Service Category</span>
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
                <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground-dark">
                  Total Service Categories
                </p>
                <p className="text-2xl font-bold text-foreground dark:text-foreground-dark">{totalRows}</p>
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
                <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground-dark">Active</p>
                <p className="text-2xl font-bold text-foreground dark:text-foreground-dark">
                  {data?.data?.filter((cat) => cat.status === "active")
                    ?.length || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl shadow-sm border border-border p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-gray-100 dark:bg-gray-800/50 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-gray-600 dark:text-gray-400"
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
                <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground-dark">Inactive</p>
                <p className="text-2xl font-bold text-foreground dark:text-foreground-dark">
                  {data?.data?.filter((cat) => cat.status === "inactive")
                    ?.length || 0}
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
                  placeholder="Search categories..."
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
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground dark:text-muted-foreground-dark">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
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
                <div className="min-w-[720px]">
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
                <div className="px-6 py-4 border-t border-border">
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
                    <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
                      <svg
                        className="w-12 h-12 text-muted-foreground dark:text-muted-foreground-dark"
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
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                      No service categories found
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
                      {searchTerm
                        ? `No service categories match "${searchTerm}". Try adjusting your search terms.`
                        : "Get started by creating your first service category to organize your products."}
                    </p>
                    {!searchTerm && (
                      <Button
                        onClick={handleAddServiceCategory}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create Service Category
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
                Failed to load service categories
              </h3>
              <p className="text-gray-600 mb-6">
                {error.message ||
                  "There was an error loading the service categories. Please try again."}
              </p>
              <Button
                onClick={() =>
                  queryClient.invalidateQueries({
                    queryKey: [
                      "categories",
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

      {/* Category Form Modal */}
      <ServiceCategoryFormModal
        isOpen={isModalOpen}
        setIsOpen={handleModalClose}
        selectedServiceCategory={selectedServiceCategory}
        handleModalSubmit={onModalSubmit}
        isLoading={serviceCategoryMutation.isPending}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setServiceCategoryToDelete(null);
        }}
        onConfirm={confirmDelete}
        message={
          deleteType === "hard"
            ? "Are you sure you want to permanently delete this service category? This action cannot be undone."
            : "Are you sure you want to deactivate this service category? You can reactivate it later."
        }
        actionLabel={
          deleteType === "hard" ? "Delete Permanently" : "Deactivate"
        }
      />
    </div>
  );
};

export default ServiceCategories;
