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
import uomService from "@/services/uomService";
import { toast } from "react-toastify";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover } from "antd";
import UomFormModal from "../components/Uom/UomFormModal";
import { FaTrashRestore } from "react-icons/fa";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

const Uoms = () => {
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
  const [selectedUom, setSelectedUom] = useState(null);
  const [deletePopoverOpen, setDeletePopoverOpen] = useState(null); // Track which row's popover is open
  const [deleted, setDeleted] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [uomToDelete, setUomToDelete] = useState(null);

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

  // Table columns configuration
  const columns = [
    {
      accessorKey: "name",
      header: () => <SortableHeader field="name">UOM</SortableHeader>,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const name = row.getValue("name");
        return (
          <div className="flex items-center space-x-3">
            <div>
              <div className="font-medium text-foreground">{name || "N/A"}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "code",
      header: () => <SortableHeader field="code">Code</SortableHeader>,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const code = row.getValue("code");
        return (
          <div className="flex items-center space-x-3">
            <div>
              <div className="font-medium text-foreground">{code || "N/A"}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "symbol",
      header: () => <SortableHeader field="symbol">Symbol</SortableHeader>,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const symbol = row.getValue("symbol");
        return (
          <div className="flex items-center space-x-3">
            <div>
              <div className="font-medium text-foreground">{symbol || "N/A"}</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "uomType",
      header: () => <SortableHeader field="uomType">Type</SortableHeader>,
      size: 180,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const uomType = row.getValue("uomType");
        return (
          <div className="flex items-center space-x-3">
            <div>
              <div className="font-medium text-foreground">
                {uomType || "N/A"}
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
                  isActive ? "bg-green-500" : "bg-gray-400"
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
        const currentStatus = row.original.status;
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
                  handleRestoreUom(row.original.id);
                }}
                className="text-muted-foreground hover:text-blue-600 transition-colors p-1 rounded"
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
                setSelectedUom(row.original);
                setIsModalOpen(true);
              }}
              className="text-gray-400 hover:text-blue-600 transition-colors p-1 rounded"
              title="Edit"
            >
              <Edit className="h-4 w-4" />
            </button>
            <Popover
              content={
                <div className="p-2 space-y-2">
                  <div className="font-medium text-foreground mb-3">
                    Choose delete action:
                  </div>
                  {currentStatus === "active" && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteUom(row.original.id, "soft");
                      }}
                      className="w-full px-3 py-2 text-left text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded-md border border-orange-200 dark:border-orange-800 transition-colors"
                    >
                      <div className="font-medium">Make Inactive</div>
                      <div className="text-xs text-muted-foreground">
                        UOM will be hidden but can be restored
                      </div>
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteUom(row.original.id, "hard");
                    }}
                    className="w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md border border-red-200 dark:border-red-800 transition-colors"
                  >
                    <div className="font-medium">Delete Permanently</div>
                    <div className="text-xs text-muted-foreground">
                      UOM will be permanently removed
                    </div>
                  </button>
                </div>
              }
              title="Delete UOM"
              trigger="click"
              open={deletePopoverOpen === row.original.id}
              onOpenChange={(open) =>
                setDeletePopoverOpen(open ? row.original.id : null)
              }
              placement="topRight"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDeletePopoverOpen(row.original.id);
                }}
                className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </Popover>
          </div>
        );
      },
    },
  ];

  // Query for fetching uoms
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "uoms",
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
      // Handle deleted status separately from other status filters
      const data = await uomService.getUoms({
        page: apiPage,
        size: pageSize,
        search: searchTerm,
        status:
          statusFilter === "deleted"
            ? "all"
            : statusFilter === "all"
              ? "all"
              : statusFilter, // Don't pass deleted as status
        sortBy: sortBy.field,
        sortOrder: sortBy.order,
        deleted: statusFilter === "deleted" ? "true" : "false", // Pass deleted=true when status is "deleted"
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

  const refetchUoms = () => {
    queryClient.invalidateQueries({
      queryKey: [
        "uoms",
        pageIndex,
        pageSize,
        searchTerm,
        statusFilter,
        sortBy,
        deleted,
      ],
    });
  };
  const handlePageChange = (newPageIndex) => {
    setPageIndex(newPageIndex);
    refetchUoms();
  };

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setPageIndex(0);
    refetchUoms();
  };

  const handleStatusFilterChange = (newStatus) => {
    // Update both status filter and deleted flag
    setStatusFilter(newStatus);
    setDeleted(newStatus === "deleted"); // This sets deleted=true only when status is "deleted"
    setPageIndex(0);
    // Force a refetch with the new status
    queryClient.invalidateQueries({
      queryKey: ["uoms"],
    });
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0);
    refetchUoms();
  };

  const handleRowClick = (row) => {
    setSelectedUom(row);
    setIsModalOpen(true);
  };

  const handleAddUom = () => {
    setSelectedUom(null); // Clear selected uom
    setIsModalOpen(true);
  };

  const handleDeleteUom = async (uomId, deleteType = "soft") => {
    if (deleteType === "hard") {
      // Open modal for hard delete
      setUomToDelete(uomId);
      setIsDeleteModalOpen(true);
      setDeletePopoverOpen(null);
      return;
    }

    // Soft delete - use simple confirmation
    const confirmMessage = "Are you sure you want to make this UOM inactive?";
    if (window.confirm(confirmMessage)) {
      try {
        await uomService.deleteUom(uomId, deleteType);
        toast.success("UOM made inactive successfully");
        queryClient.invalidateQueries({
          queryKey: ["uoms"],
        });
        refetchUoms();
      } catch (error) {
        console.error("Error deleting UOM:", error);
        toast.error("Failed to make UOM inactive. Please try again.");
      }
    }
  };

  const handleConfirmHardDelete = async () => {
    if (!uomToDelete) return;

    try {
      await uomService.deleteUom(uomToDelete, "hard");
      toast.success("UOM deleted permanently");
      queryClient.invalidateQueries({
        queryKey: ["uoms"],
      });
      refetchUoms();
      setUomToDelete(null);
      setIsDeleteModalOpen(false);
    } catch (error) {
      console.error("Error deleting UOM:", error);
      toast.error("Failed to delete UOM permanently. Please try again.");
    }
  };

  const handleRestoreUom = async (uomId) => {
    if (window.confirm("Are you sure you want to restore this uom?")) {
      try {
        await uomService.restoreUom(uomId);
        toast.success("UOM restored successfully");
        queryClient.invalidateQueries({
          queryKey: [
            "uoms",
            pageIndex,
            pageSize,
            searchTerm,
            statusFilter,
            sortBy,
            deleted,
          ],
        });
        refetchUoms();
      } catch (error) {
        console.error("Error restoring uom:", error);
        toast.error("Failed to restore uom. Please try again.");
      }
    }
  };

  // Mutation for creating/updating uoms
  const uomMutation = useMutation({
    mutationFn: async ({ values, action }) => {
      if (action === 'update') {
        return uomService.updateUom(values.id, values);
      }
      return uomService.createUoms(values);
    },
    onSuccess: (data, variables) => {
      const action = variables.action === 'update' ? 'updated' : 'created';
      toast.success(`Uom ${action} successfully`);
      setIsModalOpen(false);
      setSelectedUom(null);

      // Invalidate all UOM-related queries
      queryClient.invalidateQueries({
        queryKey: ["uoms"],
      });

      // Also refetch current page
      refetchUoms();
    },
    onError: (error) => {
      console.error("Error with uom operation:", error);
      const action = selectedUom ? "updating" : "creating";
      toast.error(`Failed to ${action} uom. Please try again.`);
    },
  });

  const onModalSubmit = async (values) => {
    try {
      const uomData = {};
      if (values.name) uomData.name = values.name;
      if (values.status) uomData.status = values.status;
      if (values.code) uomData.code = values.code;
      if (values.symbol) uomData.symbol = values.symbol;
      if (values.uomType) uomData.uomType = values.uomType;
      if (selectedUom) {
        uomData.id = selectedUom.id; // Include id for updates
      }

      uomMutation.mutate(uomData);
    } catch (error) {
      console.error("Error in onModalSubmit:", error);
    }
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedUom(null); // Clear selected uom when modal closes
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Units of Measure
              </h1>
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
              onClick={handleAddUom}
              size="sm"
              className="flex items-center space-x-1 sm:space-x-2 bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm"
            >
              <PlusIcon className="h-3 w-3 sm:h-4 sm:w-4" />
              <span>Add Uom</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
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
                Total UOMs
              </p>
              <p className="text-2xl font-bold text-foreground">{totalRows}</p>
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
                {data?.data?.filter((uom) => uom.status === "active")?.length ||
                  0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl shadow-sm border border-border p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-yellow-600 dark:text-yellow-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-muted-foreground">Inactive</p>
              <p className="text-2xl font-bold text-foreground">
                {data?.data?.filter((uom) => uom.status === "inactive")?.length ||
                  0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-card rounded-xl shadow-sm border border-border p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-red-600 dark:text-red-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-muted-foreground">Deleted</p>
              <p className="text-2xl font-bold text-foreground">
                {data?.data?.filter((uom) => uom.markedForDeletion)?.length ||
                  0}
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
                placeholder="Search uoms..."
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
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span>Updating...</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Table Content */}
        <div className="w-full overflow-x-auto">
          <UomFormModal
            isOpen={isModalOpen}
            setIsOpen={setIsModalOpen}
            selectedUom={selectedUom}
            handleModalSubmit={(values, action) => {
              uomMutation.mutate(values, {
                onSuccess: () => {
                  setIsModalOpen(false);
                  setSelectedUom(null);
                },
                onError: (error) => {
                  console.error('Error saving UOM:', error);
                  toast.error(error.response?.data?.message || 'Failed to save UOM');
                }
              });
            }}
            isSubmitting={uomMutation.isPending}
            handleRestoreUom={handleRestoreUom}
          />
          <AppDataTable
            rowIdKey="id"
            columns={columns}
            data={data?.data || []}
            loading={isLoading || isFetching}
            error={error}
            onRowClick={handleRowClick}
            className="min-w-full"
          />

          {/* Pagination */}
          <div className="border-t border-border p-4">
            <DataTablePagination
              totalRows={totalRows}
              pageIndex={pageIndex}
              pageSize={pageSize}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
            />
          </div>
        </div>
      </div>
    </div>

    {/* Empty State */}
    {!isLoading &&
      !isFetching &&
      (!data?.data || data.data.length === 0) && (
        <div className="text-center py-16 px-6">
          <div className="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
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
          <h3 className="text-lg font-semibold text-foreground mb-2">
            No uoms found
          </h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            {searchTerm
              ? `No uoms match "${searchTerm}". Try adjusting your search terms.`
              : "Get started by creating your first uom to manage your inventory."}
          </p>
          {!searchTerm && (
            <Button
              onClick={handleAddUom}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Create Uom
            </Button>
          )}
        </div>
      )}

    {/* Error State */}
    {error && (
      <div className="text-center py-16 px-6">
        <div className="mx-auto w-24 h-24 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-6">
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
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Failed to load uoms
        </h3>
        <p className="text-muted-foreground mb-6">
          {error.message || "There was an error loading the uoms. Please try again."}
        </p>
        <Button
          onClick={() =>
            queryClient.invalidateQueries({
              queryKey: ["uoms", pageIndex, pageSize, searchTerm, statusFilter, sortBy],
            })
          }
          variant="outline"
        >
          Try Again
        </Button>
      </div>
    )}
  </div>
);
};

export default Uoms;
