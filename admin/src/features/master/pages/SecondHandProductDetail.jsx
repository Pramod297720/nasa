import React, { useEffect, useMemo, useState, useRef } from "react";
import MediaUploader from "../components/MediaUploader";
// Accordion imports removed (not used in this component)
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const SecondHandProductDetail = () => {
  const { productId } = Route.useLoaderData();

  return (
    <div className="dark:bg-gray-900 min-h-screen">
      <ProductDetailForm productId={productId} />
    </div>
  );
};
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import uomService from "@/services/uomService";
import brandService from "@/services/brandService";
import subCategoryService from "@/services/subCategoryService";
import categoryService from "@/services/categoryService";
import userService from "@/services/userService";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Route } from "@/routes/(app)/inventory/second-hand-products/$productId";
import { Spin } from "antd";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import secondHandProductService from "@/services/secondHandProductService";
import TagInput from "../components/tagInput/TagInput";
// TanStack Query for subcategories, brands, and UOMs with search and pagination

import {
  FaChevronCircleDown,
  FaChevronCircleUp,
  FaCogs,
  FaImages,
  FaInfoCircle,
  FaQuestionCircle,
  FaTags,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
// Button and Label imports removed as they are unused in this component
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
// useAuth not required in this component
import { useNavigate } from "@tanstack/react-router";
import { secondHandProductFormSchema } from "@/lib/schema/secondHandProductSchema";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import SearchableMultiSelect from "@/components/SearchableSelect/SearchableMultiSelect";
import { SimpleEditor } from "@/components/tiptap-templates/simple/simple-editor";

// Handle form validation errors and scroll to the first error field
const handleFormErrors = (form, setIsMediaOpen, setIsSpecsOpen) => {
  const errors = form.formState.errors;
  if (Object.keys(errors).length > 0) {
    // Find the first error field (handle nested errors)
    let firstErrorField = Object.keys(errors)[0];
    let errorMessage =
      errors[firstErrorField]?.message ||
      `${firstErrorField} field has an error`;

    // Handle nested errors (like dimensions.length)
    if (
      typeof errors[firstErrorField] === "object" &&
      !errors[firstErrorField].message
    ) {
      const nestedError = Object.keys(errors[firstErrorField])[0];
      firstErrorField = `${firstErrorField}.${nestedError}`;
      errorMessage =
        errors[Object.keys(errors)[0]][nestedError]?.message || errorMessage;
    }

    // Function to scroll to error field
    const scrollToErrorField = () => {
      // Try multiple selectors to find the error element
      const baseFieldName = firstErrorField.split(".")[0];
      const errorElement =
        document.querySelector(`[name="${firstErrorField}"]`) ||
        document.querySelector(`[name="${baseFieldName}"]`) ||
        document.querySelector(`input[name="${firstErrorField}"]`) ||
        document.querySelector(`input[name="${baseFieldName}"]`) ||
        document.querySelector(`textarea[name="${firstErrorField}"]`) ||
        document.querySelector(`textarea[name="${baseFieldName}"]`) ||
        document.querySelector(`select[name="${firstErrorField}"]`) ||
        document.querySelector(`select[name="${baseFieldName}"]`) ||
        document.querySelector(`[data-field="${firstErrorField}"]`) ||
        document.querySelector(`[data-field="${baseFieldName}"]`) ||
        document.querySelector(`[data-testid="${firstErrorField}"]`) ||
        document.querySelector(`[data-testid="${baseFieldName}"]`) ||
        document.querySelector(`#${firstErrorField}`) ||
        document.querySelector(`#${baseFieldName}`) ||
        // For form fields that might have wrapper divs
        document.querySelector(`[class*="${firstErrorField}"]`) ||
        document.querySelector(`[class*="${baseFieldName}"]`);

      if (errorElement) {
        errorElement.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        // Add a temporary highlight effect
        errorElement.style.boxShadow = "0 0 0 3px rgba(239, 68, 68, 0.5)";
        errorElement.style.borderColor = "rgb(239, 68, 68)";
        // Focus the element if it's focusable
        if (errorElement.focus) {
          setTimeout(() => errorElement.focus(), 100);
        }
        // Remove highlight after 3 seconds
        setTimeout(() => {
          errorElement.style.boxShadow = "";
          errorElement.style.borderColor = "";
        }, 3000);
      }
    };

    // Map fields to their respective accordions
    const mediaFields = ["thumbnailImage", "medias", "tags"];
    const specsFields = [
      "location",
      "returnPolicy",
      "sku",
      "uomId",
      "weight",
      "dimensions",
      "dimensions.length",
      "dimensions.width",
      "dimensions.height",
    ];
    // Variants are not part of the second-hand product form
    const baseField = firstErrorField.split(".")[0];

    // Open accordions based on the error field and scroll after opening
    if (
      mediaFields.includes(firstErrorField) ||
      mediaFields.includes(baseField)
    ) {
      setIsMediaOpen?.(true);
      setTimeout(scrollToErrorField, 500);
      toast.error(`Please check the Media & Tags section: ${errorMessage}`);
    } else if (
      specsFields.includes(firstErrorField) ||
      specsFields.includes(baseField)
    ) {
      setIsSpecsOpen?.(true);
      setTimeout(scrollToErrorField, 500);
      toast.error(
        `Please check the Product Specifications section: ${errorMessage}`
      );
    } else {
      setTimeout(scrollToErrorField, 100);
      toast.error(`Please check the ${firstErrorField} field: ${errorMessage}`);
    }
  }
};
const fetchProductFormData = async () => {
  const [uoms, brands] = await Promise.all([
    uomService.getUoms(),
    brandService.getBrands(),
    subCategoryService.getSubCategories(),
  ]);
  return {
    uoms: uoms.data,
    brands: brands.data,
  };
};
export const useProductFormData = () => {
  return useQuery({
    queryKey: ["productFormData"],
    queryFn: fetchProductFormData,
    staleTime: 5 * 60 * 1000, // cache for 5 minutes
    retry: 1, // retry once on failure
  });
};

const ProductDetailForm = ({ productId }) => {
  // useAuth not required in this component currently

  const form = useForm({
    resolver: zodResolver(secondHandProductFormSchema),
    mode: "onChange", // validate on type
    defaultValues: {
      mode: productId !== "new" ? "update" : "create",
      name: "",
      shortDescription: "",
      description: null,
      sku: "",
      status: "active",
      quantity: 0,
      price: 0,
      comparePrice: 0,
      brandId: undefined,
      userId: undefined,
      condition: "good",
      uomId: null,
      returnPolicy: "no return",
      location: "",
      weight: 0,
      dimensions: {},
      tags: [],
      medias: [],
      thumbnailImage: null,
      isFeatured: false,
      categoryIds: [],
      subCategoryIds: [],
    },
  });
  // Variants removed for second-hand products
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [isSpecsOpen, setIsSpecsOpen] = useState(false);
  // variants UI removed
  // Selected brand objects for label display
  const [selectedBrand, setSelectedBrand] = useState(null);

  // Users (searchable select)
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const [usersPage, setUsersPage] = useState(1);
  const accumulatedUsersRef = useRef([]);
  const [selectedUser, setSelectedUser] = useState(null);

  // Brand state
  const [brandSearchTerm, setBrandSearchTerm] = useState("");
  const [brandsPage, setBrandsPage] = useState(1);

  // UOM state
  const [uomSearchTerm, setUomSearchTerm] = useState("");
  const [uomsPage, setUomsPage] = useState(1);

  // Categories state
  const [categorySearchTerm, setCategorySearchTerm] = useState("");
  const [categoriesPage, setCategoriesPage] = useState(1);
  const [selectedCategories, setSelectedCategories] = useState([]);

  // Selected subcategories state
  const [selectedSubCategories, setSelectedSubCategories] = useState([]);
  const [subCategoriesPage, setSubCategoriesPage] = useState(1);
  const accumulatedSubCategoriesRef = useRef([]);
  const accumulatedBrandsRef = useRef([]);
  const accumulatedUomsRef = useRef([]);
  const accumulatedCategoriesRef = useRef([]);

  // Subcategories based on selected categories
  const { data: subCategoriesData = [], isLoading: subCategoriesLoading } =
    useQuery({
      queryKey: ["subcategoriesByIds", selectedCategories, subCategoriesPage],
      queryFn: async ({ queryKey }) => {
        const [, categories, page] = queryKey;
        if (!categories || categories.length === 0) {
          return { data: [], page: page };
        }

        const categoryIds = categories.map((cat) => cat.id);
        const res = await categoryService.getSubcategoriesByIds(
          categoryIds,
          page,
          10
        );
        return {
          data: res.data,
          page: page,
          categoryIds: categoryIds,
          currentPageLength: res.data.length,
        };
      },
      keepPreviousData: true,
      enabled: selectedCategories && selectedCategories.length > 0,
      select: (data) => {
        // Normalize data to use id consistently
        const normalizedData = data.data.map((item) => ({
          ...item,
          id: item.id, // Map id for MongoDB consistency
        }));

        // If it's page 1 or categories changed, return fresh data
        if (data.page === 1) {
          accumulatedSubCategoriesRef.current = normalizedData;
          return {
            data: normalizedData,
            currentPageLength: data.currentPageLength,
          };
        }
        // If it's a load more (page > 1), append to previous data
        const previousData = accumulatedSubCategoriesRef.current || [];
        const existingIds = previousData.map((item) => item.id);
        const newUniqueData = normalizedData.filter(
          (item) => !existingIds.includes(item.id)
        );
        const combinedData = [...previousData, ...newUniqueData];
        accumulatedSubCategoriesRef.current = combinedData;
        return {
          data: combinedData,
          currentPageLength: data.currentPageLength,
        };
      },
    });
  const subCategories = subCategoriesData?.data || [];
  const subCategoriesHasMore =
    (subCategoriesData?.currentPageLength || 0) === 10;

  // Compute subcategories data with selected items included
  const subCategoriesWithSelected = useMemo(() => {
    if (!subCategories) return [];

    // Get existing IDs to avoid duplicates - handle both id and id properties
    const existingIds = subCategories.map((subCat) => subCat.id || subCat.id);

    // Add any selected items that might be missing from the query data
    const missingSelected = selectedSubCategories.filter((selected) => {
      const selectedId = selected.id || selected.id;
      return !existingIds.includes(selectedId);
    });

    console.log("subCategoriesWithSelected debug:", {
      subCategories: subCategories,
      selectedSubCategories: selectedSubCategories,
      existingIds: existingIds,
      missingSelected: missingSelected,
      result: [...subCategories, ...missingSelected],
    });

    return [...subCategories, ...missingSelected];
  }, [subCategories, selectedSubCategories]);

  // Brands
  const { data: brandsData = [], isLoading: brandsLoading } = useQuery({
    queryKey: ["brands", brandSearchTerm, brandsPage],
    queryFn: async ({ queryKey }) => {
      const [, searchTerm, page] = queryKey;
      const res = await brandService.getBrands({
        page,
        size: 10,
        name: searchTerm || undefined,
      });
      return {
        data: res.data,
        page: page,
        searchTerm: searchTerm,
        currentPageLength: res.data.length,
      };
    },
    keepPreviousData: true,
    select: (data) => {
      // Check if this is a fresh search (page 1)
      const isNewSearch = data.page === 1;

      if (isNewSearch) {
        // Fresh data for new search
        accumulatedBrandsRef.current = data.data;
        console.log(
          `🔄 Brands Fresh Data - Accumulated: ${accumulatedBrandsRef.current.length} items`
        );
        return { data: data.data, currentPageLength: data.currentPageLength };
      }

      // Load more: append to previous data
      const previousData = accumulatedBrandsRef.current || [];
      const existingIds = previousData.map((item) => item.id); // Fixed: use item.id consistently
      const newUniqueData = data.data.filter(
        (item) => !existingIds.includes(item.id) // Fixed: use item.id consistently
      );
      const combinedData = [...previousData, ...newUniqueData];
      accumulatedBrandsRef.current = combinedData;

      return { data: combinedData, currentPageLength: data.currentPageLength };
    },
  });
  const brands = brandsData?.data || [];
  const brandsHasMore = (brandsData?.currentPageLength || 0) === 10;

  // Users
  const { data: usersData = [], isLoading: isUsersLoading } = useQuery({
    queryKey: ["users", userSearchTerm, usersPage],
    queryFn: async ({ queryKey }) => {
      const [, searchTerm, page] = queryKey;
      const res = await userService.getUsers({
        page,
        size: 10,
        searchTerm: searchTerm || undefined,
        status: "active",
      });
      return {
        data: res.users || res.data || res,
        page: page,
        searchTerm: searchTerm,
        currentPageLength: (res.users || res.data || res).length,
      };
    },
    keepPreviousData: true,
    select: (data) => {
      const isNewSearch = data.page === 1;
      const normalized = data.data.map((u) => ({
        ...u,
        id: u.id || u.id,
      }));
      if (isNewSearch) {
        accumulatedUsersRef.current = normalized;
        return { data: normalized, currentPageLength: data.currentPageLength };
      }
      const previous = accumulatedUsersRef.current || [];
      const existingIds = previous.map((i) => i.id || i.id);
      const newUnique = normalized.filter(
        (item) => !existingIds.includes(item.id)
      );
      const combined = [...previous, ...newUnique];
      accumulatedUsersRef.current = combined;
      return { data: combined, currentPageLength: data.currentPageLength };
    },
  });
  const users = usersData?.data || [];
  const usersHasMore = (usersData?.currentPageLength || 0) === 10;

  // UOMs
  const { data: uomsData = [], isLoading: uomsLoading } = useQuery({
    queryKey: ["uoms", uomSearchTerm, uomsPage],
    queryFn: async ({ queryKey }) => {
      const [, searchTerm, page] = queryKey;
      const res = await uomService.getUoms({
        page,
        size: 10,
        name: searchTerm || undefined,
      });
      return {
        data: res.data,
        page: page,
        searchTerm: searchTerm,
        currentPageLength: res.data.length,
      };
    },
    keepPreviousData: true,
    select: (data) => {
      // Check if this is a fresh search (page 1)
      const isNewSearch = data.page === 1;

      // Normalize UOM data to ensure consistent id property
      const normalizedData = data.data.map((item) => ({
        ...item,
        id: item.id || item.id, // Ensure id property exists
      }));

      if (isNewSearch) {
        // Fresh data for new search
        console.log(
          `🆕 UOMs fresh search - Setting data:`,
          normalizedData.map((item) => ({ id: item.id, name: item.name }))
        );
        accumulatedUomsRef.current = normalizedData;
        return {
          data: normalizedData,
          currentPageLength: data.currentPageLength,
        };
      }

      // Load more: append to previous data
      const previousData = accumulatedUomsRef.current || [];
      console.log(
        `📚 UOMs previous accumulated data:`,
        previousData.map((item) => ({ id: item.id, name: item.name }))
      );

      const existingIds = previousData.map((item) => item.id);
      const newUniqueData = normalizedData.filter(
        (item) => !existingIds.includes(item.id)
      );
      console.log(
        `➕ UOMs new unique data to add:`,
        newUniqueData.map((item) => ({ id: item.id, name: item.name }))
      );

      const combinedData = [...previousData, ...newUniqueData];
      console.log(
        `🔗 UOMs combined data result:`,
        combinedData.map((item) => ({ id: item.id, name: item.name }))
      );

      accumulatedUomsRef.current = combinedData;
      return { data: combinedData, currentPageLength: data.currentPageLength };
    },
  });
  const uoms = uomsData?.data || [];
  const uomsHasMore = (uomsData?.currentPageLength || 0) === 10;

  // Categories
  const { data: categoriesData = [], isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories", categorySearchTerm, categoriesPage],
    queryFn: async ({ queryKey }) => {
      const [, searchTerm, page] = queryKey;
      const res = await categoryService.getCategories({
        page,
        size: 10,
        searchTerm: searchTerm || "",
      });
      return {
        data: res.data,
        page: page,
        searchTerm: searchTerm,
        currentPageLength: res.data.length,
      };
    },
    keepPreviousData: true,
    select: (data) => {
      console.log("DATA OF CATEGORIES:", data); //not logging
      // Check if this is a fresh search (page 1)
      const isNewSearch = data.page === 1;

      if (isNewSearch) {
        // Fresh data for new search
        accumulatedCategoriesRef.current = data.data;
        console.log(
          `🔄 Categories Fresh Data - Accumulated: ${accumulatedCategoriesRef.current.length} items`
        );
        return { data: data.data, currentPageLength: data.currentPageLength };
      }

      // Load more: append to previous data
      const previousData = accumulatedCategoriesRef.current || [];
      const existingIds = previousData.map((item) => item.id || item.id);
      const newUniqueData = data.data.filter(
        (item) => !existingIds.includes(item.id || item.id)
      );
      const combinedData = [...previousData, ...newUniqueData];
      accumulatedCategoriesRef.current = combinedData;

      return { data: combinedData, currentPageLength: data.currentPageLength };
    },
  });

  console.log("Categories data", categoriesData);
  const categories = categoriesData?.data || [];
  const categoriesHasMore = (categoriesData?.currentPageLength || 0) === 10;

  // Pagination and load more handlers for TanStack Query
  useEffect(() => {
    setSubCategoriesPage(1);
    accumulatedSubCategoriesRef.current = [];

    if (selectedCategories.length === 0) {
      if (!productData?.subCategory?.length) {
        setSelectedSubCategories([]);
      }
    } else {
      // Only filter subcategories if we're not in the initial load phase
      setSelectedSubCategories((prevSubCategories) => {
        // If we have productData subcategories and no previous subcategories,
        // let the productData useEffect handle setting them (initial load)
        if (
          productData?.subCategory?.length > 0 &&
          prevSubCategories.length === 0
        ) {
          return prevSubCategories; // Don't modify, let productData useEffect handle it
        }

        // Don't filter if we don't have any previous subcategories
        if (prevSubCategories.length === 0) {
          return prevSubCategories;
        }

        const selectedCategoryIds = selectedCategories.map(
          (cat) => cat.id || cat.id
        );

        console.log("Filtering subcategories:", {
          selectedCategoryIds,
          prevSubCategories,
          subcategoriesWithCategoryInfo: prevSubCategories.map((subCat) => ({
            id: subCat.id,
            name: subCat.name,
            categoryId: subCat.category?.id || subCat.category?.id,
            categoryName: subCat.category?.name,
          })),
        });

        // Keep subcategories whose parent category is still selected
        // But be more lenient - if we can't determine the parent category, keep the subcategory
        return prevSubCategories.filter((subCat) => {
          const subCatCategoryId = subCat.category?.id || subCat.category?.id;

          // If we can't determine the parent category, keep the subcategory to be safe
          if (!subCatCategoryId) {
            console.log(
              "Keeping subcategory without category info:",
              subCat.name
            );
            return true;
          }

          const shouldKeep = selectedCategoryIds.includes(subCatCategoryId);
          console.log(
            `Subcategory ${subCat.name} (category: ${subCatCategoryId}): ${shouldKeep ? "keeping" : "removing"}`
          );
          return shouldKeep;
        });
      });
    }
  }, [selectedCategories]);
  console.log("&FORM ERRORS:", form.formState.errors);
  console.log("&FORM VALUES:", form.getValues());
  useEffect(() => {
    setBrandsPage(1);
    accumulatedBrandsRef.current = [];
  }, [brandSearchTerm]);

  useEffect(() => {
    setUsersPage(1);
    accumulatedUsersRef.current = [];
  }, [userSearchTerm]);

  useEffect(() => {
    setUomsPage(1);
    accumulatedUomsRef.current = [];
  }, [uomSearchTerm]);

  useEffect(() => {
    setCategoriesPage(1);
    accumulatedCategoriesRef.current = [];
  }, [categorySearchTerm]);

  const loadMoreSubCategories = () => {
    if (subCategoriesLoading || !subCategoriesHasMore) return;
    setSubCategoriesPage((prev) => prev + 1);
  };
  const loadMoreBrands = () => {
    console.log(
      `🔽 Load More Brands clicked - Current page: ${brandsPage}, Current data length: ${brands.length}`
    );
    setBrandsPage((prev) => {
      console.log(`📄 Brands page changing from ${prev} to ${prev + 1}`);
      return prev + 1;
    });
  };
  const loadMoreUsers = () => {
    setUsersPage((prev) => prev + 1);
  };
  const loadMoreUoms = () => {
    console.log(
      `🔽 Load More UOMs clicked - Current page: ${uomsPage}, Current data length: ${uoms.length}`
    );
    if (uomsLoading || !uomsHasMore) return;
    setUomsPage((prev) => {
      console.log(`📄 UOMs page changing from ${prev} to ${prev + 1}`);
      return prev + 1;
    });
  };
  const loadMoreCategories = () => {
    console.log(
      `🔽 Load More Categories clicked - Current page: ${categoriesPage}, Current data length: ${categories.length}`
    );
    setCategoriesPage((prev) => {
      console.log(`📄 Categories page changing from ${prev} to ${prev + 1}`);
      return prev + 1;
    });
  };

  const { data: productData, isPending: isProductPending, error } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      const response = await secondHandProductService.getProductById(productId);
      if (!response?.data) {
        throw new Error("Failed to fetch product data");
      }
      return response.data;
    },
    enabled: productId !== "new" && !!productId,
    retry: false,
  });
  console.log("Fetched product data:", productData);

  useEffect(() => {
    const resetForm = () => {
      form.reset({
        mode: "update",
        name: productData.name ?? "",
        description: productData.description ?? null,
        shortDescription: productData.shortDescription ?? "",
        sku: productData.sku ?? "",
        status: productData.status ?? "active",
        condition: productData.condition ?? "good",
        userId: productData.user?.id ?? undefined,
        quantity: productData.quantity ?? 0,
        price: productData.price ?? 0,
        comparePrice: productData.comparePrice ?? 0,
        brandId: productData.brand?.id ?? undefined,
        uomId: productData.uom?.id ?? null,
        tags: productData.tags || [],
        location: productData.location || "",
        returnPolicy: productData.returnPolicy || "no return",
        dimensions: productData.dimensions || {},
        weight: productData.weight || 0,
        isFeatured: productData.isFeatured ?? false,
        categoryIds: productData.category?.map((cat) => cat.id) || [],
        subCategoryIds:
          productData.subCategory?.map((subCat) => subCat.id) || [],
      });
      if (
        productData?.medias &&
        productData.medias.length > 0 &&
        productData.medias[0].url
      ) {
        form.setValue("medias", productData.medias);
      } else {
        form.setValue("medias", []);
      }
      if (productData?.thumbnailImage?.url) {
        form.setValue("thumbnailImage", productData.thumbnailImage);
      } else {
        form.setValue("thumbnailImage", null);
      }
      // Current product data handling removed (variants not used in second-hand form)

      // Set selectedBrand for label display
      if (productData.brand) {
        setSelectedBrand({
          id: productData.brand.id,
          name: productData.brand.name || "",
        });
      } else {
        setSelectedBrand(null);
      }

      // Set selectedUser if product has user info
      if (productData.user) {
        const userObj = {
          id: productData.user.id || productData.user.id,
          name: productData.user.name || productData.user.fullName || "",
        };
        setSelectedUser(userObj);
        form.setValue("userId", userObj.id);
      } else {
        setSelectedUser(null);
      }

      // Set selectedCategories for multi-select display and append to categories data if missing
      if (productData.category && productData.category.length > 0) {
        const selectedCats = productData.category.map((cat) => ({
          id: cat.id,
          name: cat.name || "",
        }));
        setSelectedCategories(selectedCats);

        // Append missing categories to the categories data
        const existingCategoryIds = categories.map((cat) => cat.id || cat.id);
        const missingCategories = selectedCats.filter(
          (cat) => !existingCategoryIds.includes(cat.id)
        );
        if (missingCategories.length > 0) {
          accumulatedCategoriesRef.current = [
            ...categories,
            ...missingCategories,
          ];
        }
      } else {
        setSelectedCategories([]);
      }

      // Note: selectedSubCategories will be set in a separate useEffect
      // after subcategories data is loaded based on selected categories
    };
    if (productData) {
      resetForm();
    }
  }, [productData, form]);

  // Separate useEffect for handling selectedSubCategories after subcategories data loads
  useEffect(() => {
    console.log("Setting selectedSubCategories useEffect triggered:", {
      hasProductSubCategory: productData?.subCategory?.length > 0,
      productSubCategoryData: productData?.subCategory,
    });

    if (productData?.subCategory && productData.subCategory.length > 0) {
      // Use setTimeout to ensure this runs after other useEffects
      const timer = setTimeout(() => {
        const selectedSubCats = productData.subCategory.map((subCat) => {
          console.log("Processing subCat:", subCat);
          return {
            id: subCat.id,
            name: subCat.name || "",
          };
        });
        console.log("Setting selectedSubCats:", selectedSubCats);
        setSelectedSubCategories(selectedSubCats);
      }, 0);

      return () => clearTimeout(timer);
    } else {
      console.log("No product subcategories found, clearing selected");
      setSelectedSubCategories([]);
    }
  }, [productData?.subCategory]); // Remove subCategories from dependencies to prevent infinite loop

  const { control } = form;
  const navigate = useNavigate();
  const productMutation = useMutation({
    mutationFn: async (data) => {
      if (productId === "new") {
        return await secondHandProductService.createProduct(data);
      } else {
        return await secondHandProductService.updateProduct(productId, data);
      }
    },
    onSuccess: (data) => {
      if (!data.success) {
        toast.error("Failed to save product. Please try again.");
        return;
      }
      toast.success("Product saved successfully!");

      navigate({
        to: `/inventory/second-hand-products`,
        replace: true,
      });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message || "Failed to save product";
      toast.error(errorMessage);
    },
  });

  // Variant handlers removed for second-hand products
  const handleDeleteProduct = async (productId, deleteType = "soft") => {
    const actionText =
      deleteType === "hard" ? "permanently delete" : "deactivate";
    const confirmed = window.confirm(
      `Are you sure you want to ${actionText} this product? ${deleteType === "hard" ? "This action cannot be undone." : "You can reactivate it later."}`
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await secondHandProductService.deleteProduct(
        productId,
        deleteType
      );
      if (response?.success) {
        const successText =
          deleteType === "hard" ? "permanently deleted" : "deactivated";
        toast.success(`Product ${successText} successfully!`);
        navigate({ to: `/inventory/second-hand-products/`, replace: true });
      }
    } catch (error) {
      const errorMessage =
        error?.response?.data?.error?.message || "Failed to delete product";
      toast.error(errorMessage);
      return;
    }
  };

  // Test function to manually trigger accordion opening (for debugging)
  const testAccordionOpen = (type) => {
    console.log(`🧪 Testing ${type} accordion opening...`);
    if (type === "media") {
      console.log("📸 Setting isMediaOpen to true");
      setIsMediaOpen(true);
    } else if (type === "specs") {
      console.log("🔧 Setting isSpecsOpen to true");
      setIsSpecsOpen(true);
    }

    // Log current states after setting
    setTimeout(() => {
      console.log("🏠 Accordion states after test:");
      console.log("  - isMediaOpen:", isMediaOpen);
      console.log("  - isSpecsOpen:", isSpecsOpen);
    }, 100);
  };

  // Add to window for debugging (remove in production)
  if (typeof window !== "undefined") {
    window.testAccordionOpen = testAccordionOpen;
    window.handleFormErrors = handleFormErrors;
  }

  const onSubmit = async (data) => {
    // Filter out categories that don't have any corresponding subcategories selected
    let filteredCategoryIds = data.categoryIds || [];
    let filteredSubCategoryIds = data.subCategoryIds || [];

    if (filteredCategoryIds.length > 0 && filteredSubCategoryIds.length > 0) {
      // Get the category IDs that have selected subcategories
      const categoryIdsWithSubcategories = new Set();

      // Find which categories each selected subcategory belongs to
      filteredSubCategoryIds.forEach((subCategoryId) => {
        // Find the subcategory in our data to get its parent category
        const allSubCategories = subCategoriesWithSelected || [];
        const subcategory = allSubCategories.find(
          (sub) => sub.id === subCategoryId
        );

        if (subcategory && subcategory.category) {
          // If subcategory has category info, add it to the set
          const categoryId = subcategory.category.id || subcategory.category.id;
          if (categoryId) {
            categoryIdsWithSubcategories.add(categoryId);
          }
        }
      });

      // If we couldn't determine parent categories from subcategory data,
      // check which selected categories are parent of selected subcategories
      if (categoryIdsWithSubcategories.size === 0) {
        // Fallback: Get all subcategories that belong to selected categories
        const allSubCategories = subCategoriesWithSelected || [];
        filteredCategoryIds.forEach((categoryId) => {
          const hasSubcategoryInThisCategory = allSubCategories.some((sub) => {
            const subCategoryId = sub.id;
            return (
              filteredSubCategoryIds.includes(subCategoryId) &&
              (sub.category?.id === categoryId ||
                sub.category?.id === categoryId)
            );
          });

          if (hasSubcategoryInThisCategory) {
            categoryIdsWithSubcategories.add(categoryId);
          }
        });
      }

      // Filter categories to only include those with selected subcategories
      filteredCategoryIds = filteredCategoryIds.filter((categoryId) =>
        categoryIdsWithSubcategories.has(categoryId)
      );

      console.log("Category filtering:", {
        originalCategories: data.categoryIds,
        filteredCategories: filteredCategoryIds,
        selectedSubcategories: filteredSubCategoryIds,
        categoryIdsWithSubcategories: Array.from(categoryIdsWithSubcategories),
      });
    }

    let submitProductData = {
      ...data,
      brandId: data.brandId || null,
      uomId: data.uomId || null,
      thumbnailImage: data.thumbnailImage || null,
      medias: data.medias || [],
      returnPolicy: data.returnPolicy || "no return",
      dimensions: {
        length: data.dimensions?.length || 0,
        width: data.dimensions?.width || 0,
        height: data.dimensions?.height || 0,
      },
      weight: data.weight || 0,
      tags: data.tags || [],
      categoryIds: filteredCategoryIds,
      subCategoryIds: filteredSubCategoryIds,
    };

    // Remove form-only keys that the backend API doesn't recognize
    // delete submitProductData.condition;

    // Variants removed: do not include variants in the payload

    if (submitProductData.medias.length <= 0) {
      delete submitProductData.medias;
    }

    // Remove mode and id if present
    delete submitProductData.mode;
    delete submitProductData.id;

    // ✨ Remove all null, undefined, or empty string properties deeply
    const cleanObject = (obj) => {
      if (Array.isArray(obj)) {
        return obj
          .map((item) => cleanObject(item)) // clean array elements
          .filter(
            (item) =>
              item !== null &&
              item !== undefined &&
              (typeof item !== "string" || item.trim() !== "")
          );
      } else if (obj !== null && typeof obj === "object") {
        return Object.keys(obj).reduce((acc, key) => {
          const cleanedValue = cleanObject(obj[key]);
          if (
            cleanedValue !== null &&
            cleanedValue !== undefined &&
            (typeof cleanedValue !== "string" || cleanedValue.trim() !== "")
          ) {
            acc[key] = cleanedValue;
          }
          return acc;
        }, {});
      }
      return obj;
    };

    submitProductData = cleanObject(submitProductData);

    productMutation.mutate(submitProductData);
  };

  // Custom submit handler that triggers error handling for validation failures
  const handleFormSubmit = async (e) => {
    e.preventDefault();

    // Trigger validation
    const isValid = await form.trigger();

    if (!isValid) {
      // Handle errors if validation fails
      handleFormErrors(form, setIsMediaOpen, setIsSpecsOpen);
    } else {
      // If validation passes, get form data and submit
      const formData = form.getValues();
      onSubmit(formData);
    }
  };
  const userSelectData = useMemo(() => {
    const selectedUserId = form.watch("userId");
    if (selectedUserId && !users.some((u) => u.id === selectedUserId)) {
      const placeholderUser = { id: selectedUserId, name: "Loading..." };
      return [placeholderUser, ...users];
    }
    return users;
  }, [users, form.watch("userId")]);

  // Variant table and columns removed

  if (error) {
    return (
      <div className="p-4 text-red-600 bg-red-100 dark:bg-red-900/30 dark:text-red-400 rounded-lg">
        Error loading product: {error.message}
        <button 
          onClick={() => window.location.reload()} 
          className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded dark:bg-blue-700 dark:hover:bg-blue-800"
        >
          Retry
        </button>
      </div>
    );
  };

  if (productId !== "new" && isProductPending) {
    return (
      <div className="flex justify-center items-center h-64 dark:bg-gray-900">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading product details...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {" "}
      <div className="max-w-6xl mx-auto w-full px-2 sm:px-4 md:px-6 py-4 bg-gray-50 dark:bg-gray-900">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Product Detail Form
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Create and manage your product information
          </p>
        </div>
        <Form {...form}>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <form
            onSubmit={handleFormSubmit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
              }
            }}
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-6">
              {/* Basic Information */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <FaInfoCircle className="text-blue-600 dark:text-blue-400" />
                    <span>Basic Information</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel className="dark:text-gray-300">
                          Product Name *
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter product name"
                            {...field}
                            className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                          />
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Featured Product Switch */}
                  <FormField
                    control={control}
                    name="isFeatured"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                          <FormLabel>Featured Product</FormLabel>
                          <FormDescription>
                            Mark this product as featured to highlight it on the
                            homepage and category pages.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {/* Variants toggle removed for second-hand products */}

                  {/* User - Required for second-hand products */}
                  <FormField
                    control={form.control}
                    name="userId"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel>User</FormLabel>
                        <FormControl>
                          <SearchableSelect
                            value={field.value}
                            onValueChange={(id) => {
                              field.onChange(
                                typeof id === "object" && id?.id ? id.id : id
                              );
                              const obj = users.find(
                                (u) =>
                                  u.id ===
                                  (typeof id === "object" && id?.id
                                    ? id.id
                                    : id)
                              );
                              setSelectedUser(
                                obj || {
                                  id:
                                    typeof id === "object" && id?.id
                                      ? id.id
                                      : id,
                                  name: obj?.name || "",
                                }
                              );
                            }}
                            searchTerm={userSearchTerm}
                            setSearchTerm={setUserSearchTerm}
                            data={userSelectData}
                            isLoading={isUsersLoading}
                            hasMore={usersHasMore}
                            loadMore={loadMoreUsers}
                            placeholder="Select User"
                            displayProperty="name"
                            valueProperty="id"
                            disabled={productId !== "new"}
                          />
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Condition (required for second-hand products) */}
                  <FormField
                    control={control}
                    name="condition"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel>Condition</FormLabel>
                        <FormControl>
                          <Select
                            value={field.value}
                            onValueChange={(val) => field.onChange(val)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select condition" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="like new">Like New</SelectItem>
                              <SelectItem value="good">Good</SelectItem>
                              <SelectItem value="fair">Fair</SelectItem>
                              <SelectItem value="poor">Poor</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                    <FormField
                      control={control}
                      name="price"
                      render={({ field }) => (
                        <FormItem className="min-w-[180px]">
                          <FormLabel className="flex items-center gap-1">
                            Selling Price
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    className="text-muted-foreground cursor-pointer"
                                    tabIndex={0}
                                  >
                                    <FaQuestionCircle className="text-xs" />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                  <p className="text-sm max-w-xs">
                                    The price customers will actually pay. If
                                    you add an Original Price, this should be
                                    lower so buyers see the discount
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </FormLabel>

                          <FormControl>
                            <Input
                              type="number"
                              placeholder="Enter product price"
                              value={field.value || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                field.onChange(
                                  value === "" ? 0 : Number(value)
                                );
                              }}
                              /* disabled removed (variants not supported) */
                            />
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={control}
                      name="comparePrice"
                      render={({ field }) => (
                        <FormItem className="min-w-[180px]">
                          <FormLabel className="flex items-center gap-1">
                            Original Price
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    className="text-muted-foreground cursor-pointer"
                                    tabIndex={0}
                                  >
                                    <FaQuestionCircle className="text-xs" />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                  <p className="text-sm max-w-xs">
                                    (Optional) The previous or regular price of
                                    the product. It will be shown crossed out
                                    beside the Selling Price to highlight
                                    savings.{" "}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </FormLabel>

                          <FormControl>
                            <Input
                              type="number"
                              placeholder="Enter product comapre price"
                              value={field.value || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                field.onChange(
                                  value === "" ? 0 : Number(value)
                                );
                              }}
                              /* disabled removed (variants not supported) */
                            />
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={control}
                      name="quantity"
                      render={({ field }) => (
                        <FormItem className="min-w-[180px]">
                          <FormLabel>Product Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="Enter product quantity"
                              value={field.value || ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                field.onChange(
                                  value === "" ? 0 : Number(value)
                                );
                              }}
                              /* disabled removed (variants not supported) */
                            />
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Variant info removed for second-hand products */}
                </CardContent>
              </Card>
              {/* Product Categorization */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <FaTags className="text-blue-600 dark:text-blue-400" />
                    <span>Categorization</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={control}
                    name="brandId"
                    render={({ field }) => {
                      let selectData = brands;
                      let selectedObj = brands.find(
                        (b) => b.id === field.value
                      );
                      if (!selectedObj && field.value) {
                        selectedObj = selectedBrand;
                        if (selectedObj && selectedObj.id !== field.value)
                          selectedObj = null;
                        if (!selectedObj) {
                          selectedObj = { id: field.value, name: "" };
                        }
                        selectData = [selectedObj, ...brands];
                      }
                      return (
                        <FormItem className="min-w-[180px]">
                          <FormLabel>Brand</FormLabel>
                          <FormControl>
                            <SearchableSelect
                              value={field.value}
                              onValueChange={(id) => {
                                // Always store only the id (string) in form state
                                console.log(
                                  "BRAND - field.value:",
                                  field.value
                                );
                                console.log("BRAND - received id:", id);
                                console.log("BRAND - typeof id:", typeof id);
                                console.log("BRAND - id?.id:", id?.id);
                                console.log("BRAND - brands array:", brands);

                                field.onChange(
                                  typeof id === "object" && id?.id ? id.id : id
                                );
                                const obj = brands.find(
                                  (b) =>
                                    b.id ===
                                    (typeof id === "object" && id?.id
                                      ? id.id
                                      : id)
                                );
                                setSelectedBrand(
                                  obj || {
                                    id:
                                      typeof id === "object" && id?.id
                                        ? id.id
                                        : id,
                                    name: obj?.name || "",
                                  }
                                );
                              }}
                              searchTerm={brandSearchTerm}
                              setSearchTerm={setBrandSearchTerm}
                              data={selectData}
                              isLoading={brandsLoading}
                              hasMore={brandsHasMore}
                              loadMore={loadMoreBrands}
                              placeholder="Search brands..."
                              displayProperty="name"
                              valueProperty="id"
                            />
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage />
                          </div>
                        </FormItem>
                      );
                    }}
                  />

                  {/* Categories Multi-Select */}
                  <FormField
                    control={control}
                    name="categoryIds"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel>Categories</FormLabel>
                        <FormControl>
                          <SearchableMultiSelect
                            value="" // Empty string to keep SearchableSelect reset
                            searchTerm={categorySearchTerm}
                            setSearchTerm={setCategorySearchTerm}
                            data={categories}
                            isLoading={categoriesLoading}
                            hasMore={categoriesHasMore}
                            loadMore={loadMoreCategories}
                            placeholder="Search categories..."
                            displayProperty="name"
                            valueProperty="id"
                            selectedItems={selectedCategories}
                            setSelectedItems={(items) => {
                              setSelectedCategories(items);
                              // Update form field value with array of IDs
                              field.onChange(
                                items.map((item) => item.id || item.id)
                              );
                            }}
                          />
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Subcategories Multi-Select */}
                  <FormField
                    control={control}
                    name="subCategoryIds"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel>Subcategories</FormLabel>
                        <FormControl>
                          <SearchableMultiSelect
                            value="" // Empty string to keep SearchableSelect reset
                            searchTerm="" // Not using search for subcategories since they're filtered by category
                            setSearchTerm={() => {}} // No-op since we don't need search
                            data={subCategoriesWithSelected}
                            isLoading={subCategoriesLoading}
                            hasMore={subCategoriesHasMore}
                            loadMore={loadMoreSubCategories}
                            placeholder={
                              selectedCategories.length === 0
                                ? "Select categories first..."
                                : "Search subcategories..."
                            }
                            displayProperty="name"
                            valueProperty="id"
                            selectedItems={selectedSubCategories}
                            setSelectedItems={(items) => {
                              setSelectedSubCategories(items);
                              // Update form field value with array of IDs
                              field.onChange(
                                items.map((item) => item.id || item.id)
                              );
                            }}
                            disabled={selectedCategories.length === 0}
                          />
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Descriptions */}
              <Card className="lg:col-span-3">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <i className="fas fa-align-left text-blue-600"></i>
                    <span>Product Description</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1  gap-4">
                    {/* Short Description */}
                    <FormField
                      control={control}
                      name="shortDescription"
                      render={({ field }) => (
                        <FormItem className="min-w-[180px]">
                          <FormLabel>Short Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Enter a short description"
                              {...field}
                              rows={3}
                              className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-h-32 max-h-32 overflow-y-scroll resize-none dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                            />
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage>
                              <span className="text-xs text-gray-500">
                                Keep it concise and engaging
                              </span>
                            </FormMessage>
                          </div>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={control}
                      name="description"
                      render={({ field }) => (
                        <FormItem className="min-w-[180px]">
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Enter a description"
                              {...field}
                              rows={3}
                              className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-h-32 max-h-32 overflow-y-scroll resize-none dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                            />
                            {/* <SimpleEditor
                              content={
                                field.value || {
                                  type: "doc",
                                  content: [],
                                }
                              }
                              onChange={(jsonContent) =>
                                field.onChange(jsonContent)
                              }
                              placeholder="Enter detailed product description..."
                              className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-h-64  h-full max-h-96 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                            /> */}
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage>
                              <p className="text-xs text-gray-500">
                                Provide comprehensive product details
                              </p>
                            </FormMessage>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Medias & Tags */}
              <Collapsible
                open={isMediaOpen}
                onOpenChange={setIsMediaOpen}
                className="lg:col-span-3"
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <FaImages className="text-blue-600 dark:text-blue-400" />
                          <span>Media & Tags</span>
                        </div>
                        {isMediaOpen ? (
                          <FaChevronCircleUp className="text-gray-400" />
                        ) : (
                          <FaChevronCircleDown className="text-gray-400 " />
                        )}
                      </CardTitle>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <FormField
                          control={control}
                          name="thumbnailImage"
                          render={({ field }) => (
                            <FormItem className="min-w-[180px]">
                              <FormLabel>Thumbnail Image</FormLabel>
                              <FormControl>
                                <div data-field="thumbnailImage">
                                  <MediaUploader
                                    value={field.value}
                                    onChange={(files) => {
                                      if (!files || files.length === 0) {
                                        field.onChange(null);
                                        return;
                                      }
                                      field.onChange({
                                        url: files[0]?.url,
                                        altText: files[0]?.altText || "",
                                        publicId: files[0]?.publicId || "",
                                        resourceType:
                                          files[0]?.resourceType || "image",
                                      });
                                    }}
                                    fileCount={1}
                                    fileTypes={["image/*"]}
                                  />
                                </div>
                              </FormControl>
                              <div className="min-h-[1.25rem]">
                                <FormMessage />
                              </div>
                            </FormItem>
                          )}
                        />
                        <div>
                          <FormField
                            control={control}
                            name="tags"
                            render={({ field }) => (
                              <FormItem className="min-w-[180px]">
                                <FormLabel>Tags</FormLabel>
                                <FormControl>
                                  <div data-field="tags">
                                    <TagInput
                                      placeholder="Press enter or comma to add tags"
                                      {...field}
                                      onChange={(data) => {
                                        field.onChange(data);
                                      }}
                                    />
                                  </div>
                                </FormControl>
                                <div className="min-h-[1.25rem]">
                                  <FormMessage />
                                </div>
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="col-span-full">
                          <FormField
                            control={control}
                            name="medias"
                            render={({ field }) => (
                              <FormItem className="min-w-[180px] ">
                                <FormLabel>Additional Medias</FormLabel>
                                <FormControl>
                                  <div data-field="medias">
                                    <MediaUploader
                                      maxFileSizeMB={100}
                                      value={field.value}
                                      onChange={(files) => {
                                        if (!files || files.length === 0) {
                                          field.onChange([]);
                                          return;
                                        }

                                        field.onChange(
                                          files.map((file) => ({
                                            url: file?.url,
                                            altText: file?.altText || "",
                                            publicId: file?.publicId || "",
                                            resourceType:
                                              file?.resourceType || "image",
                                          }))
                                        );
                                      }}
                                      fileCount={5}
                                      fileTypes={["image/*", "video/*"]}
                                    />
                                  </div>
                                </FormControl>
                                <div className="min-h-[1.25rem]">
                                  <FormMessage />
                                </div>
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Product Specifications */}
              <Collapsible
                open={isSpecsOpen}
                onOpenChange={setIsSpecsOpen}
                className="lg:col-span-3"
              >
                <Card>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <FaCogs className="text-blue-600 dark:text-blue-400" />
                          <span>Product Specifications</span>
                        </div>
                        {isSpecsOpen ? (
                          <FaChevronCircleUp className="text-gray-400" />
                        ) : (
                          <FaChevronCircleDown className="text-gray-400" />
                        )}
                      </CardTitle>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Location */}

                        <FormField
                          control={control}
                          name="location"
                          render={({ field }) => (
                            <FormItem className="min-w-[180px]">
                              <FormLabel>Delivery Location</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Enter delivery location"
                                  {...field}
                                  className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                />
                              </FormControl>
                              <div className="min-h-[1.25rem]">
                                <FormMessage />
                              </div>
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={control}
                          name="returnPolicy"
                          render={({ field }) => (
                            <FormItem className="min-w-[180px]">
                              <FormLabel>Return Policy</FormLabel>
                              <FormControl>
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value || undefined}
                                >
                                  <SelectTrigger className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400">
                                    <SelectValue placeholder="Select return policy" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="no return">
                                      No Return
                                    </SelectItem>
                                    <SelectItem value="returnable">
                                      Returnable
                                    </SelectItem>
                                    <SelectItem value="exchangeable">
                                      Exchangeable
                                    </SelectItem>
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <div className="min-h-[1.25rem]">
                                <FormMessage />
                              </div>
                            </FormItem>
                          )}
                        />
                      </div>
                      <Separator />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                        <div className="space-y-3 md:space-y-4">
                          <h4 className="font-medium text-gray-900 dark:text-gray-300">
                            Product Details
                          </h4>
                          {/* UOM */}
                          <FormField
                            control={control}
                            name="uomId"
                            render={({ field }) => {
                              let selectData = uoms;
                              let selectedObj = uoms.find(
                                (u) => (u.id || u.id) === field.value
                              );
                              if (!selectedObj && field.value) {
                                selectedObj = {
                                  id: field.value,
                                  name: "",
                                };
                                selectData = [selectedObj, ...uoms];
                              }
                              return (
                                <FormItem className="min-w-[180px]">
                                  <FormLabel>Unit of Measure (UOM)</FormLabel>
                                  <FormControl>
                                    <SearchableSelect
                                      value={field.value || ""}
                                      onValueChange={(id) => {
                                        // Always store only the id (string) in form state
                                        field.onChange(
                                          typeof id === "object" &&
                                            (id?.id || id?.id)
                                            ? id.id || id.id
                                            : id
                                        );
                                      }}
                                      searchTerm={uomSearchTerm}
                                      setSearchTerm={setUomSearchTerm}
                                      data={selectData}
                                      isLoading={uomsLoading}
                                      hasMore={uomsHasMore}
                                      loadMore={loadMoreUoms}
                                      placeholder="Search UOMs..."
                                      displayProperty="name"
                                      valueProperty="id"
                                    />
                                  </FormControl>
                                  <div className="min-h-[1.25rem]">
                                    <FormMessage />
                                  </div>
                                </FormItem>
                              );
                            }}
                          />

                          {/* weight */}
                          <FormField
                            control={control}
                            name="weight"
                            render={({ field }) => (
                              <FormItem className="min-w-[180px]">
                                <FormLabel>Weight (in kg)</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    min={0}
                                    max={100000}
                                    placeholder="Enter weight (in kg)..."
                                    {...field}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      let updateValue = 0;
                                      if (
                                        value === "" ||
                                        !isNaN(Number(value))
                                      ) {
                                        updateValue = value;
                                      }
                                      if (updateValue < 0) {
                                        updateValue = 0;
                                      }
                                      if (updateValue > 100000) {
                                        updateValue = 100000;
                                      }
                                      field.onChange(Number(updateValue));
                                    }}
                                    className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                  />
                                </FormControl>
                                <div className="min-h-[1.25rem]">
                                  <FormMessage />
                                </div>
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="space-y-4">
                          <h4 className="font-medium text-gray-900 dark:text-gray-300">
                            Dimensions (cm)
                          </h4>
                          <FormField
                            control={control}
                            name="dimensions"
                            render={({ field }) => (
                              <FormItem>
                                <div
                                  className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"
                                  data-field="dimensions"
                                >
                                  {/* Length */}
                                  <FormItem className="min-w-0 flex-1">
                                    <FormLabel>Length</FormLabel>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        placeholder="Length"
                                        value={field.value?.length || ""}
                                        onChange={(e) =>
                                          field.onChange({
                                            ...field.value,
                                            length: e.target.value
                                              ? Number(e.target.value)
                                              : 0,
                                          })
                                        }
                                        className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-w-0 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                      />
                                    </FormControl>
                                  </FormItem>

                                  {/* Width */}
                                  <FormItem className="min-w-0 flex-1">
                                    <FormLabel>Width</FormLabel>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        placeholder="Width"
                                        value={field.value?.width || ""}
                                        onChange={(e) =>
                                          field.onChange({
                                            ...field.value,
                                            width: e.target.value
                                              ? Number(e.target.value)
                                              : 0,
                                          })
                                        }
                                        className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-w-0 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                      />
                                    </FormControl>
                                  </FormItem>

                                  {/* Height */}
                                  <FormItem className="min-w-0 flex-1">
                                    <FormLabel>Height</FormLabel>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        placeholder="Height"
                                        value={field.value?.height || ""}
                                        onChange={(e) =>
                                          field.onChange({
                                            ...field.value,
                                            height: e.target.value
                                              ? Number(e.target.value)
                                              : 0,
                                          })
                                        }
                                        className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-w-0 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                      />
                                    </FormControl>
                                  </FormItem>
                                </div>
                                <div className="min-h-[1.25rem] mt-1">
                                  <FormMessage />
                                </div>
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                      {/* Variant-specific info removed for second-hand products */}
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
              {/* Variants Management */}
              {/* Variants removed for second-hand products */}
            </div>

            <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                type="submit"
                disabled={productMutation.isPending}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-blue-700 dark:hover:bg-blue-800"
              >
                {productMutation.isPending ? "Saving..." : "Save Product"}
              </button>
              {productData?.status === "active" && (
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="mt-4 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800"
                      title="Delete Options"
                    >
                      Delete Product
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-40 p-1">
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDeleteProduct(productId, "soft");
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/30 dark:text-orange-400 rounded transition-colors"
                      >
                        Make Inactive
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDeleteProduct(productId, "hard");
                        }}
                        className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 dark:text-red-400 rounded transition-colors"
                      >
                        Delete Permanently
                      </button>
                    </div>
                  </PopoverContent>
                </Popover>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  navigate({ to: "/inventory/second-hand-products" })
                }
                className="mr-2 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </Form>
    </div>
    {/* Variant modal removed for second-hand products */}
  </>
  );
};

export default SecondHandProductDetail;
