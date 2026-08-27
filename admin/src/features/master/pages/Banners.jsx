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

import bannerService from "@/services/bannerService";
import BannerFormModal from "../components/Banner/BannerFormModal";
import { FaTrashRestore } from "react-icons/fa";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

const Banners = () => {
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
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [deleted, setDeleted] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [bannerToDelete, setBannerToDelete] = useState(null);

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

  // Banner Table Columns Configuration
  const columns = [
    {
      accessorKey: "title",
      header: () => <SortableHeader field="title">Title</SortableHeader>,
      size: 220,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const title = row.getValue("title");

        return (
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              {row.original.image?.url ? (
                <img
                  src={row.original.image.url}
                  alt={row.original.image.altText || "Banner"}
                  className="w-10 h-10 rounded-lg object-cover"
                  onError={(e) => {
                    e.target.src = "/assets/default-banner.png";
                  }}
                />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-50 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 flex items-center justify-center">
                  <span className="text-xs font-medium text-indigo-600 dark:text-indigo-300">
                    {title?.charAt(0)?.toUpperCase() || "B"}
                  </span>
                </div>
              )}
            </div>

            <div>
              <div className="font-medium text-foreground">
                {title || "Untitled Banner"}
              </div>
            </div>
          </div>
        );
      },
    },

    {
      accessorKey: "buttonLink",
      header: () => (
        <SortableHeader field="buttonLink">Button Link</SortableHeader>
      ),
      size: 220,
      minSize: 180,
      meta: {
        className: "min-w-[180px]",
      },
      cell: ({ row }) => {
        const link = row.getValue("buttonLink");

        return (
          <div className="text-sm text-muted-foreground truncate max-w-[200px]">
            {link || "N/A"}
          </div>
        );
      },
    },

    {
      accessorKey: "position",
      header: () => <SortableHeader field="position">Position</SortableHeader>,
      size: 150,
      minSize: 120,
      cell: ({ row }) => {
        return (
          <div className="text-sm font-medium">
            {row.getValue("position") ?? "N/A"}
          </div>
        );
      },
    },

    {
      accessorKey: "clickCount",
      header: () => <SortableHeader field="clickCount">Clicks</SortableHeader>,
      size: 120,
      minSize: 100,
      cell: ({ row }) => {
        return (
          <div className="font-medium text-foreground">
            {row.getValue("clickCount") ?? 0}
          </div>
        );
      },
    },

    {
      accessorKey: "isActive",
      header: () => <SortableHeader field="isActive">Status</SortableHeader>,
      size: 150,
      minSize: 120,
      cell: ({ row }) => {
        const isActive = row.getValue("isActive");
        console.log("Banner Status:", isActive);
        const status = isActive ? "active" : "inactive";

        return (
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
            />
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        );
      },
    },

    {
      accessorKey: "createdAt",
      header: () => <SortableHeader field="createdAt">Created</SortableHeader>,
      size: 160,
      minSize: 140,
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
      size: 140,
      minSize: 120,
      cell: ({ row }) => {
        return (
          <div className="flex items-center gap-2">
            {/* Edit */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedBanner(row.original);
                setIsModalOpen(true);
              }}
              className="text-muted-foreground hover:text-blue-600 transition-colors p-1 rounded"
              title="Edit Banner"
            >
              <Edit className="h-4 w-4" />
            </button>

            {/* Delete */}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  onClick={(e) => e.stopPropagation()}
                  className="text-muted-foreground hover:text-red-600 transition-colors p-1 rounded"
                  title="Delete Banner"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </PopoverTrigger>

              <PopoverContent className="w-48 p-0" align="end">
                <div className="py-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteBanner(row.original.id);
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <span className="w-2 h-2 bg-red-400 rounded-full mr-3" />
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

  // Query for fetching Banners
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "banners",
      pageIndex,
      pageSize,
      searchTerm,
      statusFilter,
      sortBy,
      deleted,
    ],
    queryFn: async () => {
      const apiPage = pageIndex + 1;

      return await bannerService.getBanners({
        page: apiPage,
        size: pageSize,
        searchTerm,
        status: statusFilter === "all" ? "" : statusFilter,
        sortField: sortBy.field,
        sortOrder: sortBy.order,
        deleted: deleted ? "true" : "false",
      });
    },
    retry: 1,
    staleTime: 5 * 60 * 1000,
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
      queryKey: ["banners"],
    });
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0);
  };

  const handleRowClick = (row) => {
    setSelectedBanner(row);
    setIsModalOpen(true);
  };

  const handleAddBanner = () => {
    setSelectedBanner(null);
    setIsModalOpen(true);
  };

  const handleDeleteBanner = (bannerId) => {
    setBannerToDelete(bannerId);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmHardDelete = async () => {
    if (!bannerToDelete) return;

    try {
      await bannerService.deleteBanner(bannerToDelete);

      toast.success("Banner deleted successfully");

      queryClient.invalidateQueries({
        queryKey: ["banners"],
      });

      setBannerToDelete(null);
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete banner");
    }
  };

  // Mutation for creating/updating banners
  const bannerMutation = useMutation({
    mutationFn: async (values) => {
      const bannerId = selectedBanner?.id;

      if (bannerId) {
        return bannerService.updateBanner(bannerId, values);
      }

      return bannerService.createBanner(values);
    },

    onSuccess: async () => {
      toast.success(
        selectedBanner
          ? "Banner updated successfully"
          : "Banner created successfully",
      );

      await queryClient.invalidateQueries({
        queryKey: ["banners"],
      });

      setIsModalOpen(false);
      setSelectedBanner(null);
    },

    onError: (error) => {
      console.error(error);

      toast.error(
        selectedBanner ? "Failed to update banner" : "Failed to create banner",
      );
    },
  });

  const onModalSubmit = async (values) => {
    const bannerData = {
      title: values.title,
      subtitle: values.subtitle,
      description: values.description,
      desktopImage: values.desktopImage,
      mobileImage: values.mobileImage,
      buttonText: values.buttonText,
      buttonLink: values.buttonLink,
      position: values.position,
      displayOrder: values.displayOrder,
      isActive: values.isActive,
      startDate: values.startDate,
      endDate: values.endDate,
    };

    bannerMutation.mutate(bannerData);
  };

  const handleModalClose = () => {
    if (bannerMutation.isPending) return;

    setIsModalOpen(false);
    setSelectedBanner(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Banners
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Manage homepage, category, and promotional banners
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Export
              </Button>

              <Button
                onClick={handleAddBanner}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 flex items-center gap-2"
              >
                <PlusIcon className="h-4 w-4" />
                Add Banner
              </Button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-card rounded-xl border p-6">
            <p className="text-sm text-muted-foreground">Total Banners</p>
            <p className="text-2xl font-bold">{totalRows}</p>
          </div>

          <div className="bg-card rounded-xl border p-6">
            <p className="text-sm text-muted-foreground">Active</p>
            <p className="text-2xl font-bold">
              {data?.data?.filter((banner) => banner.isActive)?.length || 0}
            </p>
          </div>

          <div className="bg-card rounded-xl border p-6">
            <p className="text-sm text-muted-foreground">Total Views</p>
            <p className="text-2xl font-bold">
              {data?.data?.reduce(
                (sum, banner) => sum + (banner.viewCount || 0),
                0,
              ) || 0}
            </p>
          </div>

          <div className="bg-card rounded-xl border p-6">
            <p className="text-sm text-muted-foreground">Total Clicks</p>
            <p className="text-2xl font-bold">
              {data?.data?.reduce(
                (sum, banner) => sum + (banner.clickCount || 0),
                0,
              ) || 0}
            </p>
          </div>
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border">
          <div className="p-6 border-b">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="max-w-md w-full">
                <SearchBar
                  onSearchClick={handleSearch}
                  placeholder="Search banners..."
                  defaultValue={searchTerm}
                />
              </div>

              <div className="flex items-center gap-3">
                <Select
                  value={statusFilter}
                  onValueChange={handleStatusFilterChange}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>

                {isFetching && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" />
                    Updating...
                  </div>
                )}
              </div>
            </div>
          </div>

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

              <div className="px-6 py-4 border-t">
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

              {!isLoading &&
                !isFetching &&
                (!data?.data || data.data.length === 0) && (
                  <div className="text-center py-16">
                    <h3 className="text-lg font-semibold mb-2">
                      No banners found
                    </h3>

                    <p className="text-muted-foreground mb-6">
                      {searchTerm
                        ? `No banners match "${searchTerm}"`
                        : "Create your first banner to get started"}
                    </p>

                    {!searchTerm && (
                      <Button
                        onClick={handleAddBanner}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <PlusIcon className="h-4 w-4 mr-2" />
                        Create Banner
                      </Button>
                    )}
                  </div>
                )}
            </>
          )}

          {error && (
            <div className="text-center py-16">
              <h3 className="text-lg font-semibold mb-2">
                Failed to load banners
              </h3>

              <p className="text-muted-foreground mb-6">
                {error.message || "There was an error loading banners."}
              </p>

              <Button
                variant="outline"
                onClick={() =>
                  queryClient.invalidateQueries({
                    queryKey: ["banners"],
                  })
                }
              >
                Try Again
              </Button>
            </div>
          )}
        </div>
      </div>

      <BannerFormModal
        isOpen={isModalOpen}
        setIsOpen={handleModalClose}
        selectedBanner={selectedBanner}
        handleModalSubmit={onModalSubmit}
        isSubmitting={bannerMutation.isPending}
      />

      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setBannerToDelete(null);
        }}
        onConfirm={handleConfirmHardDelete}
        itemName="banner"
      />
    </div>
  );
};

export default Banners;
