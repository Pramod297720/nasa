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
  View,
  EyeIcon,
} from "lucide-react";
import { FaTrashRestore } from "react-icons/fa";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import subCategoryService from "@/services/subCategoryService";
import { SubCategoryFormModal } from "../components/SubCategoryForm/SubCategoryForm";
import { toast } from "react-toastify";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const SubCategories = () => {
  const queryClient = useQueryClient();

  // State management
  const [totalRows, setTotalRows] = useState(0);
  const [pageIndex, setPageIndex] = useState(0); // 0-based for UI
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" is the default
  const [deleted, setDeleted] = useState(false);
  const [sortBy, setSortBy] = useState({
    field: "createdAt",
    order: "desc",
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSubCategory, setSelectedSubCategory] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [subCategoryToDelete, setSubCategoryToDelete] = useState(null);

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

  // Table columns configuration
  const columns = [
    {
      accessorKey: "name",
      header: () => (
        <SortableHeader field="name">Sub-Category Name</SortableHeader>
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
                  alt={row.original.image.altText || "Sub-Category"}
                  className="w-8 h-8 rounded-lg object-cover"
                  onError={(e) => {
                    e.target.src = "/assets/default.png";
                  }}
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-50 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 flex items-center justify-center">
                  <span className="text-xs font-medium text-purple-600 dark:text-purple-300">
                    {name?.charAt(0)?.toUpperCase() || "S"}
                  </span>
                </div>
              )}
            </div>
            <div>
              <div className="font-medium text-foreground">{name || "N/A"}</div>
              <div className="text-sm text-muted-foreground">Sub-Category</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "category",
      header: () => (
        <SortableHeader field="category.name">Parent Category</SortableHeader>
      ),
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const category = row.original.category;
        return (
          <div className="flex items-center space-x-2">
            {category?.image?.url ? (
              <img
                src={category.image.url}
                alt={category.image.altText || "Category"}
                className="w-6 h-6 rounded object-cover"
                onError={(e) => {
                  e.target.src = "/assets/default.png";
                }}
              />
            ) : (
              <div className="w-6 h-6 rounded bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 flex items-center justify-center">
                <span className="text-xs font-medium text-blue-600 dark:text-blue-300">
                  {category?.name?.charAt(0)?.toUpperCase() || "C"}
                </span>
              </div>
            )}
            <span className="text-sm text-foreground">
              {category?.name || "N/A"}
            </span>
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
        // If marked for deletion or has deletionDate or status === 'deleted' show Restore
        if (
          row.original.markedForDeletion === true ||
          row.original.deletionDate ||
          row.original.status === "deleted"
        ) {
          return (
            <div className="flex items-center justify-end space-x-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedSubCategory(row.original);
                  setIsModalOpen(true);
                }}
                className="text-gray-400 hover:text-blue-600 transition-colors p-1 rounded"
                title="Edit"
              >
                <div className="flex gap-2 items-center">
                  <EyeIcon className="h-4 w-4" />
                  <span className="">View</span>
                </div>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRestoreSubCategory(row.original.id);
                }}
                className="text-gray-400 hover:text-blue-600 transition-colors p-1 rounded"
                title="Restore"
              >
                <div className="flex gap-2 items-center">
                  <FaTrashRestore className="h-4 w-4" />
                  <span className="">Restore</span>
                </div>
              </button>
            </div>
          );
        }

        return (
          <div className="flex items-center justify-end space-x-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedSubCategory(row.original);
                setIsModalOpen(true);
              }}
              className="text-gray-400 hover:text-blue-600 transition-colors p-1 rounded"
              title="Edit"
            >
              <Edit className="h-4 w-4" />
            </button>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  onClick={(e) => e.stopPropagation()}
                  className="text-gray-400 hover:text-red-600 transition-colors p-1 rounded"
                  title="Delete Options"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-40 p-1">
                <div className="space-y-1">
                  {row.original.status === "active" && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(row.original.id);
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-orange-600 hover:bg-orange-50 rounded transition-colors"
                    >
                      Make Inactive
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(row.original.id);
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    Delete Permanently
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        );
      },
    },
  ];

  // Query for fetching sub-categories
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "subcategories",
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
      const data = await subCategoryService.getSubCategories({
        page: apiPage,
        size: pageSize,
        searchTerm: searchTerm,
        status:
          statusFilter === "deleted"
            ? "all"
            : statusFilter === "all"
              ? "all"
              : statusFilter,
        sortField: sortBy.field,
        sortOrder: sortBy.order,
        deleted: statusFilter === "deleted" ? "true" : "false",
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
    setDeleted(newStatus === "deleted");
    setPageIndex(0);
    // Force a refetch with the new status
    queryClient.invalidateQueries({
      queryKey: ["subcategories"],
    });
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0);
  };

  const handleRestoreSubCategory = async (subCategoryId) => {
    if (window.confirm("Are you sure you want to restore this sub-category?")) {
      try {
        await subCategoryService.restoreSubCategory(subCategoryId);
        toast.success("Sub-category restored successfully");
        queryClient.invalidateQueries({
          queryKey: ["subcategories"],
        });
      } catch (error) {
        console.error("Error restoring sub-category:", error);
        toast.error("Failed to restore sub-category. Please try again.");
      }
    }
  };

  const handleRowClick = (row) => {
    setSelectedSubCategory(row);
    setIsModalOpen(true);
  };

  const handleAddSubCategory = () => {
    setSelectedSubCategory(null); // Clear selected sub-category
    setIsModalOpen(true);
  };

  const handleDelete = (id) => {
    setSubCategoryToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmSoftDelete = async () => {
    if (!subCategoryToDelete) return;
    try {
      await subCategoryService.deleteSubCategory(subCategoryToDelete, "soft");
      toast.success("Sub-category deactivated successfully");
      queryClient.invalidateQueries({
        queryKey: ["subcategories"],
      });
    } catch (error) {
      console.error("Error deactivating sub-category:", error);
      toast.error("Failed to deactivate sub-category. Please try again.");
    } finally {
      setIsDeleteModalOpen(false);
      setSubCategoryToDelete(null);
    }
  };

  const handleConfirmHardDelete = async () => {
    if (!subCategoryToDelete) return;
    try {
      await subCategoryService.deleteSubCategory(subCategoryToDelete, "hard");
      toast.success("Sub-category permanently deleted successfully");
      queryClient.invalidateQueries({
        queryKey: ["subcategories"],
      });
    } catch (error) {
      console.error("Error deleting sub-category:", error);
      toast.error("Failed to delete sub-category. Please try again.");
    } finally {
      setIsDeleteModalOpen(false);
      setSubCategoryToDelete(null);
    }
  };

  // Mutation for creating/updating sub-categories
  const subCategoryMutation = useMutation({
    mutationFn: async (values) => {
      console.log("Selected subcategory: ", selectedSubCategory);

      const subCategoryId = selectedSubCategory ? selectedSubCategory.id : null;
      if (subCategoryId) {
        return subCategoryService.updateSubCategory(subCategoryId, values);
      }
      return subCategoryService.createSubCategory(values);
    },
    onSuccess: () => {
      const action = selectedSubCategory ? "updated" : "created";
      toast.success(`Sub-category ${action} successfully`);
      setIsModalOpen(false);
      setSelectedSubCategory(null);
      queryClient.invalidateQueries({
        queryKey: ["subcategories"],
      });
    },
    onError: (error) => {
      console.error("Error with sub-category operation:", error);
      const action = selectedSubCategory ? "updating" : "creating";
      toast.error(`Failed to ${action} sub-category. Please try again.`);
    },
  });

  const onModalSubmit = async (values) => {
    try {
      const subCategoryData = {};
      if (values.name) subCategoryData.name = values.name;
      if (values.status) subCategoryData.status = values.status;
      if (values.categoryId) subCategoryData.categoryId = values.categoryId;
      if (values.image) subCategoryData.image = values.image;
      if (selectedSubCategory) {
        subCategoryData.id = selectedSubCategory.id;
      }
      subCategoryMutation.mutate(subCategoryData);
    } catch (error) {
      console.error("Error in onModalSubmit:", error);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedSubCategory(null); // Clear selected sub-category when modal closes
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Sub-Categories
              </h1>
              <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground">
                Manage your product sub-categories and organize your inventory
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
                onClick={handleAddSubCategory}
                size="sm"
                className="flex items-center space-x-1 sm:space-x-2 bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm"
              >
                <PlusIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>Add Sub-Category</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-card rounded-xl shadow-sm border border-border p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-purple-600 dark:text-purple-400"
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
                  Total Sub-Categories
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
                  placeholder="Search sub-categories..."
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
                <div className="min-w-[900px]">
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
                      No sub-categories found
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                      {searchTerm
                        ? `No sub-categories match "${searchTerm}". Try adjusting your search terms.`
                        : "Get started by creating your first sub-category to organize your products."}
                    </p>
                    {!searchTerm && (
                      <Button
                        onClick={handleAddSubCategory}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create Sub-Category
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
                Failed to load sub-categories
              </h3>
              <p className="text-gray-600 mb-6">
                {error.message ||
                  "There was an error loading the sub-categories. Please try again."}
              </p>
              <Button
                onClick={() =>
                  queryClient.invalidateQueries({
                    queryKey: [
                      "subcategories",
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

      {/* Sub-Category Form Modal */}
      <SubCategoryFormModal
        isOpen={isModalOpen}
        setIsOpen={handleModalClose}
        selectedSubCategory={selectedSubCategory}
        handleModalSubmit={onModalSubmit}
        handleRestoreSubCategory={handleRestoreSubCategory}
        isLoading={subCategoryMutation.isPending}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setSubCategoryToDelete(null);
        }}
        onConfirm={handleConfirmHardDelete}
        itemType="sub-category"
      />
    </div>
  );
};

export default SubCategories;
