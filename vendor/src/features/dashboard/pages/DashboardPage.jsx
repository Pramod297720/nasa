import { useAuth } from "@/auth/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useVendorVerificationStatus } from "@/hooks/useVendorVerificationStatus";
import { useNavigate } from "@tanstack/react-router";
import { QueryClient, useQuery } from "@tanstack/react-query";
import React, { useEffect } from "react";
import productService from "@/services/productService";
import userService from "@/services/userService";
import adjustmentService from "@/services/adjustmentService";
import { Package, Users, Activity } from "lucide-react";
import WeatherTimeCard from "@/components/WeatherTimeCard";
import dashboardService from "@/services/dashboardService";
import { FaExclamationCircle } from "react-icons/fa";

const DashboardPage = () => {
  const { loggedInUser } = useAuth();
  const {
    isVendorEmailVerified,
    isVendorDocumentVerified,
    isVendorProfileComplete,
  } = useVendorVerificationStatus(loggedInUser);

  const queryClient = new QueryClient();

  const navigate = useNavigate();
  const isFullyVerified =
    isVendorEmailVerified &&
    isVendorDocumentVerified &&
    isVendorProfileComplete;

  useEffect(() => {
    queryClient.invalidateQueries(["vendor"]);
  }, [loggedInUser]);

  const { data: dashboardData } = useQuery({
    queryKey: ["dashboard-data", loggedInUser?.vendor?.id],
    queryFn: async () => {
      const response = await dashboardService.getDashboardData(
        loggedInUser?.vendor?.id
      );
      return response.data;
    },
    enabled: isFullyVerified && !!loggedInUser?.vendor?.id,
  });
  const { data: productsData, isLoading: isProductsLoading } = useQuery({
    queryKey: ["dashboard-products", loggedInUser?.vendor?.id],
    queryFn: () =>
      productService.getProducts({
        vendorId: loggedInUser?.vendor?.id,
        size: 10,
      }), //returns data
    enabled: isFullyVerified && !!loggedInUser?.vendor?.id,
  });

  const { data: usersData, isLoading: isUsersLoading } = useQuery({
    queryKey: ["dashboard-users", loggedInUser?.vendor?.id],
    queryFn: () =>
      userService.getUsers(0, 1000, "", "active", loggedInUser?.vendor?.id),
    enabled: isFullyVerified && !!loggedInUser?.vendor?.id,
  });

  const { data: adjustmentsData, isLoading: isAdjustmentsLoading } = useQuery({
    queryKey: ["dashboard-adjustments", loggedInUser?.vendor?.id],
    queryFn: () =>
      adjustmentService.getAdjustments({
        vendorId: loggedInUser?.vendor?.id,
        limit: 10, // Get recent 10 adjustments
      }),
    enabled: isFullyVerified && !!loggedInUser?.vendor?.id,
  });

  // Calculate metrics
  const productsArray = productsData?.data?.products || [];
  const totalProducts = Array.isArray(productsArray) ? productsArray.length : 0;

  const totalUsers = usersData?.data?.totalElements || 0;
  const recentAdjustments = adjustmentsData?.data || [];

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
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-4">
          Welcome back,{" "}
          <span className="font-medium text-gray-700">
            {loggedInUser?.name || "User"}
          </span>
          ! Here's what's happening with your business{" "}
          <span className="font-medium ">
            {loggedInUser?.vendor.vendorName}
          </span>
        </p>
      </div>

      {/* Verification Alert */}
      {!isFullyVerified && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <Activity className="h-5 w-5 text-yellow-600" />
              <div className="flex-1">
                <p className="text-sm font-medium text-yellow-800">
                  Account Verification Required
                </p>
                <p className="text-sm text-yellow-700">
                  Your vendor account is not verified or your profile is
                  incomplete. Please verify your email and complete vendor
                  profile to access all dashboard features.
                </p>
              </div>
              <Button
                onClick={() => navigate({ to: "/vendor-profile" })}
                className="bg-yellow-600 hover:bg-yellow-700"
              >
                Complete Verification
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dashboard Content - Only show if fully verified */}
      {isFullyVerified && (
        <>
          {/* Metrics Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Products
                </CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isProductsLoading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <div className="text-2xl font-bold">
                    {dashboardData?.totalProducts}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  <span className="inline-flex items-center px-2 py-1 rounded-md bg-green-100 text-green-800 font-medium">
                    {dashboardData?.totalActiveProducts} active products
                  </span>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Followers</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isUsersLoading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <div className="text-2xl font-bold">
                    {dashboardData?.vendorFollowersCount || 0}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Registered customers
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Stock Adjustments
                </CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isAdjustmentsLoading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <div className="text-2xl font-bold">
                    {dashboardData?.totalStockAdjustments}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Recent adjustments
                </p>
              </CardContent>
            </Card>
            <WeatherTimeCard />
          </div>

          {/* Recent Activities */}
          <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
            {/* Recent Products */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 bg-blue-100 p-2 rounded-md">
                  <FaExclamationCircle className="h-5 w-5 text-blue-600" />
                  <span className="text-lg text-blue-800">Recent Products</span>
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
                ) : productsArray.length > 0 ? (
                  <div className="space-y-3">
                    {productsArray.slice(0, 6).map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between py-3 px-3 border-b last:border-b-0 rounded-lg transition-colors hover:bg-gray-50
                        
                        cursor-pointer"
                        onClick={() => {
                          navigate({
                            to: `/inventory/products/${product.id}`,
                            replace: false,
                          });
                        }}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="h-12 w-12 rounded-md overflow-hidden border bg-muted flex items-center justify-center">
                            {product.thumbnailImage?.url ? (
                              <img
                                src={product.thumbnailImage.url}
                                alt={
                                  product.thumbnailImage.altText || product.name
                                }
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-6 w-6 text-muted-foreground" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {product.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {product.subCategory?.name || "No category"}
                            </p>
                            <p className="text-xs text-blue-600 font-medium">
                              ${product.price || 0}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant={
                            product.status === "active"
                              ? "default"
                              : "secondary"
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
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 bg-yellow-100 p-2 rounded-md">
                  <FaExclamationCircle className="h-5 w-5 text-yellow-600" />
                  <span className="text-lg text-yellow-800">
                    Low Stock Products
                  </span>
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
                ) : dashboardData?.lowStockProducts?.length > 0 ? (
                  <div className="space-y-3">
                    {dashboardData.lowStockProducts
                      .slice(0, 6)
                      .map((product) => (
                        <div
                          key={product.id}
                          className="flex items-center justify-between py-3 px-3 border-b last:border-b-0 rounded-lg transition-colors hover:bg-gray-50
                          cursor-pointer"
                          onClick={() =>
                            navigate({
                              to: `/inventory/products/${product.id}`,
                              replace: false,
                            })
                          }
                        >
                          <div className="flex items-center space-x-3">
                            <div className="h-12 w-12 rounded-md overflow-hidden border bg-muted flex items-center justify-center">
                              {product.thumbnailImage?.url ? (
                                <img
                                  src={product.thumbnailImage.url}
                                  alt={
                                    product.thumbnailImage.altText ||
                                    product.name
                                  }
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Package className="h-6 w-6 text-muted-foreground" />
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-medium">
                                {product.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {product.category
                                  .map((c) => c.name)
                                  .join(", ") || "No category"}
                              </p>
                              <p className="text-sm text-red-500 font-medium flex justify-between">
                                <span>Stock: {product.quantity || 0}</span>
                              </p>
                            </div>
                          </div>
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
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
