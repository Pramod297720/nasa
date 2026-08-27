import AppDataTable from "@/components/app-data-table";
import { useEffect, useState } from "react";
import Button from "@/components/Button/Button";
import { PlusIcon } from "lucide-react";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import adjustmentService from "@/services/adjustmentService";
import { useAuth } from "@/auth/useAuth";

const StockAdditions = () => {
  const navigate = useNavigate();

  const columns = [
    {
      accessorKey: "adjustmentReason",
      header: "Adjustment Reason",
    },
    {
      accessorKey: "note",
      header: "Note",
      cell: ({ row }) => {
        const note = row.getValue("note");
        return (
          <div className="max-w-xs truncate" title={note}>
            {note || "N/A"}
          </div>
        );
      },
    },
    {
      accessorKey: "createdAt",
      header: "Adjustment Date",
      cell: ({ row }) => {
        const date = new Date(row.getValue("createdAt"));
        return date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
      },
    },
    {
      accessorKey: "createdBy.name",
      header: "Created By",
    },
  ];

  const [totalRows, setTotalRows] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");

  const { loggedInUser } = useAuth();
  const vendorId = loggedInUser?.vendor?.id || "";

  const { data, error, isLoading } = useQuery({
    queryKey: ["stock-additions", pageIndex, pageSize, searchTerm],
    queryFn: async ({ queryKey }) => {
      const [, currentPageIndex, currentPageSize, currentSearchTerm] = queryKey;
      const response = await adjustmentService.getAdjustments({
        page: currentPageIndex + 1,
        limit: currentPageSize,
        adjustmentType: "addition",
        search: currentSearchTerm,
        vendorId: vendorId,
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
      to: `/inventory/stock-addition/$adjustmentId`,
      params: { adjustmentId: row.id },
    });
  };

  return (
    <div className="p-8 bg-white">
      <div className="flex items-center justify-between">
        <h1 className="font-semibold text-lg text-gray-800">Stock Additions</h1>
      </div>
      <div className="bg-white  mt-2 rounded-md">
        <div className="flex items-center justify-between gap-4 mb-4 mt-8">
          <div className="w-full md:w-1/3">
            <SearchBar onSearchClick={handleSearch} />
          </div>
          <Button
            size="xs"
            className="shrink-0"
            intent="outline"
            onClick={() => navigate({ to: "/inventory/stock-addition/new" })}
          >
            <PlusIcon className="h-4 w-4" />
            Create Stock Addition
          </Button>
        </div>
        <AppDataTable
          rowIdKey="id"
          columns={columns}
          data={data?.data || []}
          loading={isLoading}
          error={error}
          onRowClick={handleRowClick}
        />
        <div className="mt-8">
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
  );
};

export default StockAdditions;
