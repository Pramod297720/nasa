import React, { useMemo } from "react";
import { Outlet } from "@tanstack/react-router";
import { Popover, Button } from "antd";
import { useAuth } from "../auth/useAuth";
import { AppSidebar } from "../components/AppSidebar";
import Notification from "../components/Notification/notification";
import { useQuery } from "@tanstack/react-query";
import notificationService from "@/services/notificationService";
import {
  FaBuilding,
  FaChartBar,
  FaCogs,
  FaHome,
  FaShoppingCart,
  FaStore,
  FaWallet,
} from "react-icons/fa";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Bell } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useVendorVerificationStatus } from "@/hooks/useVendorVerificationStatus";

const MainLayout = () => {
  const navigate = useNavigate();

  const { loggedInUser, logout } = useAuth();
  const userRole = loggedInUser.role;
  const {
    isVendorEmailVerified,
    isVendorDocumentVerified,
    isVendorProfileComplete,
  } = useVendorVerificationStatus(loggedInUser);
  const isVendorVerified =
    isVendorEmailVerified &&
    isVendorDocumentVerified &&
    isVendorProfileComplete;
  const mainNav = [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: FaHome,
      allowedRoles: ["vendor_user"],
    },
    {
      title: "Vendor Profile",
      url: "/vendor-profile",
      icon: FaStore,
      allowedRoles: ["vendor_user"],
    },
    {
      title: "Master",
      icon: FaCogs,
      items: [
        {
          title: "Users",
          url: "/master/users",
          allowedRoles: ["vendor_user"],
        },
        {
          title: "Categories",
          url: "/master/categories",
          allowedRoles: ["vendor_user"],
        },
        {
          title: "Sub Categories",
          url: "/master/sub-categories",
          allowedRoles: ["vendor_user"],
        },
        {
          title: "Service Categories",
          url: "/master/service-categories",
          allowedRoles: ["vendor_user"],
        },

        {
          title: "Service  Sub Categories",
          url: "/master/service-subcategories",
          allowedRoles: ["vendor_user"],
        },
        {
          title: "Brands",
          url: "/master/brands",
          allowedRoles: ["vendor_user"],
        },
        {
          title: "Unit of Measure",
          url: "/master/uom",
          allowedRoles: ["vendor_user"],
        },
      ],
    },
    {
      title: "Inventory",
      icon: FaBuilding,
      items: [
        {
          title: "Products",
          url: "/inventory/products",
          allowedRoles: ["vendor_user"],
        },
        {
          title: "Services",
          url: "/inventory/services",
          allowedRoles: ["vendor_user"],
        },
        {
          title: "Stock Addition",
          url: "/inventory/stock-addition",
          allowedRoles: ["vendor_user"],
        },
        {
          title: "Stock Deduction",
          url: "/inventory/stock-deduction",
          allowedRoles: ["vendor_user"],
        },
      ],
    },
    {
      title: "Orders",
      icon: FaShoppingCart,
      items: [
        {
          title: "Orders",
          url: "/orders/",
          allowedRoles: ["vendor_user"],
        },
        {
          title: "My Settlements",
          url: "/orders/my-settlements",
          allowedRoles: ["vendor_user"],
        },
      ],
    },
  ];

  const filterNavItems = (navItems) => {
    if (!isVendorVerified) {
      return navItems.filter((section) =>
        ["Dashboard", "Vendor Profile"].includes(section.title),
      );
    }

    return navItems
      .map((section) => ({
        ...section,
        items: section.items?.filter((item) =>
          item.allowedRoles?.includes(userRole),
        ),
      }))
      .filter(
        (section) =>
          (section.items && section.items.length > 0) ||
          section.allowedRoles?.includes(userRole),
      );
  };

  const selectedNav = useMemo(() => {
    return filterNavItems(mainNav);
  }, [userRole]);

  // Fetch unread notification count directly
  const { data: unreadResponse } = useQuery({
    queryKey: ["notifications-unread-count", loggedInUser?.id],
    queryFn: async () => {
      if (!loggedInUser?.id) return { unreadCount: 0 };
      // Only fetch unread count, no need for data
      const response = await notificationService.getNotification({
        page: 1,
        size: 1,
        status: "unread",
      });
      return response;
    },
    enabled: !!loggedInUser?.id,
    staleTime: 1000 * 30, // 30 seconds
  });
  const notificationCount = unreadResponse?.unreadCount || 0;

  return (
    <SidebarProvider>
      <AppSidebar navMain={selectedNav} />
      <SidebarInset>
        <header className="z-[1] flex sticky top-0 bg-background h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          {/* <AppBreadcrumb /> */}
          <div className="w-full h-full  flex items-center justify-end px-4 gap-8">
            <Popover
              trigger="click"
              placement="bottomRight"
              content={<Notification />}
              destroyTooltipOnHide
            >
              <div className="relative cursor-pointer">
                <Bell className="h-5 w-5 text-[#18181b] hover:text-[#71717a]" />
                {notificationCount >= 1 && (
                  <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center h-4 min-w-4 px-1 text-[10px] font-medium text-white bg-red-500 rounded-full">
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </div>
            </Popover>
            <Popover
              trigger="click"
              placement="bottomRight"
              content={
                <div className="flex flex-col w-40">
                  <button
                    onClick={() => navigate({ to: "/my-profile" })}
                    className="text-left px-4 py-2 hover:bg-gray-100"
                  >
                    👤 My Profile
                  </button>
                  {loggedInUser.vendor && (
                    <button
                      onClick={() => navigate({ to: "/vendor-profile" })}
                      className="text-left px-4 py-2 hover:bg-gray-100"
                    >
                      🏬 Vendor Profile
                    </button>
                  )}
                  <Button
                    type="primary"
                    danger
                    className="w-full mt-2"
                    onClick={() => {
                      const response = logout();
                      if (response) navigate({ to: "/login", replace: true });
                    }}
                  >
                    Logout
                  </Button>
                </div>
              }
            >
              <button className="cursor-pointer flex flex-col items-end hover:text-blue-600 transition-colors bg-transparent border-none text-inherit font-inherit p-0">
                {loggedInUser.vendor && (
                  <span className="font-medium ">
                    {loggedInUser.vendor.vendorName}
                  </span>
                )}
                <span className="text-sm text-gray-500">
                  {loggedInUser.name}
                </span>
              </button>
            </Popover>
          </div>
        </header>
        <main className="h-full">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
};

export default MainLayout;
