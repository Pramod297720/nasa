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
  View,
  EyeIcon,
} from "lucide-react";
import { FaTrashRestore } from "react-icons/fa";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import categoryService from "@/services/categoryService";
import { CategoryFormModal } from "../components/CategoryForm/CategoryForm";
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
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

const Categories = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // State management
  const [totalRows, setTotalRows] = useState(0);

  const [pageIndex, setPageIndex] = useState(0); // 0-based for UI
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" is the default
  const [sortBy, setSortBy] = useState({
    field: "listingOrder",
    order: "asc",
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [deleted, setDeleted] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);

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
      accessorKey: "listingOrder",
      header: () => (
        <SortableHeader field="listingOrder">Listing Order</SortableHeader>
      ),
      width: 180,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const listingOrder = row.getValue("listingOrder");
        return (
          <div className="text-sm text-foreground text-center">
            {listingOrder !== undefined && listingOrder !== null
              ? listingOrder
              : "-"}
          </div>
        );
      },
    },
    {
      accessorKey: "order",
      header: () => (
        <SortableHeader field="order">Home Page Order</SortableHeader>
      ),
      width: 180,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const order = row.getValue("order");
        return (
          <div className="text-sm text-foreground text-center">
            {order !== undefined && order !== null ? order : "-"}
          </div>
        );
      },
    },
    {
      accessorKey: "name",
      header: () => <SortableHeader field="name">Category Name</SortableHeader>,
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
                  alt={row.original.image.altText || "Category"}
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
              <div className="text-sm text-muted-foreground">Category</div>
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
                  isActive ? "bg-green-500 dark:bg-green-400" : "bg-gray-500 dark:bg-gray-400"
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
        // If category is marked for deletion or has deletionDate, show only restore button
        if (
          row.original.markedForDeletion === true ||
          row.original.deletionDate
        ) {
          return (
            <div className="flex items-center justify-start space-x-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedCategory(row.original);
                  setIsModalOpen(true);
                }}
                className="text-muted-foreground hover:text-primary transition-colors p-1 rounded"
                title="View"
              >
                <div className="flex gap-2 items-center">
                  <EyeIcon className="h-4 w-4" />
                  <span>View</span>
                </div>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRestoreCategory(row.original.id);
                }}
                className="text-muted-foreground hover:text-primary transition-colors p-1 rounded"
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

        // For non-deleted categories, show edit and delete options
        return (
          <div className="flex items-center justify-end space-x-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedCategory(row.original);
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
                  className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                  title="Delete options"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-48 p-0" align="end">
                <div className="py-1">
                  {row.original.status !== "inactive" && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCategory(row.original.id, "soft");
                      }}
                      className="flex items-center w-full px-4 py-2 text-sm text-orange-600 hover:bg-orange-50 transition-colors"
                    >
                      <span className="w-2 h-2 bg-orange-400 rounded-full mr-3"></span>
                      Make Inactive
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCategory(row.original.id, "hard");
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <span className="w-2 h-2 bg-red-400 rounded-full mr-3"></span>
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
      return await categoryService.getCategories({
        page: apiPage,
        size: pageSize,
        searchTerm: searchTerm,
        status: statusFilter === "all" ? "all" : statusFilter,
        sortField: sortBy.field,
        sortOrder: sortBy.order,
        deleted: deleted ? "true" : "false",
      });
    },
    retry: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Update totalRows when data changes
  useEffect(() => {
    if (data?.pagination) {
      setTotalRows(data.pagination.totalRecords || 0);
    }
  }, [data]);

  // Pagination handlers: update state only, let useQuery refetch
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
      queryKey: ["categories"],
    });
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0);
  };

  const handleRowClick = (row) => {
    setSelectedCategory(row);
    setIsModalOpen(true);
  };

  const handleAddCategory = () => {
    setSelectedCategory(null); // Clear selected category
    setIsModalOpen(true);
  };

  const handleDeleteCategory = async (categoryId, deleteType = "soft") => {
    if (deleteType === "hard") {
      // Open modal for hard delete
      setCategoryToDelete(categoryId);
      setIsDeleteModalOpen(true);
      return;
    }

    // Soft delete - use simple confirmation
    const confirmMessage =
      "Are you sure you want to make this category inactive?";

    if (window.confirm(confirmMessage)) {
      try {
        await categoryService.deleteCategory(categoryId, deleteType);
        toast.success("Category made inactive successfully");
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
        toast.error("Failed to make category inactive. Please try again.");
      }
    }
  };

  const handleConfirmHardDelete = async () => {
    if (!categoryToDelete) return;

    try {
      await categoryService.deleteCategory(categoryToDelete, "hard");
      toast.success("Category deleted permanently");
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
      setCategoryToDelete(null);
    } catch (error) {
      console.error("Error deleting category:", error);
      toast.error("Failed to delete category permanently. Please try again.");
    }
  };

  const handleRestoreCategory = async (categoryId) => {
    if (window.confirm("Are you sure you want to restore this category?")) {
      try {
        await categoryService.restoreCategory(categoryId);
        toast.success("Category restored successfully");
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
        setIsModalOpen(false);
        setSelectedCategory(null);
      } catch (error) {
        console.error("Error restoring category:", error);
        toast.error("Failed to restore category. Please try again.");
      }
    }
  };

  // Mutation for creating/updating categories
  const categoryMutation = useMutation({
    mutationFn: async (values) => {
      const categoryId = selectedCategory ? selectedCategory.id : null;
      if (categoryId) {
        return categoryService.updateCategory(categoryId, values);
      }
      return categoryService.createCategory(values);
    },
    onSuccess: async () => {
      try {
        const action = selectedCategory ? "updated" : "created";
        toast.success(`Category ${action} successfully`);

        // Wait for query invalidation to complete before clearing form
        await queryClient.invalidateQueries({
          queryKey: [
            "categories",
            pageIndex,
            pageSize,
            searchTerm,
            statusFilter,
            sortBy,
          ],
        });

        // Only clear the form after query invalidation is complete
        setIsModalOpen(false);
        setSelectedCategory(null);
      } catch (error) {
        console.error("Error during post-success operations:", error);
        // Even if query invalidation fails, still close the modal
        setIsModalOpen(false);
        setSelectedCategory(null);
      }
    },
    onError: (error) => {
      console.error("Error with category operation:", error);
      const action = selectedCategory ? "updating" : "creating";
      toast.error(`Failed to ${action} category. Please try again.`);
      // Don't clear the form on error - keep user data
    },
  });

  const onModalSubmit = async (values) => {
    try {
      const categoryData = {};
      if (values.name) categoryData.name = values.name;
      if (values.status) categoryData.status = values.status;
      if (values.image) categoryData.image = values.image;
      if (values.backgroundColor)
        categoryData.backgroundColor = values.backgroundColor;
      if (selectedCategory) {
        categoryData.id = selectedCategory.id;
      }
      if (values.order) {
        categoryData.order = values.order;
      }
      if (values.listingOrder) {
        categoryData.listingOrder = values.listingOrder;
      }
      categoryMutation.mutate(categoryData);
    } catch (error) {
      console.error("Error in onModalSubmit:", error);
    }
  };

  const handleModalClose = () => {
    // Don't close modal if submission is in progress
    if (categoryMutation.isPending) {
      return;
    }
    setIsModalOpen(false);
    setSelectedCategory(null); // Clear selected category when modal closes
  };

  return (
    <div className="min-h-screen bg-background dark:bg-background-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground dark:text-foreground-dark">
                Categories
              </h1>
              <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground dark:text-muted-foreground-dark">
                Manage your product categories and organize your inventory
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
                onClick={handleAddCategory}
                size="sm"
                className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm"
              >
                <PlusIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>Add Category</span>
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
                  Total Categories
                </p>
                <p className="text-2xl font-bold text-foreground dark:text-foreground-dark">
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
                <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground-dark">Active</p>
                <p className="text-2xl font-bold text-foreground dark:text-foreground-dark">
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
                    className="w-4 h-4 text-muted-foreground dark:text-muted-foreground-dark"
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
                    <SelectItem value="all">All</SelectItem>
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
                    <h3 className="text-lg font-semibold text-foreground dark:text-foreground-dark mb-2">
                      No categories found
                    </h3>
                    <p className="text-muted-foreground dark:text-muted-foreground-dark mb-6 max-w-md mx-auto">
                      {searchTerm
                        ? `No categories match "${searchTerm}". Try adjusting your search terms.`
                        : "Get started by creating your first category to organize your products."}
                    </p>
                    {!searchTerm && (
                      <Button
                        onClick={handleAddCategory}
                      >
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create Category
                      </Button>
                    )}
                  </div>
                )}
            </>
          )}

          {/* Error State */}
          {error && (
            <div className="text-center py-16 px-6">
              <div className="mx-auto w-24 h-24 bg-destructive/10 rounded-full flex items-center justify-center mb-6">
                <svg
                  className="w-12 h-12 text-destructive"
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
              <h3 className="text-lg font-semibold text-foreground dark:text-foreground-dark mb-2">
                Failed to load categories
              </h3>
              <p className="text-muted-foreground dark:text-muted-foreground-dark mb-6">
                {error.message ||
                  "There was an error loading the categories. Please try again."}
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
      <CategoryFormModal
        isOpen={isModalOpen}
        setIsOpen={handleModalClose}
        selectedCategory={selectedCategory}
        handleModalSubmit={onModalSubmit}
        handleRestoreCategory={handleRestoreCategory}
        isLoading={categoryMutation.isPending}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setCategoryToDelete(null);
        }}
        onConfirm={handleConfirmHardDelete}
        itemName="category"
      />
    </div>
  );
};

export default Categories;
