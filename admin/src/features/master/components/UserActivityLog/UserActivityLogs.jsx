import React from "react";
import { useQuery } from "@tanstack/react-query";
import userActivityLogService from "@/services/userActivityLogService";
import userService from "@/services/userService";
import UserActivityLogItem from "./UserActivityLogItem";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Filter, RefreshCw, Search } from "lucide-react";
import { DataTablePagination } from "@/components/app-pagination";

const UserActivityLogs = () => {
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [userSearchTerm, setUserSearchTerm] = React.useState("");
  const [usersPage, setUsersPage] = React.useState(1);
  const accumulatedUsersRef = React.useRef([]);
  const [filters, setFilters] = React.useState({
    user: "",
    tags: "",
    success: undefined,
    method: "",
    endpoint: "",
    sortBy: "timestamp",
    order: "desc",
  });

  // Users query for filter
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["users", userSearchTerm, usersPage],
    queryFn: async () => {
      const data = await userService.getUsers({
        page: usersPage,
        size: 10,
        searchTerm: userSearchTerm,
        vendor: undefined,
        sortField: "name",
        sortOrder: "asc",
        status: undefined,
        role: "all",
      });
      return {
        data: data.users,
        page: usersPage,
        searchTerm: userSearchTerm,
        currentPageLength: data.users.length,
      };
    },
    staleTime: 5 * 60 * 1000,
    select: (data) => {
      if (data.page === 1 || data.searchTerm !== userSearchTerm) {
        accumulatedUsersRef.current = data.data;
      } else {
        const existingIds = new Set(
          accumulatedUsersRef.current.map((u) => u.id)
        );
        const newUsers = data.data.filter((u) => !existingIds.has(u.id));
        accumulatedUsersRef.current = [
          ...accumulatedUsersRef.current,
          ...newUsers,
        ];
      }
      return {
        data: accumulatedUsersRef.current,
        hasMore: data.currentPageLength === 10,
      };
    },
  });
  console.log("USERS DATA: ", usersData);
  const selectData = usersData?.data || [];
  const usersHasMore = usersData?.hasMore || false;

  const loadMoreUsers = () => {
    if (usersHasMore && !usersLoading) {
      setUsersPage((prev) => prev + 1);
    }
  };

  React.useEffect(() => {
    setUsersPage(1);
    accumulatedUsersRef.current = [];
  }, [userSearchTerm]);

  const { data, isLoading, error, isFetching, refetch } = useQuery({
    queryKey: ["userActivityLogs", page, limit, filters],
    queryFn: async () => {
      const response = await userActivityLogService.getUserActivityLogs({
        page,
        limit,
        ...filters,
      });
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1); // Reset to first page when filters change
  };

  const handleSearch = () => {
    setFilters((prev) => ({ ...prev, endpoint: searchTerm }));
    setPage(1);
  };

  const handleReset = () => {
    setFilters({
      user: "",
      tags: "",
      success: undefined,
      method: "",
      endpoint: "",
      sortBy: "timestamp",
      order: "desc",
    });
    setSearchTerm("");
    setUserSearchTerm("");
    setUsersPage(1);
    accumulatedUsersRef.current = [];
    setPage(1);
  };

  const logs = data?.logs || [];
  const totalRecords = data?.pagination?.totalRecords || 0;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            User Activity Logs
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Track and monitor all user activities in the system
          </p>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* User Filter */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Filter by User
                </label>
                <SearchableSelect
                  value={filters.user || ""}
                  onValueChange={(id) => {
                    const idValue =
                      typeof id === "object" && id?.id ? id.id : id;
                    handleFilterChange("user", idValue);
                  }}
                  searchTerm={userSearchTerm}
                  setSearchTerm={setUserSearchTerm}
                  data={selectData}
                  isLoading={usersLoading}
                  hasMore={usersHasMore}
                  loadMore={loadMoreUsers}
                  placeholder="Search users..."
                  displayProperty="name"
                  valueProperty="id"
                />
              </div>

              {/* Search Endpoint */}
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Search Endpoint
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., /api/products"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                  />
                  <Button onClick={handleSearch} size="icon">
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Method Filter */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Method
                </label>
                <Select
                  value={filters.method || "all"}
                  onValueChange={(value) =>
                    handleFilterChange("method", value === "all" ? "" : value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Methods" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Methods</SelectItem>
                    <SelectItem value="GET">GET</SelectItem>
                    <SelectItem value="POST">POST</SelectItem>
                    <SelectItem value="PUT">PUT</SelectItem>
                    <SelectItem value="PATCH">PATCH</SelectItem>
                    <SelectItem value="DELETE">DELETE</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Success Filter */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Status
                </label>
                <Select
                  value={
                    filters.success === undefined
                      ? "all"
                      : filters.success
                        ? "true"
                        : "false"
                  }
                  onValueChange={(value) =>
                    handleFilterChange(
                      "success",
                      value === "all" ? undefined : value === "true"
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="true">Success</SelectItem>
                    <SelectItem value="false">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Tags Filter */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Tags
                </label>
                <Input
                  placeholder="e.g., product,update"
                  value={filters.tags}
                  onChange={(e) => handleFilterChange("tags", e.target.value)}
                />
              </div>

              {/* Sort By */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Sort By
                </label>
                <Select
                  value={filters.sortBy}
                  onValueChange={(value) => handleFilterChange("sortBy", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="timestamp">Timestamp</SelectItem>
                    <SelectItem value="method">Method</SelectItem>
                    <SelectItem value="statusCode">Status Code</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Order */}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Order
                </label>
                <Select
                  value={filters.order}
                  onValueChange={(value) => handleFilterChange("order", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desc">Newest First</SelectItem>
                    <SelectItem value="asc">Oldest First</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Reset Button */}
              <div className="flex items-end">
                <Button
                  variant="outline"
                  onClick={handleReset}
                  className="w-full"
                >
                  Reset Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="mb-6 flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Total Records: <span className="font-semibold">{totalRecords}</span>
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>

        {/* Logs List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <Card className="p-8 text-center">
            <p className="text-red-600 mb-2">Failed to load activity logs</p>
            <p className="text-sm text-gray-600">{error.message}</p>
            <Button onClick={() => refetch()} className="mt-4">
              Try Again
            </Button>
          </Card>
        ) : logs.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-gray-600">No activity logs found</p>
            <p className="text-sm text-gray-500 mt-2">
              Try adjusting your filters
            </p>
          </Card>
        ) : (
          <>
            <div className="space-y-3">
              {logs.map((log) => (
                <UserActivityLogItem key={log._id} log={log} />
              ))}
            </div>

            {/* Pagination */}
            {totalRecords > 0 && (
              <div className="mt-6">
                <DataTablePagination
                  totalRows={totalRecords}
                  pageIndex={page - 1} // DataTablePagination uses 0-based index
                  pageSize={limit}
                  onPageChange={(newPageIndex) => setPage(newPageIndex + 1)}
                  onPageSizeChange={(newSize) => {
                    setLimit(newSize);
                    setPage(1);
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default UserActivityLogs;
