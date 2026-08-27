"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FaBars, FaChevronDown, FaChevronRight } from "react-icons/fa";
import categoryService from "@/lib/services/categoryService";
import subCategoryService from "@/lib/services/subCategoryService";

export default function AllCategoriesDropdown({
  showHamburger = true,
  bgColor = "#223d7b",
  width = 210,
  height = 48,
} = {}) {
  const [open, setOpen] = useState(false);
  const [subCategories, setSubCategories] = useState([]);
  const [menuPosition, setMenuPosition] = useState(null);
  const ref = useRef();
  const menuRef = useRef();

  const updateMenuPosition = () => {
    if (!ref.current) return;
    const { left, bottom, width: triggerWidth } = ref.current.getBoundingClientRect();
    setMenuPosition({ left, top: bottom, width: Math.max(triggerWidth, 300) });
  };

  // Fetch product categories
  const { data: productCategories, isLoading: isLoadingProducts } = useQuery({
    queryKey: ["product-categories", "header"],
    queryFn: () =>
      categoryService.getCategories({
        page: 1,
        size: 100,
        searchTerm: "",
        status: "active",
        sortField: "createdAt",
        sortOrder: "desc",
      }),
  });

  const categories = productCategories?.data || [];

  // Fetch all subcategories once
  useEffect(() => {
    let isActive = true;
    let retryTimer;

    const fetchSubCategories = async (attempt = 0) => {
      try {
        const response = await subCategoryService.getSubCategories({
          page: 1,
          size: 100,
          searchTerm: "",
          status: "active",
          sortField: "createdAt",
          sortOrder: "desc",
        });
        if (isActive) setSubCategories(response?.data || []);
      } catch {
        // The backend can briefly be unavailable during a restart. Retry quietly.
        if (isActive && attempt < 2) {
          retryTimer = window.setTimeout(
            () => fetchSubCategories(attempt + 1),
            1000 * (attempt + 1),
          );
        }
      }
    };
    fetchSubCategories();

    return () => {
      isActive = false;
      window.clearTimeout(retryTimer);
    };
  }, []);

  // Get subcategory IDs for a category
  const getSubCategoryIds = (category) => {
    const categorySubCategories = subCategories.filter(
      (subCat) =>
        (subCat.categoryId ||
          subCat.category?.id ||
          subCat.category?._id) === (category.id || category._id),
    );
    return categorySubCategories.map((subCat) => subCat.id || subCat._id);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        ref.current &&
        !ref.current.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    updateMenuPosition();
    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);
    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative shrink-0"
      style={{
        width,
        height,
        backgroundColor: bgColor,
        border: bgColor === "#fff" ? "1px solid #e5e7eb" : "none",
      }}
    >
      <div className="flex h-full w-full items-center">
        <Link
          href="/categories"
          className="flex h-full min-w-0 flex-1 items-center gap-3 px-4 text-left"
        >
        {showHamburger ? <FaBars className="text-white text-lg" /> : <div />}
        <span
          className={
            bgColor === "#fff"
              ? "text-[#223d7b] font-normal text-base"
              : "text-white font-normal text-base"
          }
        >
          All Categories
        </span>
        </Link>
        <button
          type="button"
          aria-label="Open product categories menu"
          aria-expanded={open}
          className="flex h-full w-11 shrink-0 items-center justify-center"
          onClick={() => {
            if (!open) updateMenuPosition();
            setOpen((value) => !value);
          }}
        >
        <FaChevronDown
          className={
            bgColor === "#fff"
              ? "text-[#223d7b] text-base"
              : "text-white text-base"
          }
        />
        </button>
      </div>
      {open && menuPosition && createPortal(
        <div
          ref={menuRef}
          className="fixed z-[9999] rounded-b border-t border-gray-100 bg-white shadow-xl"
          style={menuPosition}
        >
          {/* Categories List */}
          <div className="max-h-100 overflow-y-auto">
            {isLoadingProducts ? (
              <div className="space-y-3 p-4">
                <div className="h-4 animate-pulse rounded bg-slate-200" />
                <div className="h-4 animate-pulse rounded bg-slate-200" />
                <div className="h-4 animate-pulse rounded bg-slate-200" />
              </div>
            ) : categories.length > 0 ? (
              <ul className="py-1">
                {categories.map((cat) => {
                  const subCategoryIds = getSubCategoryIds(cat);
                  const params = new URLSearchParams();
                  params.set("categoryId", cat.id || cat._id);
                  if (subCategoryIds.length > 0) {
                    params.set("subCategoryId", subCategoryIds.join(","));
                  }
                  return (
                    <li key={cat.id}>
                      <Link
                        href={`/products?${params.toString()}`}
                        className="group relative flex w-full items-center justify-between px-6 py-2 text-left text-sm text-[#223d7b] transition-all hover:bg-gray-50"
                        onClick={() => {
                        setOpen(false);
                      }}
                    >
                      <span className="truncate">{cat.name}</span>
                      {subCategoryIds.length > 0 && (
                        <FaChevronRight className="text-gray-400 group-hover:text-[#223d7b] text-xs" />
                      )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="p-4 text-gray-400">
                No product categories found.
              </div>
            )}
          </div>
        </div>
      , document.body)}
    </div>
  );
}
