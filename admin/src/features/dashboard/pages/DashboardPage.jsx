import { useAuth } from "@/auth/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import React from "react";
import productService from "@/services/productService";
import vendorService from "@/services/vendorService";
import brandService from "@/services/brandService";
import categoryService from "@/services/categoryService";
import subCategoryService from "@/services/subCategoryService";
import {
  Package,
  Users,
  Store,
  Tag,
  FolderOpen,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Eye,
  ShoppingCart,
  AlertCircle,
} from "lucide-react";
import WeatherTimeCard from "@/components/WeatherTimeCard";
import dashboardService from "@/services/dashabordService";

const DashboardPage = () => {
  const { loggedInUser } = useAuth();
  const navigate = useNavigate();

  // Fetch dashboard data for admin
  const { data: dashboardData, isLoading: isDashboardLoading } = useQuery({
    queryKey: ["admin-dashboard-data"],
    queryFn: async () => {
      const response = await dashboardService.getDashboardData();
      return response.data;
    },
  });

  const { data: productsData, isLoading: isProductsLoading } = useQuery({
    queryKey: ["admin-dashboard-products"],
    queryFn: () => productService.getProducts({ page: 1, size: 1000 }),
  });

  const { data: vendorsData, isLoading: isVendorsLoading } = useQuery({
    queryKey: ["admin-dashboard-vendors"],
    queryFn: () => vendorService.getVendors(0, 1000, "", "active"),
  });

  // Calculate metrics from dashboardData
  const totalVendors = dashboardData?.totalVendors || 0;
  const totalProducts = dashboardData?.totalProducts || 0;
  const totalBrands = dashboardData?.totalBrands || 0;
  const totalCategories = dashboardData?.totalCategories || 0;
  const totalSubCategories = dashboardData?.totalSubCategories || 0;
  const totalUsers = dashboardData?.totalUsers || 0;
  const pendingDocumentApprovalVendors =
    dashboardData?.pendingDocumentApprovalVendors || 0;

  // Recent data
  const recentProducts = productsData?.data?.products?.slice(0, 6) || [];
  const recentVendors = vendorsData?.data?.slice(0, 6) || [];
  console.log("RECENT VENDORS: ", recentVendors);
  console.log("VENODR DATA: ", vendorsData);
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back, {loggedInUser?.name || "Admin"}! Here's an overview of
          your platform.
        </p>
      </div>

      {/* Pending Vendor Reviews Alert */}
      {pendingDocumentApprovalVendors > 0 && (
        <Card className="border-yellow-500 bg-yellow-50 dark:bg-yellow-900/30">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
              <CardTitle className="text-base font-semibold text-yellow-900 dark:text-yellow-50">
                Pending Vendor Document Approvals
              </CardTitle>
            </div>
            <Badge className="bg-yellow-600 hover:bg-yellow-700 text-white text-lg px-4 py-2">
              {pendingDocumentApprovalVendors} Pending
            </Badge>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-yellow-800 dark:text-yellow-100 mb-4">
              Review and approve pending vendor document submissions
            </p>
            <Button
              onClick={() => navigate({ to: "/master/vendors" })}
              className="w-full bg-yellow-600 hover:bg-yellow-700 text-white dark:bg-yellow-700 dark:hover:bg-yellow-800"
              size="lg"
            >
              <AlertCircle className="h-4 w-4 mr-2" />
              See Pending Approvals
            </Button>
          </CardContent>
        </Card>
      )}
      {/* Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Vendors</CardTitle>
            <Store className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isDashboardLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">{totalVendors}</div>
            )}
            <p className="text-xs text-muted-foreground">Registered vendors</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Products
            </CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isDashboardLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">{totalProducts}</div>
            )}
            <p className="text-xs text-muted-foreground">Products in catalog</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Brands</CardTitle>
            <Tag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isDashboardLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">{totalBrands}</div>
            )}
            <p className="text-xs text-muted-foreground">Available brands</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isDashboardLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">{totalCategories}</div>
            )}
            <p className="text-xs text-muted-foreground">Product categories</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Sub Categories
            </CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isDashboardLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold">{totalSubCategories}</div>
            )}
            <p className="text-xs text-muted-foreground">
              Product sub categories
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* <Card className="border-dashed">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              onClick={() => navigate({ to: "/master/vendors/new" })}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
              size="sm"
            >
              <Store className="h-4 w-4 mr-2" />
              Add Vendor
            </Button>
            <Button
              onClick={() => navigate({ to: "/master/brands/new" })}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white"
              size="sm"
            >
              <Tag className="h-4 w-4 mr-2" />
              Add Brand
            </Button>
          </CardContent>
        </Card> */}
        <Card className="border-dashed">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Master Data</CardTitle>
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              onClick={() => navigate({ to: "/master/categories" })}
              variant="outline"
              className="w-full"
              size="sm"
            >
              <FolderOpen className="h-4 w-4 mr-2" />
              Manage Categories
            </Button>
            <Button
              onClick={() => navigate({ to: "/master/sub-categories" })}
              variant="outline"
              className="w-full"
              size="sm"
            >
              <Activity className="h-4 w-4 mr-2" />
              Manage SubCategories
            </Button>
            <Button
              onClick={() => navigate({ to: "/master/service-categories" })}
              variant="outline"
              className="w-full"
              size="sm"
            >
              <FolderOpen className="h-4 w-4 mr-2" />
              Manage Service Categories
            </Button>
          </CardContent>
        </Card>

        <Card className="border-dashed">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              onClick={() => navigate({ to: "/inventory/products" })}
              variant="outline"
              className="w-full"
              size="sm"
            >
              <Package className="h-4 w-4 mr-2" />
              View Products
            </Button>
            <Button
              onClick={() => navigate({ to: "/inventory/stock-addition" })}
              variant="outline"
              className="w-full"
              size="sm"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Stock Addition
            </Button>
            <Button
              onClick={() => navigate({ to: "/inventory/services" })}
              variant="outline"
              className="w-full"
              size="sm"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              View Services
            </Button>
          </CardContent>
        </Card>

        <WeatherTimeCard />
      </div>

      {/* Recent Activities */}
      <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2">
        {/* Recent Products */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Package className="h-5 w-5" />
              <span>Recent Products</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isProductsLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-3">
                    <Skeleton className="h-10 w-10 rounded" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentProducts.length > 0 ? (
              <div className="space-y-3">
                {recentProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between py-3 px-3 border-b dark:border-gray-700 last:border-b-0 rounded-lg transition-colors hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="h-12 w-12 rounded-md overflow-hidden border bg-muted flex items-center justify-center">
                        {product.thumbnailImage?.url ? (
                          <img
                            src={product.thumbnailImage.url}
                            alt={product.thumbnailImage.altText || product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Package className="h-6 w-6 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{product.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {product.category[0]?.name || "No category"}
                        </p>
                        <p className="text-xs text-blue-600 font-medium">
                          Rs. {product.price || 0}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        product.status === "active" ? "default" : "secondary"
                      }
                      className={
                        product.status === "active"
                          ? "bg-green-600 hover:bg-green-700 text-white"
                          : ""
                      }
                    >
                      {product.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No products found.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Recent Vendors */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Store className="h-5 w-5" />
              <span>Recent Vendors</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isVendorsLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentVendors.length > 0 ? (
              <div className="space-y-3">
                {recentVendors.map((vendor) => (
                  <div
                    key={vendor.id}
                    className="flex items-center justify-between py-3 px-3 border-b dark:border-gray-700 last:border-b-0 rounded-lg transition-colors hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="h-12 w-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                        {vendor.vendorName?.charAt(0)?.toUpperCase() || "V"}
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {vendor.vendorName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {vendor.vendorEmail}
                        </p>
                        <p className="text-xs text-gray-500">
                          {vendor.vendorPhone || "No phone"}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        vendor.status === "active" ? "default" : "secondary"
                      }
                      className={
                        vendor.status === "active"
                          ? "bg-green-600 hover:bg-green-700 text-white"
                          : ""
                      }
                    >
                      {vendor.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No vendors found.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardPage;
