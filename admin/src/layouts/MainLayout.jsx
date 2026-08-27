import React, { useMemo } from "react";
import { Outlet, useNavigate } from "@tanstack/react-router";
import { Popover, Button } from "antd";
import { useAuth } from "../auth/useAuth";
import { AppSidebar } from "../components/AppSidebar";
import {
  FaBuilding,
  FaChartBar,
  FaCogs,
  FaDumpster,
  FaHome,
  FaInbox,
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
import { USERROLES } from "@/utils/constants";
import AppThemeToggle from "@/components/AppThemeToggle/app-theme-toggle";
import { ThemeProvider } from "@/components/AppThemeToggle/theme-provider";

const MainLayout = () => {
  return (
    <ThemeProvider>
      <MainContent />
    </ThemeProvider>
  );
};

const MainContent = () => {
  const { loggedInUser, logout } = useAuth();
  const navigate = useNavigate();
  const userRole = loggedInUser.role;
  const mainNav = [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: FaHome,
      allowedRoles: ["admin"],
    },
    {
      title: "Master",
      icon: FaCogs,
      items: [
        {
          title: "Users",
          url: "/master/users",
          allowedRoles: ["admin"],
        },
        {
          title: "Vendors",
          url: "/master/vendors",
          allowedRoles: ["admin"],
        },
        {
          title: "Categories",
          url: "/master/categories",
          allowedRoles: ["admin"],
        },
        {
          title: "Sub Categories",
          url: "/master/sub-categories",
          allowedRoles: ["admin"],
        },
        {
          title: "Service Categories",
          url: "/master/service-categories",
          allowedRoles: ["admin"],
        },
        {
          title: "Service Sub Categories",
          url: "/master/service-subcategories",
          allowedRoles: ["admin"],
        },
        {
          title: "Brands",
          url: "/master/brands",
          allowedRoles: ["admin"],
        },
        {
          title: "Banners",
          url: "/master/banners",
          allowedRoles: ["admin"],
        },
        {
          title: "Unit of Measure",
          url: "/master/uom",
          allowedRoles: ["admin"],
        },
        {
          title: "Master Content",
          url: "/master/master-content",
          allowedRoles: ["admin"],
        },
      ],
    },
    {
      title: "Orders",
      icon: FaShoppingCart,
      items: [
        {
          title: "Orders",
          url: "/orders/orders",
          allowedRoles: ["admin"],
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
          allowedRoles: ["admin"],
        },
        {
          title: "Second Hand Products",
          url: "/inventory/second-hand-products",
          allowedRoles: ["admin"],
        },
        {
          title: "Services",
          url: "/inventory/services",
          allowedRoles: ["admin"],
        },
        {
          title: "Stock Addition",
          url: "/inventory/stock-addition",
          allowedRoles: ["admin"],
        },
        {
          title: "Stock Deduction",
          url: "/inventory/stock-deduction",
          allowedRoles: ["admin"],
        },
      ],
    },
    {
      title: "Inbox",
      url: "/inbox",
      icon: FaInbox,
      allowedRoles: ["admin"],
    },
    // {
    //   title: "Test ",
    //   url: "/test",
    //   icon: FaDumpster,
    //   allowedRoles: ["super_admin"],
    // },
  ];

  const filterNavItems = (navItems) => {
    if (userRole === USERROLES.SUPERADMIN || userRole === USERROLES.ADMIN)
      return navItems;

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
    const filteredNavItems = filterNavItems(mainNav);
    console.log("Filtered Nav Items:", filteredNavItems);
    return filteredNavItems;
  }, [userRole]);

  return (
    <SidebarProvider>
      <AppSidebar navMain={selectedNav} />
      <SidebarInset>
        <header className="z-[1] flex sticky top-0 bg-background h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          {/* <AppBreadcrumb /> */}
          <div className="w-full h-full  flex items-center justify-end px-4 gap-8">
            <Bell className="h-5 w-5 text-foreground hover:text-muted-foreground cursor-pointer" />
            {/* darkmode toggle */}
            <AppThemeToggle />
            <Popover
              content={
                <Button
                  type="primary"
                  danger
                  onClick={() => {
                    const response = logout();
                    if (response) {
                      navigate({ to: "/login", replace: true });
                    }
                  }}
                  className="w-full"
                >
                  Logout
                </Button>
              }
              trigger="hover"
              placement="bottom"
            >
              {loggedInUser && (
                <button
                  className="cursor-pointer hover:text-blue-600 transition-colors bg-transparent border-none text-inherit font-inherit p-0"
                  onClick={() => navigate({ to: "/my-profile" })}
                >
                  {loggedInUser.name}
                </button>
              )}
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
