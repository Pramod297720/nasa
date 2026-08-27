import React, { useEffect, useMemo, useState, useRef } from "react";
import MediaUploader from "../components/MediaUploader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";

const ProductDetail = () => {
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
import { set, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import VariantTable from "../components/ProductForm/VariantTable";
import { Button } from "@/components/ui/button";
import uomService from "@/services/uomService";
import brandService from "@/services/brandService";
import subCategoryService from "@/services/subCategoryService";
import categoryService from "@/services/categoryService";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Route } from "@/routes/(app)/inventory/products/$productId";
import { Spin } from "antd";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import productService from "@/services/productService";
import TagInput from "../components/tagInput/TagInput";
// TanStack Query for subcategories, brands, and UOMs with search and pagination

import {
  FaChevronCircleDown,
  FaChevronCircleUp,
  FaCogs,
  FaImages,
  FaInfoCircle,
  FaLayerGroup,
  FaQuestionCircle,
  FaTags,
} from "react-icons/fa";
import VariantFormModal from "../components/ProductForm/VariantFormModal";
import { toast } from "react-toastify";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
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
import { useAuth } from "@/auth/useAuth";
import { useNavigate } from "@tanstack/react-router";
import { productFormSchema } from "@/lib/schema/productSchema";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import SearchableMultiSelect from "@/components/SearchableSelect/SearchableMultiSelect";
import vendorService from "@/services/vendorService";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import { Trash2 } from "lucide-react";
import { FaTrashRestore } from "react-icons/fa";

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

      // Helper to safely escape CSS selectors (replace dots with escaped dots)
      const escapeSelector = (selector) => selector.replace(/\./g, "\\.");

      let errorElement;
      try {
        errorElement =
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
          // For form fields that might have wrapper divs
          document.querySelector(`[class*="${firstErrorField}"]`) ||
          document.querySelector(`[class*="${baseFieldName}"]`);
      } catch (e) {
        console.warn(`Failed to query selector for ${firstErrorField}:`, e);
        // Try with base field name only as fallback
        errorElement = document.querySelector(
          `[data-field="${baseFieldName}"]`
        );
      }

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
    const variantFields = ["variants"];
    const baseField = firstErrorField.split(".")[0];

    // Open accordions based on the error field and scroll after opening
    if (
      mediaFields.includes(firstErrorField) ||
      mediaFields.includes(baseField)
    ) {
      setIsMediaOpen && setIsMediaOpen(true);
      setTimeout(scrollToErrorField, 500);
      toast.error(`Please check the Media & Tags section: ${errorMessage}`);
    } else if (
      specsFields.includes(firstErrorField) ||
      specsFields.includes(baseField)
    ) {
      setIsSpecsOpen && setIsSpecsOpen(true);
      setTimeout(scrollToErrorField, 500);
      toast.error(
        `Please check the Product Specifications section: ${errorMessage}`
      );
    } else if (
      variantFields.includes(firstErrorField) ||
      variantFields.includes(baseField)
    ) {
      setTimeout(scrollToErrorField, 100);
      toast.error(`Please check the variants section: ${errorMessage}`);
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
  const { loggedInUser } = useAuth();

  const form = useForm({
    resolver: zodResolver(productFormSchema),
    mode: "onChange", // validate on type
    defaultValues: {
      mode: productId !== "new" ? "update" : "create",
      name: "",
      shortDescription: "",
      description: "",
      sku: "",
      status: "active",
      quantity: 0,
      price: 0,
      comparePrice: 0,
      brandId: undefined,
      vendorId: undefined,
      uomId: null,
      returnPolicy: "no return",
      returnWindowDays: 0,
      warrantyText: "",
      cashOnDeliveryAvailable: false,
      location: "",
      weight: 0,
      dimensions: {},
      tags: [],
      medias: [],
      thumbnailImage: null,
      isSecondHand: false,
      isFeatured: false,
      categoryIds: [],
      subCategoryIds: [],
    },
  });

  const [hasVariants, setHasVariants] = useState(false);
  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [isSpecsOpen, setIsSpecsOpen] = useState(false);
  const [isVariantsOpen, setIsVariantsOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);

  // Selected brand objects for label display
  const [selectedBrand, setSelectedBrand] = useState(null);

  // vendors state
  const [vendorSearchTerm, setVendorSearchTerm] = useState("");
  const [vendorsPage, setVendorsPage] = useState(1);
  // Selected vendor object for label display
  const [selectedVendor, setSelectedVendor] = useState(null);

  // Current product data state (for variants, etc.)
  const [currentProductData, setCurrentProductData] = useState({});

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
  const accumulatedVendorsRef = useRef([]);
  const accumulatedUomsRef = useRef([]);
  const accumulatedCategoriesRef = useRef([]);

  // Subcategories based on selected categories
  const {
    data: subCategoriesData = [],
    isLoading: subCategoriesLoading,
    isFetching: subCategoriesFetching,
    refetch: refetchSubCategories,
  } = useQuery({
    queryKey: ["subcategoriesByIds", selectedCategories, subCategoriesPage],
    queryFn: async ({ queryKey }) => {
      const [, categories, page] = queryKey;
      console.log("XCV: ", categories);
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
      // Normalize data to use id consistently - handle both id and id
      const normalizedData = data.data.map((item) => ({
        ...item,
        id: item.id || item.id, // Use id if exists, otherwise use id
      }));

      console.log("Normalized subcategory data:", normalizedData);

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
      return { data: combinedData, currentPageLength: data.currentPageLength };
    },
  });
  const subCategories = subCategoriesData?.data || [];
  const subCategoriesHasMore =
    (subCategoriesData?.currentPageLength || 0) === 10;

  // Compute subcategories data with selected items included
  const subCategoriesWithSelected = useMemo(() => {
    if (!subCategories) return [];

    // Get existing IDs to avoid duplicates - handle id properties
    const existingIds = subCategories.map((subCat) => subCat.id);

    // Add any selected items that might be missing from the query data
    const missingSelected = selectedSubCategories.filter((selected) => {
      const selectedId = selected.id;
      return !existingIds.includes(selectedId);
    });

    return [...subCategories, ...missingSelected];
  }, [subCategories, selectedSubCategories]);

  // Brands
  const {
    data: brandsData = [],
    isLoading: brandsLoading,
    isFetching: brandsFetching,
    refetch: refetchBrands,
  } = useQuery({
    queryKey: ["brands", brandSearchTerm, brandsPage],
    queryFn: async ({ queryKey }) => {
      const [, searchTerm, page] = queryKey;
      const res = await brandService.getBrands({
        page,
        size: 10,
        searchTerm: searchTerm || undefined,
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

  // Vendors
  const {
    data: vendorsData = [],
    isLoading: vendorsLoading,
    isFetching: vendorsFetching,
    refetch: refetchVendors,
  } = useQuery({
    queryKey: ["vendors", vendorSearchTerm, vendorsPage],
    queryFn: async ({ queryKey }) => {
      const [, searchTerm, page] = queryKey;
      const res = await vendorService.getVendors({
        searchTerm: searchTerm,
        page: page,
        size: 10,
      });
      return {
        data: res.data,
        page: page,
        searchTerm: searchTerm,
      };
    },
    keepPreviousData: true,
    select: (data) => {
      // If it's page 1 or search term changed, return fresh data
      if (data.page === 1) {
        accumulatedVendorsRef.current = data.data;
        return data.data;
      }
      // If it's a load more (page > 1), append to previous data
      const previousData = accumulatedVendorsRef.current || [];
      const existingIds = previousData.map((item) => item.id);
      const newUniqueData = data.data.filter(
        (item) => !existingIds.includes(item.id)
      );
      const combinedData = [...previousData, ...newUniqueData];
      accumulatedVendorsRef.current = combinedData;
      return combinedData;
    },
  });
  const vendors = vendorsData;
  const vendorsHasMore = vendorsData.length === 10;

  // UOMs
  const {
    data: uomsData = [],
    isLoading: uomsLoading,
    isFetching: uomsFetching,
    refetch: refetchUoms,
  } = useQuery({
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
        id: item.id, // Ensure id property exists for MongoDB
      }));

      if (isNewSearch) {
        // Fresh data for new search
        accumulatedUomsRef.current = normalizedData;
        return {
          data: normalizedData,
          currentPageLength: data.currentPageLength,
        };
      }

      // Load more: append to previous data
      const previousData = accumulatedUomsRef.current || [];

      const existingIds = previousData.map((item) => item.id);
      const newUniqueData = normalizedData.filter(
        (item) => !existingIds.includes(item.id)
      );

      const combinedData = [...previousData, ...newUniqueData];

      accumulatedUomsRef.current = combinedData;
      return { data: combinedData, currentPageLength: data.currentPageLength };
    },
  });
  const uoms = uomsData?.data || [];
  const uomsHasMore = (uomsData?.currentPageLength || 0) === 10;

  // Categories
  const {
    data: categoriesData = [],
    isLoading: categoriesLoading,
    isFetching: categoriesFetching,
    refetch: refetchCategories,
  } = useQuery({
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
      // Normalize data to use id consistently - handle both id and id
      const normalizedData = data.data.map((item) => ({
        ...item,
        id: item.id || item.id, // Use id if exists, otherwise use id
      }));

      console.log("Normalized category data:", normalizedData);

      // Check if this is a fresh search (page 1)
      const isNewSearch = data.page === 1;

      if (isNewSearch) {
        // Fresh data for new search
        accumulatedCategoriesRef.current = normalizedData;
        return {
          data: normalizedData,
          currentPageLength: data.currentPageLength,
        };
      }

      // Load more: append to previous data
      const previousData = accumulatedCategoriesRef.current || [];
      const existingIds = previousData.map((item) => item.id);
      const newUniqueData = normalizedData.filter(
        (item) => !existingIds.includes(item.id)
      );
      const combinedData = [...previousData, ...newUniqueData];
      accumulatedCategoriesRef.current = combinedData;

      return { data: combinedData, currentPageLength: data.currentPageLength };
    },
  });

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

        const selectedCategoryIds = selectedCategories.map((cat) => cat.id);

        // Keep subcategories whose parent category is still selected
        // But be more lenient - if we can't determine the parent category, keep the subcategory
        return prevSubCategories.filter((subCat) => {
          const subCatCategoryId = subCat.category?.id;

          // If we can't determine the parent category, keep the subcategory to be safe
          if (!subCatCategoryId) {
            return true;
          }

          const shouldKeep = selectedCategoryIds.includes(subCatCategoryId);
          return shouldKeep;
        });
      });
    }
  }, [selectedCategories]);

  useEffect(() => {
    setBrandsPage(1);
    accumulatedBrandsRef.current = [];
  }, [brandSearchTerm]);

  useEffect(() => {
    setUomsPage(1);
    accumulatedUomsRef.current = [];
  }, [uomSearchTerm]);

  useEffect(() => {
    setVendorsPage(1);
    accumulatedVendorsRef.current = [];
  }, [vendorSearchTerm]);

  useEffect(() => {
    setCategoriesPage(1);
    accumulatedCategoriesRef.current = [];
  }, [categorySearchTerm]);

  const loadMoreSubCategories = () => {
    if (subCategoriesLoading || !subCategoriesHasMore) return;
    setSubCategoriesPage((prev) => prev + 1);
  };
  const loadMoreBrands = () => {
    setBrandsPage((prev) => {
      return prev + 1;
    });
  };
  const loadMoreVendors = () => {
    if (vendorsLoading || !vendorsHasMore) return;
    setVendorsPage((prev) => prev + 1);
  };
  const loadMoreUoms = () => {
    if (uomsLoading || !uomsHasMore) return;
    setUomsPage((prev) => {
      return prev + 1;
    });
  };
  const loadMoreCategories = () => {
    setCategoriesPage((prev) => {
      return prev + 1;
    });
  };

  const {
    data: productData,
    isPending: isProductPending,
    error: productsError,
  } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      const response = await productService.getProductById(productId);
      if (!response?.data) {
        throw new Error("Failed to fetch product data");
      }
      return response.data;
    },
    enabled: productId !== "new" && !!productId,
    retry: false,
  });

  useEffect(() => {
    const resetForm = () => {
      form.reset({
        mode: "update",
        name: productData.name ?? "",
        description: productData.description ?? "",
        shortDescription: productData.shortDescription ?? "",
        sku: productData.sku ?? "",
        status: productData.status ?? "active",
        quantity: productData.quantity ?? 0,
        price: productData.price ?? 0,
        comparePrice: productData.comparePrice ?? 0,
        vendorId: productData.vendor?.id ?? undefined,
        brandId: productData.brand?.id ?? undefined,
        uomId: productData.uom?.id ?? null,
        tags: productData.tags || [],
        location: productData.location || "",
        returnPolicy: productData.returnPolicy || "no return",
        returnWindowDays: productData.returnWindowDays || 0,
        warrantyText: productData.warrantyText || "",
        cashOnDeliveryAvailable: productData.cashOnDeliveryAvailable ?? false,
        dimensions: productData.dimensions || {},
        weight: productData.weight || 0,
        isSecondHand: productData.isSecondHand ?? false,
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
      setHasVariants(productData.variants && productData.variants.length > 0);

      setCurrentProductData((prev) => {
        return {
          ...prev,
          ...productData,
          variants:
            productData.variants?.map((v) => ({
              ...v,
              rowId:
                v.id ||
                `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`,
            })) || [],
        };
      });

      // Set selectedBrand for label display
      if (productData.brand) {
        setSelectedBrand({
          id: productData.brand.id,
          name: productData.brand.name || "",
        });
      } else {
        setSelectedBrand(null);
      }

      // Set selectedVendor for label display
      if (productData.vendor) {
        setSelectedVendor({
          id: productData.vendor.id,
          vendorName: productData.vendor.vendorName || "",
        });
      } else {
        setSelectedVendor(null);
      }

      // Set selectedCategories for multi-select display and append to categories data if missing
      if (productData.category && productData.category.length > 0) {
        const selectedCats = productData.category.map((cat) => ({
          id: cat.id,
          name: cat.name || "",
        }));
        setSelectedCategories(selectedCats);

        // Append missing categories to the categories data
        const existingCategoryIds = categories.map((cat) => cat.id);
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
    if (productData?.subCategory && productData.subCategory.length > 0) {
      // Use setTimeout to ensure this runs after other useEffects
      const timer = setTimeout(() => {
        const selectedSubCats = productData.subCategory.map((subCat) => {
          return {
            id: subCat.id,
            name: subCat.name || "",
          };
        });
        setSelectedSubCategories(selectedSubCats);
      }, 0);

      return () => clearTimeout(timer);
    } else {
      setSelectedSubCategories([]);
    }
  }, [productData?.subCategory]); // Remove subCategories from dependencies to prevent infinite loop

  const { control, handleSubmit } = form;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const productMutation = useMutation({
    mutationFn: async (data) => {
      if (productId === "new") {
        return await productService.createProduct(data);
      } else {
        return await productService.updateProduct(productId, data);
      }
    },
    onSuccess: (data) => {
      if (!data.success) {
        toast.error("Failed to save product. Please try again.");
        return;
      }
      toast.success("Product saved successfully!");
      queryClient.invalidateQueries({ queryKey: ["products"] });
      navigate({ to: `/inventory/products`, replace: true });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message || "Failed to save product";
      toast.error(errorMessage);
    },
  });

  const updatePriceAndQuantity = () => {
    if (hasVariants && currentProductData?.variants?.length > 0) {
      const defaultVariant = currentProductData.variants.find(
        (v) => v.isDefaultVariant
      );
      if (defaultVariant) {
        form.setValue("price", defaultVariant.price);
        const totalQuantity = currentProductData.variants.reduce(
          (sum, v) => sum + (v.quantity || 0),
          0
        );
        form.setValue("quantity", totalQuantity);
      } else {
        // If no default variant, set price and quantity to 0
        form.setValue("price", 0);
        form.setValue("quantity", 0);
      }
    }
  };

  const addVariant = (variantData) => {
    setCurrentProductData((prev) => {
      let newVariant = {
        ...variantData,
        rowId:
          variantData.rowId ||
          variantData.id ||
          "temp_" + Date.now() + "_" + Math.random().toString(36).slice(2),
      };
      let variants = [...(prev.variants || []), newVariant];
      // If the new variant is default, remove default from others
      if (newVariant.isDefaultVariant) {
        variants = variants.map((v, idx) =>
          v.rowId === newVariant.rowId
            ? { ...v, isDefaultVariant: true }
            : { ...v, isDefaultVariant: false }
        );
      }
      return { ...prev, variants };
    });
    updatePriceAndQuantity();
  };

  const updateVariant = (variantData) => {
    setCurrentProductData((prev) => {
      let updatedVariants = prev.variants.map((v) =>
        v.rowId === variantData.rowId ? { ...v, ...variantData } : v
      );
      // If the updated variant is default, remove default from others
      if (variantData.isDefaultVariant) {
        updatedVariants = updatedVariants.map((v) =>
          v.rowId === variantData.rowId
            ? { ...v, isDefaultVariant: true }
            : { ...v, isDefaultVariant: false }
        );
      }
      return { ...prev, variants: updatedVariants };
    });
    updatePriceAndQuantity();
  };

  const deleteVariant = (variantId) => {
    setCurrentProductData((prev) => {
      const updatedVariants = prev.variants.filter(
        (v) => v.rowId !== variantId
      );
      return { ...prev, variants: updatedVariants };
    });
    updatePriceAndQuantity();
  };

  const onModalSubmit = (variantData, mode) => {
    if (mode === "create") {
      addVariant(variantData);
    } else if (mode === "update") {
      updateVariant(variantData);
    } else if (mode === "delete") {
      deleteVariant(variantData.rowId);
    }

    setSelectedVariant(null);
    setIsVariantDialogOpen(false);
  };

  const handleVariantDelete = (variantRowId) => {
    deleteVariant(variantRowId);
  };

  const handleDeleteProduct = async (productId) => {
    setProductToDelete(productId);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmHardDelete = async () => {
    if (!productToDelete) return;

    try {
      const response = await productService.deleteProduct(productToDelete);
      if (response?.success) {
        toast.success("Product deleted permanently");
        queryClient.invalidateQueries({ queryKey: ["products"] });
        queryClient.invalidateQueries({
          queryKey: ["product", productToDelete],
        });
        setProductToDelete(null);
        setIsDeleteModalOpen(false);
        navigate({ to: `/inventory/products`, replace: true });
      }
    } catch (error) {
      const errorMessage =
        error?.response?.data?.error?.message || "Failed to delete product";
      toast.error(errorMessage);
    }
  };

  const handleRestoreProduct = async (productId) => {
    if (!window.confirm("Are you sure you want to restore this product?"))
      return;

    try {
      // Assuming you have a restore endpoint in productService
      // If not, you'll need to add it similar to vendorService.restoreVendor
      await productService.restoreProduct(productId);
      toast.success("Product restored successfully");
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product", productId] });
    } catch (error) {
      console.error("Error restoring product:", error);
      toast.error("Failed to restore product. Please try again.");
    }
  };

  // Test function to manually trigger accordion opening (for debugging)
  const testAccordionOpen = (type) => {
    if (type === "media") {
      setIsMediaOpen(true);
    } else if (type === "specs") {
      setIsSpecsOpen(true);
    }
  };

  // Add to window for debugging (remove in production)
  if (typeof window !== "undefined") {
    window.testAccordionOpen = testAccordionOpen;
    window.handleFormErrors = handleFormErrors;
  }

  const onSubmit = async (data) => {
    console.log("=== FORM SUBMISSION DEBUG ===");
    console.log("Full form data:", data);
    console.log(
      "categoryIds type:",
      typeof data.categoryIds,
      "value:",
      data.categoryIds
    );
    console.log(
      "subCategoryIds type:",
      typeof data.subCategoryIds,
      "value:",
      data.subCategoryIds
    );
    console.log("hasVariants:", hasVariants);
    if (hasVariants && data.variants) {
      console.log("variants data:", data.variants);
    }
    console.log("=============================");

    // Check if price is 0 and show warning
    if (data.price === 0 || data.price === "0") {
      const confirmSave = window.confirm(
        "⚠️ Warning: Product price is set to 0. Are you sure you want to save this product with zero price?"
      );
      if (!confirmSave) {
        return; // Cancel save operation
      }
    }

    // Filter out categories that don't have any corresponding subcategories selected
    let filteredCategoryIds = data.categoryIds || [];
    let filteredSubCategoryIds = data.subCategoryIds || [];

    console.log("Before filtering - categoryIds:", filteredCategoryIds);
    console.log("Before filtering - subCategoryIds:", filteredSubCategoryIds);

    let submitProductData = {
      ...data,
      brandId: data.brandId || null,
      uomId: data.uomId || null,
      vendorId: data.vendorId || null,
      thumbnailImage: data.thumbnailImage || null,
      medias: data.medias || [],
      returnPolicy: data.returnPolicy || "no return",
      returnWindowDays: data.returnWindowDays || 0,
      warrantyText: data.warrantyText || "",
      cashOnDeliveryAvailable: data.cashOnDeliveryAvailable ?? false,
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

    if (hasVariants) {
      submitProductData.variants = (currentProductData?.variants || []).map(
        (variant) => {
          const { rowId, uom, uomId, ...rest } = variant;

          // Ensure id is a string, not an object
          const cleanedVariant = {
            ...rest,
            uomId: uomId || uom?.id,
          };

          // If id exists and is an object, extract the actual id
          if (cleanedVariant.id && typeof cleanedVariant.id === "object") {
            cleanedVariant.id = cleanedVariant.id.id || cleanedVariant.id.id;
          }

          console.log("Cleaned variant:", cleanedVariant);

          return cleanedVariant;
        }
      );

      console.log("All cleaned variants:", submitProductData.variants);
    }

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

    if (
      hasVariants &&
      submitProductData.variants &&
      submitProductData.variants.length > 0 &&
      !submitProductData.variants.some((v) => v.isDefaultVariant)
    ) {
      if (submitProductData.variants.length > 0) {
        submitProductData.variants[0].isDefaultVariant = true;
      } else {
        toast.error("No variants available to set as default.");
        return;
      }
    }

    productMutation.mutate(submitProductData);
  };

  // Custom submit handler that triggers error handling for validation failures
  const handleFormSubmit = async (e) => {
    e.preventDefault();

    console.log("=== BEFORE VALIDATION ===");
    const currentValues = form.getValues();
    console.log("Current form values:", currentValues);
    console.log("categoryIds:", currentValues.categoryIds);
    console.log("subCategoryIds:", currentValues.subCategoryIds);

    // Ensure categoryIds and subCategoryIds are arrays
    if (!Array.isArray(currentValues.categoryIds)) {
      console.warn(
        "categoryIds is not an array, converting:",
        currentValues.categoryIds
      );
      form.setValue(
        "categoryIds",
        currentValues.categoryIds ? [currentValues.categoryIds] : []
      );
    }
    if (!Array.isArray(currentValues.subCategoryIds)) {
      console.warn(
        "subCategoryIds is not an array, converting:",
        currentValues.subCategoryIds
      );
      form.setValue(
        "subCategoryIds",
        currentValues.subCategoryIds ? [currentValues.subCategoryIds] : []
      );
    }
    console.log("========================");

    // Trigger validation
    const isValid = await form.trigger();

    console.log("=== AFTER VALIDATION ===");
    console.log("Form is valid:", isValid);
    console.log("Form errors:", form.formState.errors);
    console.log("========================");

    if (!isValid) {
      // Handle errors if validation fails
      handleFormErrors(form, setIsMediaOpen, setIsSpecsOpen);
    } else {
      // If validation passes, get form data and submit
      const formData = form.getValues();
      onSubmit(formData);
    }
  };

  const variantsData = useMemo(() => {
    return (
      currentProductData?.variants?.map((v) => ({
        ...v,
        rowId:
          v.id ||
          v.rowId ||
          `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      })) || []
    );
  }, [currentProductData]);

  const [selectedVariant, setSelectedVariant] = React.useState(null);
  const [isVariantDialogOpen, setIsVariantDialogOpen] = React.useState(false);

  // Reset variant modal form on open/close or when switching between new/edit
  const variantModalRef = React.useRef();
  useEffect(() => {
    if (!isVariantDialogOpen && variantModalRef.current) {
      // If closed, reset modal form
      variantModalRef.current.resetForm && variantModalRef.current.resetForm();
    }
  }, [isVariantDialogOpen]);

  const variantColumns = useMemo(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <span className="text-gray-800 font-medium">
            {row.original.name}{" "}
            {row.original.isDefaultVariant && (
              <span className="text-xs text-green-600 bg-green-100 px-2 py-0.5 rounded">
                Default
              </span>
            )}
          </span>
        ),
      },
      {
        accessorKey: "price",
        header: "Price",
      },
      {
        accessorKey: "quantity",
        header: "Quantity",
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setSelectedVariant(row.original);

                setIsVariantDialogOpen(true);
              }}
            >
              Edit
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                deleteVariant(row.original.rowId);
              }}
            >
              Delete
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  if (productId !== "new" && isProductPending) {
    return (
      <Spin
        tip="Loading..."
        className="flex justify-center items-center h-full dark:bg-gray-900"
      />
    );
  }

  return (
    <>
      {" "}
      <div className="max-w-6xl mx-auto w-full px-2 sm:px-4 md:px-6 py-4 dark:bg-gray-900">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Product Detail Form
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Create and manage your product information
          </p>
        </div>
        <Form {...form}>
          <form
            onSubmit={handleFormSubmit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
              }
            }}
          >
            <fieldset
              disabled={
                productMutation.isLoading ||
                productMutation.isPending ||
                productData?.markedForDeletion
              }
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-6">
                {/* Basic Information */}
                <Card className="lg:col-span-2 dark:bg-gray-800">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 dark:text-white">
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
                          <FormLabel>Product Name</FormLabel>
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
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm dark:bg-gray-700">
                          <div className="space-y-0.5">
                            <FormLabel>Featured Product</FormLabel>
                            <FormDescription>
                              Mark this product as featured to highlight it on
                              the homepage and category pages.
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

                    <div className="flex items-center space-x-3 py-2">
                      <Switch
                        id="hasVariants"
                        checked={hasVariants}
                        onCheckedChange={setHasVariants}
                      />
                      <Label
                        htmlFor="hasVariants"
                        className="text-sm font-medium text-gray-700 cursor-pointer dark:text-gray-300"
                      >
                        This product has variants (sizes, colors, etc.)
                      </Label>
                    </div>

                    <FormField
                      control={control}
                      name="isSecondHand"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center space-x-3 py-2">
                            <Switch
                              id="isSecondHand"
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                            <FormLabel
                              htmlFor="isSecondHand"
                              className="text-sm font-medium text-gray-700 cursor-pointer dark:text-gray-300"
                            >
                              This is a second-hand product
                            </FormLabel>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* {!hasVariants && ( */}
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
                                      className="text-muted-foreground cursor-pointer dark:text-gray-300"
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
                                disabled={hasVariants}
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
                        name="comparePrice"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel className="flex items-center gap-1">
                              Original Price
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span
                                      className="text-muted-foreground cursor-pointer dark:text-gray-300"
                                      tabIndex={0}
                                    >
                                      <FaQuestionCircle className="text-xs" />
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="right">
                                    <p className="text-sm max-w-xs">
                                      (Optional) The previous or regular price
                                      of the product. It will be shown crossed
                                      out beside the Selling Price to highlight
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
                                disabled={hasVariants}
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
                                disabled={hasVariants}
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
                    {/* )} */}
                    {hasVariants && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 dark:bg-gray-700">
                        <div className="flex items-center space-x-2 text-blue-700 dark:text-blue-400">
                          <FaInfoCircle />
                          <span className="text-sm font-medium">
                            Price and quantity will be set at variant level
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
                {/* Product Categorization */}
                <Card className="dark:bg-gray-800">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 dark:text-white">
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
                            <FormLabel className="dark:text-gray-300">Brand</FormLabel>
                            <FormControl>
                              <SearchableSelect
                                value={field.value}
                                onValueChange={(id) => {
                                  // Always store only the id (string) in form state
                                  field.onChange(
                                    typeof id === "object" && id?.id
                                      ? id.id
                                      : id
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
                    <FormField
                      control={control}
                      name="vendorId"
                      render={({ field }) => {
                        let selectData = vendors;
                        let selectedObj = vendors.find(
                          (sc) => sc.id === field.value
                        );

                        // Always ensure the currently selected vendor is in the data
                        if (field.value && !selectedObj) {
                          // Try to get from selectedVendor state first
                          selectedObj =
                            selectedVendor && selectedVendor.id === field.value
                              ? selectedVendor
                              : { id: field.value, vendorName: "" };

                          // Add to selectData if not already present
                          const existsInData = vendors.some(
                            (vendor) => vendor.id === field.value
                          );
                          if (!existsInData) {
                            selectData = [selectedObj, ...vendors];
                          }
                        }

                        return (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>Vendor</FormLabel>
                            <FormControl>
                              <SearchableSelect
                                value={field.value}
                                onValueChange={(id) => {
                                  // Always store only the id (string) in form state
                                  field.onChange(
                                    typeof id === "object" && id?.id
                                      ? id.id
                                      : id
                                  );
                                  const obj = vendors.find(
                                    (sc) =>
                                      sc.id ===
                                      (typeof id === "object" && id?.id
                                        ? id.id
                                        : id)
                                  );
                                  setSelectedVendor(
                                    obj || {
                                      id:
                                        typeof id === "object" && id?.id
                                          ? id.id
                                          : id,
                                      vendorName: obj?.vendorName || "",
                                    }
                                  );
                                }}
                                searchTerm={vendorSearchTerm}
                                setSearchTerm={setVendorSearchTerm}
                                data={selectData}
                                isLoading={vendorsLoading}
                                hasMore={vendorsHasMore}
                                loadMore={loadMoreVendors}
                                placeholder="Search vendors..."
                                displayProperty="vendorName"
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
                          <FormLabel className="dark:text-gray-300">Categories</FormLabel>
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
                                console.log(
                                  "Category setSelectedItems called with:",
                                  items
                                );
                                console.log(
                                  "Mapped IDs:",
                                  items.map((item) => item.id || item.id)
                                );
                                setSelectedCategories(items);
                                // Update form field value with array of IDs - handle both id and id
                                const ids = items
                                  .map((item) => item.id || item.id)
                                  .filter(Boolean);
                                console.log("Setting categoryIds to:", ids);
                                field.onChange(ids);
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
                          <FormLabel className="dark:text-gray-300">Subcategories</FormLabel>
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
                                console.log(
                                  "Subcategory setSelectedItems called with:",
                                  items
                                );
                                console.log(
                                  "Mapped IDs:",
                                  items.map((item) => item.id || item.id)
                                );
                                setSelectedSubCategories(items);
                                // Update form field value with array of IDs - handle both id and id
                                const ids = items
                                  .map((item) => item.id || item.id)
                                  .filter(Boolean);
                                console.log("Setting subCategoryIds to:", ids);
                                field.onChange(ids);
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
                <Card className="lg:col-span-3 dark:bg-gray-800">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 dark:text-white">
                      <i className="fas fa-align-left text-blue-600 dark:text-blue-400"></i>
                      <span>Product Description</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Short Description */}
                      <FormField
                        control={control}
                        name="shortDescription"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel className="dark:text-gray-300">Short Description</FormLabel>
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
                                <span className="text-xs text-gray-500 dark:text-gray-300">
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
                            <FormLabel className="dark:text-gray-300">Description</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Enter a description"
                                {...field}
                                rows={3}
                                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-h-32 max-h-32 overflow-y-scroll resize-none dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                              />
                            </FormControl>
                            <div className="min-h-[1.25rem]">
                              <FormMessage>
                                <p className="text-xs text-gray-500 dark:text-gray-300">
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
                  <Card className="dark:bg-gray-800">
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
                            <FaChevronCircleDown className="text-gray-400" />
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
                                <FormLabel className="dark:text-gray-300">Thumbnail Image</FormLabel>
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
                                  <FormLabel className="dark:text-gray-300">Tags</FormLabel>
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
                  <Card className="dark:bg-gray-800">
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
                                <FormLabel className="dark:text-gray-300">Return Policy</FormLabel>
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

                          <FormField
                            control={control}
                            name="returnWindowDays"
                            render={({ field }) => (
                              <FormItem className="min-w-[140px]">
                                <FormLabel>Return window (days)</FormLabel>
                                <FormControl>
                                  <Input type="number" min="0" {...field} onChange={(event) => field.onChange(Number(event.target.value || 0))} className="dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={control}
                            name="warrantyText"
                            render={({ field }) => (
                              <FormItem className="min-w-[180px]">
                                <FormLabel>Warranty</FormLabel>
                                <FormControl><Input placeholder="e.g. 1 year brand warranty" {...field} className="dark:bg-gray-700 dark:border-gray-600 dark:text-white" /></FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={control}
                            name="cashOnDeliveryAvailable"
                            render={({ field }) => (
                              <FormItem className="flex min-w-[160px] flex-row items-center gap-2 space-y-0 pt-7">
                                <FormControl><input type="checkbox" checked={field.value} onChange={field.onChange} className="h-4 w-4" /></FormControl>
                                <FormLabel>Cash on delivery</FormLabel>
                              </FormItem>
                            )}
                          />

                          {/* SKU */}
                          <FormField
                            control={control}
                            name="sku"
                            render={({ field }) => (
                              <FormItem className="min-w-[180px]">
                                <FormLabel>SKU (Product Code)</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="sku"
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

                          {/* Status */}
                          <FormField
                            control={control}
                            name="status"
                            render={({ field }) => (
                              <FormItem className="min-w-[180px]">
                                <FormLabel>Status</FormLabel>
                                <FormControl>
                                  <Select
                                    onValueChange={field.onChange}
                                    value={field.value || "active"}
                                  >
                                    <SelectTrigger className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400">
                                      <SelectValue placeholder="Select status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="active">
                                        Active
                                      </SelectItem>
                                      <SelectItem value="inactive">
                                        Inactive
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
                        {!hasVariants && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                            <div className="space-y-3 md:space-y-4">
                              <h4 className="font-medium text-gray-900 text-sm md:text-base dark:text-white">
                                Product Details
                              </h4>
                              {/* UOM */}
                              <FormField
                                control={control}
                                name="uomId"
                                render={({ field }) => {
                                  let selectData = uoms;
                                  let selectedObj = uoms.find(
                                    (u) => u.id === field.value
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
                                      <FormLabel>
                                        Unit of Measure (UOM)
                                      </FormLabel>
                                      <FormControl>
                                        <SearchableSelect
                                          value={field.value || ""}
                                          onValueChange={(id) => {
                                            // Always store only the id (string) in form state
                                            field.onChange(
                                              typeof id === "object" && id?.id
                                                ? id.id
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
                            <div className="border-t border-gray-200 dark:border-gray-700 pt-6 rounded-lg border border-gray-200 dark:border-gray-700">
                              <dt className="font-medium text-gray-900 dark:text-white">
                                Dimensions (cm)
                              </dt>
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
                        )}
                        {hasVariants && (
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 dark:bg-gray-700">
                            <div className="flex items-center space-x-2 text-yellow-700 dark:text-yellow-400">
                              <i className="fas fa-info-circle"></i>
                              <span className="text-sm font-medium">
                                UOM, weight, and dimensions will be set at
                                variant level
                              </span>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
                {/* Variants Management */}
                {hasVariants && (
                  <Collapsible
                    open={isVariantsOpen}
                    onOpenChange={setIsVariantsOpen}
                    className="lg:col-span-3"
                  >
                    <Card className="dark:bg-gray-800">
                      <CollapsibleTrigger asChild>
                        <CardHeader className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                          <CardTitle className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <FaLayerGroup className="text-blue-600" />
                              <span>Variants</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Button
                                size="sm"
                                className="!rounded-button whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-700 dark:hover:bg-blue-800"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  setSelectedVariant(null);
                                  setIsVariantDialogOpen(true);
                                }}
                              >
                                Add Variant
                              </Button>
                              {isVariantsOpen ? (
                                <FaChevronCircleUp className="text-gray-400" />
                              ) : (
                                <FaChevronCircleDown className="text-gray-400" />
                              )}
                            </div>
                          </CardTitle>
                        </CardHeader>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <CardContent>
                          <div className="overflow-x-auto -mx-3 md:mx-0">
                            <VariantTable
                              columns={variantColumns}
                              data={variantsData}
                            />
                          </div>
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                )}
              </div>
            </fieldset>

            {/* Button Container */}
            <div className="flex items-center justify-between dark:border-b dark:border-gray-700 px-4 pb-4 border-t mt-6 pt-4">
              {productData?.markedForDeletion === true ||
              !!productData?.deletionDate ? null : (
                <div className="flex items-center space-x-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate({ to: "/inventory/products" })}
                    className="mr-2 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                  >
                    Cancel
                  </Button>

                  <Button type="submit" disabled={productMutation.isPending}>
                    {productMutation.isPending ? "Saving..." : "Save Product"}
                  </Button>
                </div>
              )}

              {/* Right side: Restore or Delete actions */}
              {productData &&
              (productData.markedForDeletion ||
                productData.deletionDate ||
                productData.deletedAt) ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.preventDefault();
                    handleRestoreProduct(productData.id || productData.id);
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/30 dark:text-orange-400 rounded transition-colors"
                  title="Restore Product"
                >
                  <FaTrashRestore className="h-4 w-4 mr-2" />
                  Restore Product
                </Button>
              ) : (
                productData?.status === "active" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-gray-400 hover:text-red-600 transition-colors dark:text-gray-200 dark:hover:bg-gray-700"
                    disabled={productMutation.isPending}
                    title="Delete Permanently"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteProduct(productData.id || productData.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Permanently
                  </Button>
                )
              )}
            </div>

            {/* Confirm Delete Modal for permanent delete */}
            <ConfirmDeleteModal
              isOpen={isDeleteModalOpen}
              onClose={() => {
                setIsDeleteModalOpen(false);
                setProductToDelete(null);
              }}
              onConfirm={handleConfirmHardDelete}
              itemName="product"
            />
          </form>
        </Form>
      </div>
      <VariantFormModal
        ref={variantModalRef}
        isOpen={isVariantDialogOpen}
        setIsOpen={(open) => {
          setIsVariantDialogOpen(open);
          if (!open) setSelectedVariant(null);
        }}
        selectedVariant={selectedVariant}
        handleModalSubmit={onModalSubmit}
        handleVariantDelete={handleVariantDelete}
      />
    </>
  );
};

export default ProductDetail;
