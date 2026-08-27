import AppDataTable from "@/components/app-data-table";
import { useEffect, useState } from "react";
import Button from "@/components/Button/Button";
import { PlusIcon } from "lucide-react";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import adjustmentService from "@/services/adjustmentService";

const StockDeductions = () => {
  const navigate = useNavigate();

  const columns = [
    {
      accessorKey: "adjustmentReason",
      header: "Adjustment Reason",
      cell: ({ row }) => (
        <span className="font-medium text-foreground">
          {row.getValue("adjustmentReason") || "N/A"}
        </span>
      ),
    },
    {
      accessorKey: "note",
      header: "Note",
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.getValue("note") || "No notes"}
        </span>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Adjustment Date",
      cell: ({ row }) => {
        const date = new Date(row.getValue("createdAt"));
        return (
          <div className="text-foreground">
            {date.toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>
        );
      },
    },
    {
      accessorKey: "createdBy.name",
      header: "Created By",
      cell: ({ row }) => (
        <span className="text-foreground">
          {row.getValue("createdBy")?.name || "System"}
        </span>
      ),
    },
  ];

  const [totalRows, setTotalRows] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");

  const { data, error, isLoading } = useQuery({
    queryKey: ["stock-deductions", pageIndex, pageSize, searchTerm],
    queryFn: async ({ queryKey }) => {
      const [, currentPageIndex, currentPageSize, currentSearchTerm] = queryKey;
      const response = await adjustmentService.getAdjustments({
        page: currentPageIndex + 1,
        limit: currentPageSize,
        adjustmentType: "deduction",
        search: currentSearchTerm,
      });
      return response;
    },
    keepPreviousData: true,
  });

  useEffect(() => {
    if (data?.meta?.total) {
      setTotalRows(data.meta.total);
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

  const handleRowClick = (row) => {
    navigate({
      to: `/inventory/stock-deduction/$adjustmentId`,
      params: { adjustmentId: row.id },
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Stock Deductions</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your stock deduction records
            </p>
          </div>
          <Button
            onClick={() => navigate({ to: "/inventory/stock-deduction/new" })}
            size="sm"
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Create Stock Deduction</span>
          </Button>
        </div>

        {/* Main Content */}
        <div className="bg-card rounded-xl shadow-sm border border-border">
          {/* Search Bar */}
          <div className="p-6 border-b border-border">
            <div className="max-w-md">
              <SearchBar 
                onSearchClick={handleSearch} 
                placeholder="Search stock deductions..."
              />
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <AppDataTable
              rowIdKey="id"
              columns={columns}
              data={data?.data || []}
              loading={isLoading}
              error={error}
              onRowClick={handleRowClick}
            />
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
          {!isLoading && !error && (!data?.data || data.data.length === 0) && (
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
                No stock deductions found
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                {searchTerm
                  ? `No stock deductions match "${searchTerm}". Try adjusting your search terms.`
                  : "Get started by creating your first stock deduction."}
              </p>
              {!searchTerm && (
                <Button
                  onClick={() => navigate({ to: "/inventory/stock-deduction/new" })}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Create Stock Deduction
                </Button>
              )}
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="text-center py-16 px-6">
              <div className="mx-auto w-24 h-24 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-6">
                <svg
                  className="w-12 h-12 text-red-500"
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
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Failed to load stock deductions
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                An error occurred while loading stock deductions. Please try again later.
              </p>
              <Button
                onClick={() => window.location.reload()}
                variant="outline"
              >
                Retry
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StockDeductions;
