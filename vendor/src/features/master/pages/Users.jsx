import AppDataTable from "@/components/app-data-table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import React, { useEffect, useMemo, useState } from "react";
import Button from "@/components/Button/Button";

import { PlusIcon } from "lucide-react";
import SearchBar from "@/components/app-searchbar";
import { DataTablePagination } from "@/components/app-pagination";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import userService from "@/services/userService";
import { useAuth } from "@/auth/useAuth";

const Users = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const columns = [
    {
      accessorKey: "name",
      header: "Name",
    },
    {
      accessorKey: "phone",
      header: "Phone Number",
    },
    {
      accessorKey: "email",
      header: "Email",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.getValue("status");
        return (
          <span
            className={`px-2 py-1 rounded-full text-xs ${
              status === "active"
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        );
      },
    },
  ];

  const [totalRows, setTotalRows] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const handlePageChange = (newPageIndex) => {
    setPageIndex(newPageIndex);
  };
  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
  };

  const [searchTerm, setSearchTerm] = useState("");
  const [isActiveTab, setIsActiveTab] = useState("active");
  const { loggedInUser } = useAuth();
  const vendorId = useMemo(() => {
    return loggedInUser?.vendor?.id || null;
  }, [loggedInUser]);

  const { data, error, isLoading, isFetching, isPending } = useQuery({
    queryKey: ["users", pageIndex, pageSize, searchTerm, isActiveTab],
    queryFn: async () => {
      const data = await userService.getUsers(
        pageIndex + 1,
        pageSize,
        searchTerm,
        isActiveTab === "active" ? "active" : "inactive",
        vendorId
      );
      return data;
    },
    retry: false,
  });

  useEffect(() => {
    if (data) {
      setTotalRows(data.pagination?.totalRecords || 0);
      const apiPage = data.pagination?.page || 1;
      const expectedPageIndex = apiPage - 1;
      if (expectedPageIndex !== pageIndex) {
        setPageIndex(expectedPageIndex);
      }
      if (data.pagination?.size !== pageSize) {
        setPageSize(data.pagination?.size || 10);
      }
    }
  }, [data]);

  const handleSearch = (searchTerm) => {
    setSearchTerm(searchTerm);
    setPageIndex(0); // Reset to first page when searching
  };

  const handleRowClick = (row) => {
    navigate({
      to: `${row.id}`,
      params: { userId: row.id },
    });
  };

  if (isLoading || isFetching || isPending) {
    return (
      <div className="p-8 bg-white">
        <h1 className="font-semibold text-lg text-gray-800">Users</h1>
        <div className="mt-4">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-white">
      <div className="flex items-center justify-between">
        <h1 className="font-semibold text-lg text-gray-800">Users</h1>
      </div>
      <div className="bg-white p-4 mt-4  rounded-md ">
        <Tabs
          value={isActiveTab}
          className="w-full"
          onValueChange={(value) => {
            setIsActiveTab(value);
            setPageIndex(0);
            setSearchTerm("");
          }}
        >
          <TabsList>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="inactive">Inactive</TabsTrigger>
          </TabsList>
          <TabsContent value="active">
            <div className="flex items-center justify-between">
              <div className="w-1/3 mt-8 mb-4 ">
                <SearchBar onSearchClick={handleSearch} />
              </div>
              <Button
                size="xs"
                intent="outline"
                onClick={() => {
                  navigate({
                    to: "new",
                    params: { userId: "new" },
                  });
                }}
              >
                <PlusIcon className="h-4 w-4 " />
                Add User
              </Button>
            </div>

            <AppDataTable
              rowIdKey="userId"
              columns={columns}
              data={data.users}
              loading={false}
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
          </TabsContent>
          <TabsContent value="inactive">
            <div className="flex items-center justify-between">
              <div className="w-1/3 mt-8 mb-4 ">
                <SearchBar onSearchClick={handleSearch} />
              </div>
            </div>

            <AppDataTable
              rowIdKey="id"
              columns={columns}
              data={data?.users}
              loading={false}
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
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Users;
