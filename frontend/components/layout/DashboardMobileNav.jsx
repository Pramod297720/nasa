"use client";

import { FaBoxOpen, FaHome, FaServicestack, FaShoppingCart, FaUser } from "react-icons/fa";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

const items = [
  { label: "Home", href: "/", icon: FaHome },
  { label: "Products", href: "/products", icon: FaBoxOpen },
  { label: "Services", href: "/services", icon: FaServicestack },
  { label: "Cart", href: "/profile/cart", icon: FaShoppingCart, protected: true },
  { label: "Account", href: "/profile", icon: FaUser, protected: true },
];

export default function DashboardMobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, openAuthModal } = useAuth();

  const navigate = (item) => {
    if (item.protected && !user) {
      openAuthModal("login");
      return;
    }
    router.push(item.href);
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white shadow-[0_-8px_20px_rgba(15,23,42,0.08)] md:hidden"
      aria-label="Dashboard mobile navigation"
    >
      <div className="grid h-16 grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <button
              key={item.href}
              type="button"
              onClick={() => navigate(item)}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${active ? "text-[#eb3b13]" : "text-slate-600 hover:text-[#eb3b13]"}`}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="max-w-full truncate px-1">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
