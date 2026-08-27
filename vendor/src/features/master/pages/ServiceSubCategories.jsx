import AppDataTable from "@/components/app-data-table";
import React, { useEffect, useState } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, Eye, Download } from "lucide-react";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useQuery } from "@tanstack/react-query";
import serviceSubCategoryService from "@/services/serviceSubCategoryService";
import ServiceSubCategoryDetailModal from "../components/ServiceSubCategoryDetailModal/ServiceSubCategoryDetailModal";
import { Button } from "@/components/ui/button";

const ServiceSubCategories = () => {
  // State management
  const [totalRows, setTotalRows] = useState(0);
  const [pageIndex, setPageIndex] = useState(0); // 0-based for UI
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");
  const statusFilter = "active"; // Only show active sub-categories to vendors
  const [sortBy, setSortBy] = useState({
    field: "createdAt",
    order: "desc",
  });
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedServiceSubCategory, setSelectedServiceSubCategory] =
    useState(null);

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
      header: () => (
        <SortableHeader field="name">Sub-Category Name</SortableHeader>
      ),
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
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-50 to-pink-100 flex items-center justify-center">
                  <span className="text-xs font-medium text-purple-600">
                    {name?.charAt(0)?.toUpperCase() || "S"}
                  </span>
                </div>
              )}
            </div>
            <div>
              <div className="font-medium text-gray-900">{name || "N/A"}</div>
              <div className="text-sm text-gray-500">Sub-Category</div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "serviceCategory",
      header: () => (
        <SortableHeader field="serviceCategory.name">
          Parent Category
        </SortableHeader>
      ),
      cell: ({ row }) => {
        const category = row.original.serviceCategory;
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
              <div className="w-6 h-6 rounded bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <span className="text-xs font-medium text-blue-600">
                  {category?.name?.charAt(0)?.toUpperCase() || "C"}
                </span>
              </div>
            )}
            <span className="text-sm text-gray-900">
              {category?.name || "N/A"}
            </span>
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
          <div className="flex items-center justify-end">
            <Button
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                handleViewDetails(row.original);
              }}
              className="flex text-xs  items-center space-x-1 border border-blue-400  text-blue-700 hover:bg-blue-700 hover:text-white"
            >
              <Eye className="h-4 w-4" />
              <span>View Details</span>
            </Button>
          </div>
        );
      },
    },
  ];

  // Query for fetching service sub-categories
  const { data, error, isLoading, isFetching } = useQuery({
    queryKey: [
      "service-subcategories",
      pageIndex,
      pageSize,
      searchTerm,
      statusFilter,
      sortBy,
    ],
    queryFn: async () => {
      const apiPage = pageIndex + 1;
      const data = await serviceSubCategoryService.getServiceSubCategories({
        page: apiPage,
        size: pageSize,
        searchTerm: searchTerm,
        status: "active",
        sortField: sortBy.field,
        sortOrder: sortBy.order,
      });
      return data;
    },
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (data?.pagination) {
      setTotalRows(data.pagination.totalRecords || 0);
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

  const refetchSubCategories = () => {
    // Simplified refetch for read-only page
    window.location.reload();
  };

  const handlePageChange = (newPageIndex) => {
    setPageIndex(newPageIndex);
  };

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setPageIndex(0);
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
    setPageIndex(0);
  };

  // Modal handlers
  const handleViewDetails = (subCategory) => {
    setSelectedServiceSubCategory(subCategory);
    setIsDetailModalOpen(true);
  };

  const handleDetailModalClose = () => {
    setIsDetailModalOpen(false);
    setSelectedServiceSubCategory(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
            <div className="">
              <h1 className="text-3xl font-bold text-gray-900">
                Service Sub-Categories
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                Browse available service sub-categories for your products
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
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-purple-600"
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
                  Total Sub-Categories
                </p>

                <p className="text-2xl font-bold text-gray-900">
                  {data?.pagination?.totalRecordsForCurrentFilter || 0}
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
                <p className="text-sm font-medium text-gray-600">
                  Available Sub-Categories
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {data?.data?.length || 0}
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
                  placeholder="Search sub-categories..."
                  defaultValue={searchTerm}
                />
              </div>
              {isFetching && (
                <div className="flex items-center space-x-2 text-sm text-gray-500">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span>Updating...</span>
                </div>
              )}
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
                      No sub-categories found
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto">
                      {searchTerm
                        ? `No sub-categories match "${searchTerm}". Try adjusting your search terms.`
                        : "No active sub-categories available at the moment."}
                    </p>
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
              <Button onClick={() => refetchSubCategories()} variant="outline">
                Try Again
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Service Sub-Category Detail Modal */}
      <ServiceSubCategoryDetailModal
        isOpen={isDetailModalOpen}
        onClose={handleDetailModalClose}
        subCategory={selectedServiceSubCategory}
      />
    </div>
  );
};

export default ServiceSubCategories;
