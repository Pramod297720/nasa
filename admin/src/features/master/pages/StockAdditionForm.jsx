import React, { useEffect, useState, useRef } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Spin } from "antd";
import { Trash2, Info, Plus } from "lucide-react";
import { toast } from "react-toastify";
import productService from "@/services/productService";
import adjustmentService from "@/services/adjustmentService";
import vendorService from "@/services/vendorService";
import { Route } from "@/routes/(app)/inventory/stock-addition/$adjustmentId";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { useNavigate } from "@tanstack/react-router";
import { USERROLES } from "@/utils/constants";

const ADDITION_REASONS = [
  "Returned Stock",
  "Stock Transfer In",
  "Purchase Stock",
  "Inventory Adjustment",
  "Other",
];

// Zod schema for validation
const stockAdjustmentSchema = z.object({
  adjustmentType: z.literal("addition"),
  vendorId: z.string().min(1, "Please select a vendor"),
  adjustmentReason: z
    .string()
    .refine(
      (val) =>
        [
          "Returned Stock",
          "Stock Transfer In",
          "Purchase Stock",
          "Inventory Adjustment",
          "Other",
        ].includes(val),
      {
        message: "Please select an adjustment reason",
      }
    ),
  adjustmentDate: z.string().min(1, "Adjustment date is required"),
  note: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Product is required"),
        variantId: z.string().optional(),
        quantity: z.number().min(1, "Quantity must be at least 1"),
      })
    )
    .min(1, "At least one item is required")
    .superRefine((items, ctx) => {
      // Custom validation to check if variants are required
      items.forEach((item, index) => {
        // This will be validated in the component since we need access to selectedProducts
        // The actual validation happens in the onSubmit function
      });
    }),
});

const StockAdditionForm = () => {
  const { adjustmentId } = Route.useLoaderData();
  const isViewMode = adjustmentId && adjustmentId !== "new";

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {isViewMode ? "View Stock Addition" : "Create Stock Addition"}
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            {isViewMode
              ? "This is a read-only view of the stock addition."
              : "Add stock quantities to your inventory with proper tracking."}
          </p>
        </div>

        {isViewMode && (
          <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center">
              <Info className="h-5 w-5 text-yellow-600 mr-2" />
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> Stock adjustments cannot be modified once
                created. This is a read-only view.
              </p>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <StockAdjustmentForm
            adjustmentId={adjustmentId}
            isViewMode={isViewMode}
          />
        </div>
      </div>
    </div>
  );
};

const StockAdjustmentForm = ({ adjustmentId, isViewMode }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [selectedProducts, setSelectedProducts] = useState({});
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [allProducts, setAllProducts] = useState([]);
  const [variantErrors, setVariantErrors] = useState({});

  // Vendor state
  const [vendorSearchTerm, setVendorSearchTerm] = useState("");
  const [vendorsPage, setVendorsPage] = useState(1);
  const itemRefs = useRef([]);
  const quantityRefs = useRef([]);
  const variantRefs = useRef([]);
  const navigate = useNavigate();

  const form = useForm({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      adjustmentType: "addition",
      vendorId: "",
      adjustmentReason: "",
      adjustmentDate: new Date().toISOString().split("T")[0],
      note: "",
      items: [{ productId: "", variantId: "", quantity: 1, currentStock: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setCurrentPage(1); // Reset page when search changes
      setAllProducts([]); // Clear existing products when search changes
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Vendors query
  const {
    data: vendorsData = [],
    isLoading: vendorsLoading,
    isFetching: vendorsFetching,
  } = useQuery({
    queryKey: ["vendors", vendorSearchTerm, vendorsPage],
    queryFn: async () => {
      const response = await vendorService.getVendors({
        pageIndex: vendorsPage - 1,
        pageSize: 10,
        searchTerm: vendorSearchTerm, // Include search term even if empty
        status: "active",
      });
      return response.data || [];
    },
    keepPreviousData: true,
  });
  const vendors = vendorsData;
  const vendorsHasMore = vendors.length === 10;

  // Reset vendors page when search term changes
  useEffect(() => {
    setVendorsPage(1);
  }, [vendorSearchTerm]);

  const loadMoreVendors = () => {
    if (vendorsHasMore && !vendorsFetching) {
      setVendorsPage((prev) => prev + 1);
    }
  };

  // Fetch existing adjustment data if viewing
  const { data: existingAdjustment, isLoading: loadingAdjustment } = useQuery({
    queryKey: ["adjustment", adjustmentId],
    queryFn: async () => {
      const response = await adjustmentService.getAdjustmentById(adjustmentId);
      return response.data;
    },
    enabled: adjustmentId !== "new" && !!adjustmentId && isViewMode,
  });

  // Populate form with existing data
  useEffect(() => {
    if (existingAdjustment && isViewMode) {
      const formData = {
        adjustmentType: existingAdjustment.adjustmentType,
        vendorId:
          existingAdjustment.vendor?.id || existingAdjustment.vendorId || "",
        adjustmentReason: existingAdjustment?.adjustmentReason,
        adjustmentDate: existingAdjustment?.adjustmentDate.split("T")[0], // Format date for input
        note: existingAdjustment?.note || "",
        items: existingAdjustment.items.map((item) => {
          // Get current stock from variant or product
          let currentStock = 0;
          if (item.variant && item.product?.variants) {
            const variant = item.product.variants.find(
              (v) => v.id === item.variant
            );
            currentStock = variant?.quantity || 0;
          } else if (item.product?.quantity) {
            currentStock = item.product.quantity;
          }

          return {
            productId: item.product.id,
            variantId: item.variant || "",
            quantity: item.quantity,
            currentStock: currentStock,
          };
        }),
      };

      form.reset(formData);

      // Set selected vendor if available
      if (existingAdjustment.vendor) {
        setSelectedVendor(existingAdjustment.vendor);
      }

      const productMap = {};
      existingAdjustment.items.forEach((item) => {
        if (item.product) {
          productMap[item.product.id] = item.product;
        }
      });
      setSelectedProducts(productMap);
    }
  }, [existingAdjustment, isViewMode, form]);

  const {
    data: productsData,
    isLoading: productsLoading,
    isFetching,
  } = useQuery({
    queryKey: ["products-search", debouncedSearchTerm, currentPage],
    queryFn: async () => {
      // Get selected vendor ID from form
      const selectedVendorId = form.getValues("vendorId");
      if (!selectedVendorId) {
        throw new Error("Please select a vendor first");
      }
      console.log("selectedVendorId:", selectedVendorId);

      const response = await productService.getProducts({
        page: currentPage,
        size: 5, // Page size of 5
        searchTerm: debouncedSearchTerm,
        status: "active",
        vendorId: selectedVendorId, // Use selected vendor instead of logged in user's vendor
        sortField: "name",
        sortOrder: "asc",
      });

      return response.data;
    },
    enabled: !!form.getValues("vendorId"),
    keepPreviousData: true,
  });

  // Accumulate products for load more functionality
  useEffect(() => {
    console.log("productsData xcv:", productsData);
    if (productsData?.products) {
      if (currentPage === 1) {
        setAllProducts(productsData.products);
      } else {
        setAllProducts((prev) => [...prev, ...productsData.products]);
      }
    }
  }, [productsData, currentPage]);

  // Load more products function
  const loadMoreProducts = () => {
    if (productsData?.pagination?.hasMore && !isFetching) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  // Submit mutation
  const adjustmentMutation = useMutation({
    mutationFn: async (data) => {
      // Filter out empty rows
      const filteredItems = data.items.filter(
        (item) => item.productId && item.quantity > 0
      );

      // Transform data for backend - rename productId to product and variantId to variant
      const transformedItems = filteredItems.map((item) => ({
        product: item.productId,
        variant: item.variantId || "",
        quantity: item.quantity,
      }));

      const adjustmentData = {
        ...data,
        items: transformedItems,
      };

      return await adjustmentService.createAdjustment(adjustmentData);
    },
    onSuccess: (data) => {
      toast.success("Stock adjustment created successfully!");
      form.reset();
      navigate({
        to: `/inventory/stock-addition/${data.data.id}`,
        replace: true,
      });
    },
    onError: (error) => {
      console.error("Failed to create stock adjustment:", error);
      toast.error("Failed to create stock adjustment. Please try again.");
    },
  });

  // Add new row automatically when product is selected (only in create mode)
  useEffect(() => {
    if (isViewMode) return; // Don't add rows in view mode

    const subscription = form.watch((value, { name }) => {
      if (name && name.includes("items") && name.includes("productId")) {
        const items = value.items || [];
        const lastItem = items[items.length - 1];

        // Add a new row if the last row has a product selected
        if (lastItem && lastItem.productId) {
          // Check if there's already an empty row at the end
          const hasEmptyRow = items.some((item) => !item.productId);
          if (!hasEmptyRow) {
            append({
              productId: "",
              variantId: "",
              quantity: 1,
              currentStock: 0,
            });
          }
        }
      }
    });
    return () => subscription.unsubscribe();
  }, [form.watch, append, isViewMode]);

  // Ensure at least one row is always present (only in create mode)
  useEffect(() => {
    if (!isViewMode && fields.length === 0) {
      append({
        productId: "",
        variantId: "",
        quantity: 1,
        currentStock: 0,
      });
    }
  }, [fields.length, append, isViewMode]);

  const onSubmit = async (data) => {
    setVariantErrors({});

    const errors = {};
    let hasVariantError = false;
    let firstErrorIndex = -1;

    data.items.forEach((item, index) => {
      if (item.productId) {
        const product = selectedProducts[item.productId];
        const hasVariants = product?.variants && product.variants.length > 0;

        if (hasVariants && !item.variantId) {
          errors[index] = "Variant selection is required for this product";
          hasVariantError = true;
          if (firstErrorIndex === -1) {
            firstErrorIndex = index;
          }
        }
      }
    });

    if (hasVariantError) {
      setVariantErrors(errors);
      toast.error(
        "Please select variants for all products that have variants."
      );

      // Scroll to first error
      if (firstErrorIndex !== -1 && itemRefs.current[firstErrorIndex]) {
        itemRefs.current[firstErrorIndex].scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        // Add highlight effect
        const errorRow = itemRefs.current[firstErrorIndex];
        errorRow.classList.add("animate-pulse", "bg-red-50", "border-red-200");
        setTimeout(() => {
          errorRow.classList.remove(
            "animate-pulse",
            "bg-red-50",
            "border-red-200"
          );
        }, 3000);
      }

      return; // Don't submit the form
    }

    adjustmentMutation.mutate(data);
  };

  const getProductVariants = (productId) => {
    const product = selectedProducts[productId];
    return product?.variants || [];
  };

  const getCurrentStock = (productId, variantId) => {
    const product = selectedProducts[productId];
    if (variantId && product?.variants) {
      const variant = product.variants.find((v) => v.id === variantId);
      return variant?.quantity || 0;
    }
    return product?.quantity || 0;
  };

  // Helper functions to check if product/variant is already selected
  const isVariantSelected = (productId, variantId, currentIndex) => {
    const items = form.watch("items") || [];
    return items.some(
      (item, index) =>
        index !== currentIndex &&
        item.productId === productId &&
        item.variantId === variantId
    );
  };

  if (adjustmentMutation.isLoading || loadingAdjustment) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 dark:border-white mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">
            {loadingAdjustment ? "Loading adjustment..." : "Creating adjustment..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {isViewMode
            ? "Stock Adjustment Details"
            : "Stock Addition Information"}
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          {isViewMode
            ? "Review the details of this stock adjustment."
            : "Fill in the details to create a new stock addition."}
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            {/* Vendor Selection - Required for Admin Portal */}
            <FormField
              control={form.control}
              name="vendorId"
              render={({ field }) => {
                let selectData = vendors;
                let selectedObj = vendors.find((sc) => sc.id === field.value);

                // Always ensure the currently selected vendor is in the data
                if (field.value && !selectedObj) {
                  // Try to get from selectedVendor state first
                  selectedObj =
                    selectedVendor && selectedVendor.id === field.value
                      ? selectedVendor
                      : {
                          id: field.value,
                          vendorName: selectedVendor?.vendorName || "",
                        };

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
                    <FormLabel>
                      Select Vendor <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <div className="dark:bg-gray-800 dark:border-gray-700 rounded-md">
                        <SearchableSelect
                          value={field.value}
                          onValueChange={(id, vendor) => {
                            // Always store only the id (string) in form state
                            const vendorId =
                              typeof id === "object" && id?.id ? id.id : id;
                            field.onChange(vendorId);

                            // Find the vendor object and set selectedVendor state
                            const obj =
                              vendors.find((sc) => sc.id === vendorId) || vendor;
                            setSelectedVendor(
                              obj || { id: vendorId, vendorName: "" }
                            );

                            // Clear product search and selected products when vendor changes
                            setSearchTerm("");
                            setAllProducts([]);
                            setSelectedProducts({});
                            // Reset form items
                            form.setValue("items", [
                              {
                                productId: "",
                                variantId: "",
                                quantity: 1,
                                currentStock: 0,
                              },
                            ]);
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
                          disabled={isViewMode}
                          className="dark:bg-gray-800 dark:text-white dark:border-gray-700"
                          dropdownClassName="dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                          itemClassName="dark:hover:bg-gray-700"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            {/* First Row - Full Width Fields */}
            <div
              className={`grid gap-4 ${isViewMode ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2"}`}
            >
              <FormField
                control={form.control}
                name="adjustmentReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="dark:text-gray-200">
                      Adjustment Reason <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Select
                        key={field.value}
                        onValueChange={(value) => {
                          if (value) {
                            field.onChange(value);
                          }
                        }}
                        className="dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                        value={field.value}
                        disabled={isViewMode}
                      >
                        <SelectTrigger className="w-full dark:bg-gray-800 dark:border-gray-700 dark:text-white">
                          <SelectValue placeholder="Select reason" className="dark:text-white" />
                        </SelectTrigger>
                        <SelectContent>
                          {ADDITION_REASONS.map((reason) => (
                            <SelectItem 
                              key={reason} 
                              value={reason}
                              className="dark:hover:bg-gray-700 dark:focus:bg-gray-700"
                            >
                              {reason}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <div className="min-h-[1.25rem">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="adjustmentDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Adjustment Date <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        {...field}
                        max={new Date().toISOString().split("T")[0]}
                        disabled={isViewMode}
                        className="dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              {/* Created By field - only show in view mode */}
              {/* Created By field - only show in view mode */}
              {isViewMode && existingAdjustment?.createdBy && (
                <FormField
                  control={form.control}
                  name="createdBy"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-gray-200">Created By</FormLabel>
                      <FormControl>
                        <Input
                          disabled
                          value={`${existingAdjustment.createdBy.name} ${
                            existingAdjustment?.createdBy?.role ===
                              USERROLES.ADMIN ||
                            existingAdjustment?.createdBy?.role ===
                              USERROLES.SUPERADMIN
                              ? "(Admin)"
                              : ""
                          }
                          `}
                          className="bg-gray-100 cursor-not-allowed"
                        />
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        {" "}
                        {/* ✓ Add this div */}
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
              )}
            </div>

            {/* Second Row - Full Width Note */}
            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="dark:text-gray-200">Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any notes about this adjustment"
                      {...field}
                      rows={3}
                      className="resize-none overflow-y-auto max-h-32 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                      disabled={isViewMode}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Items Table */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex flex-col w-full gap-2 md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-row items-center gap-2">
                    <h3 className="text-lg font-medium text-gray-900 m-0 dark:text-gray-200">
                      Items
                    </h3>
                    {!isViewMode && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-2"
                        onClick={() =>
                          append({
                            productId: "",
                            variantId: "",
                            quantity: 1,
                            currentStock: 0,
                          })
                        }
                      >
                        <Plus className="h-4 w-4" />
                        Add New Row
                      </Button>
                    )}
                  </div>
                  {!isViewMode && (
                    <span className="text-sm text-gray-500 block md:inline-block mt-1 md:mt-0">
                      Add products and their quantities
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="border rounded-lg overflow-x-auto bg-white dark:border-gray-700">
              <Table className="min-w-[800px]">
                <TableHeader className="bg-gray-50 dark:bg-gray-800">
                  <TableRow className="dark:border-gray-700">
                    <TableHead className="min-w-[200px] font-medium dark:text-gray-300">
                      Product
                    </TableHead>
                    <TableHead className="min-w-[200px] font-medium dark:text-gray-300">
                      Variant
                    </TableHead>
                    <TableHead className="min-w-[200px] font-medium dark:text-gray-300">
                      Current Stock
                    </TableHead>
                    <TableHead className="min-w-[200px] font-medium dark:text-gray-300">
                      Quantity
                    </TableHead>
                    {!isViewMode && (
                      <TableHead className="min-w-[200px] font-medium dark:text-gray-300">
                        Actions
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody className="dark:bg-gray-900">
                  {fields.map((field, index) => (
                    <TableRow
                      key={field.id}
                      ref={(el) => (itemRefs.current[index] = el)}
                      className={`${variantErrors[field.id] ? 'bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500' : ''} transition-colors dark:border-gray-700 dark:hover:bg-gray-800/50`}
                    >
                      {/* Product Selection */}
                      <TableCell
                        className="relative"
                        style={{ overflow: "visible", zIndex: 1 }}
                      >
                        <FormField
                          control={form.control}
                          name={`items.${index}.productId`}
                          render={({ field: productField }) => (
                            <FormItem>
                              <FormControl>
                                <div className="space-y-2">
                                  {isViewMode ? (
                                    <div className="text-sm font-medium">
                                      {selectedProducts[productField.value]
                                        ?.name || "Unknown Product"}
                                    </div>
                                  ) : (
                                    <SearchableSelect
                                      value={productField.value}
                                      onValueChange={(value, product) => {
                                        // Prefer the product from allProducts if available (for variants)
                                        const fullProduct =
                                          allProducts.find(
                                            (p) => p.id === value
                                          ) || product;
                                        setSelectedProducts((prev) => ({
                                          ...prev,
                                          [value]: fullProduct,
                                        }));
                                        productField.onChange(value);

                                        // Clear variant errors for this row
                                        if (variantErrors[index]) {
                                          setVariantErrors((prev) => {
                                            const newErrors = { ...prev };
                                            delete newErrors[index];
                                            return newErrors;
                                          });
                                        }

                                        // Reset variant selection
                                        form.setValue(
                                          `items.${index}.variantId`,
                                          ""
                                        );
                                        // Set current stock
                                        form.setValue(
                                          `items.${index}.currentStock`,
                                          fullProduct.quantity || 0
                                        );

                                        // Focus the variant select if variants exist, else focus quantity
                                        setTimeout(() => {
                                          const product =
                                            allProducts.find(
                                              (p) => p.id === value
                                            ) || product;
                                          const hasVariants =
                                            product?.variants &&
                                            product.variants.length > 0;
                                          if (hasVariants) {
                                            if (
                                              variantRefs.current[index] &&
                                              variantRefs.current[index].focus
                                            ) {
                                              variantRefs.current[
                                                index
                                              ].focus();
                                            }
                                          } else {
                                            if (
                                              quantityRefs.current[index] &&
                                              quantityRefs.current[index].focus
                                            ) {
                                              quantityRefs.current[
                                                index
                                              ].focus();
                                            }
                                          }
                                        }, 0);
                                      }}
                                      searchTerm={searchTerm}
                                      setSearchTerm={setSearchTerm}
                                      data={(() => {
                                        // If the selected value is not in allProducts, add it to the front
                                        const exists = allProducts.some(
                                          (p) => p.id === productField.value
                                        );
                                        let selectedProduct =
                                          selectedProducts[productField.value];
                                        // Prefer the allProducts version if it exists (for variants)
                                        const fullProduct =
                                          allProducts.find(
                                            (p) => p.id === productField.value
                                          ) || selectedProduct;
                                        if (
                                          !exists &&
                                          productField.value &&
                                          fullProduct
                                        ) {
                                          return [fullProduct, ...allProducts];
                                        }
                                        return allProducts;
                                      })()}
                                      isLoading={productsLoading || isFetching}
                                      hasMore={
                                        productsData?.pagination?.hasMore
                                      }
                                      loadMore={loadMoreProducts}
                                      placeholder={
                                        !form.getValues("vendorId")
                                          ? "Please select a vendor first..."
                                          : "Search products..."
                                      }
                                      disabled={!form.getValues("vendorId")}
                                      showStock={true}
                                      selectedItems={form
                                        .watch("items")
                                        .map((item) => ({
                                          productId: item.productId,
                                          variantId: item.variantId,
                                        }))}
                                      currentIndex={index}
                                    />
                                  )}
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </TableCell>

                      {/* Variant Selection */}
                      <TableCell>
                        <FormField
                          control={form.control}
                          name={`items.${index}.variantId`}
                          render={({ field: variantField }) => {
                            const productId = form.watch(
                              `items.${index}.productId`
                            );
                            const variants = getProductVariants(productId);
                            const hasVariants = variants.length > 0;
                            const hasError = variantErrors[index];
                            //console.log("variants for product", productId, variants);

                            return (
                              <FormItem>
                                <FormControl>
                                  {isViewMode ? (
                                    <div className="text-sm">
                                      {variants.find(
                                        (v) => v.id === variantField.value
                                      )?.name || "No variant"}
                                    </div>
                                  ) : (
                                    <div className="space-y-1">
                                      <Select
                                        ref={(el) =>
                                          (variantRefs.current[index] = el)
                                        }
                                        onValueChange={(value) => {
                                          console.log(
                                            "selected vairnat:",
                                            value
                                          );
                                          // Always set variantId to a string (never undefined)
                                          const safeValue =
                                            typeof value === "string"
                                              ? value
                                              : "";
                                          variantField.onChange(safeValue);
                                          // Clear error when variant is selected
                                          if (hasError) {
                                            setVariantErrors((prev) => {
                                              const newErrors = { ...prev };
                                              delete newErrors[index];
                                              return newErrors;
                                            });
                                          }
                                          // Update current stock for variant
                                          const currentStock = getCurrentStock(
                                            productId,
                                            safeValue
                                          );
                                          form.setValue(
                                            `items.${index}.currentStock`,
                                            currentStock
                                          );
                                          // Focus the quantity field after selecting variant
                                          setTimeout(() => {
                                            if (
                                              quantityRefs.current[index] &&
                                              quantityRefs.current[index].focus
                                            ) {
                                              quantityRefs.current[
                                                index
                                              ].focus();
                                            }
                                          }, 0);
                                        }}
                                        value={
                                          typeof variantField.value === "string"
                                            ? variantField.value
                                            : ""
                                        }
                                        disabled={!hasVariants}
                                      >
                                        <SelectTrigger
                                          className={
                                            hasError
                                              ? "border-red-500 focus:border-red-500"
                                              : ""
                                          }
                                        >
                                          <SelectValue
                                            placeholder={
                                              hasVariants
                                                ? "Select variant"
                                                : "No variants"
                                            }
                                          />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {variants.map((variant) => {
                                            console.log(
                                              "my varrints:",
                                              variants
                                            );
                                            const isSelected =
                                              isVariantSelected(
                                                productId,
                                                String(variant.id),
                                                index
                                              );
                                            const variantValue =
                                              String(variant.id) || "";
                                            return (
                                              <SelectItem
                                                key={variant.id}
                                                value={variantValue}
                                                disabled={isSelected}
                                                className={
                                                  isSelected ? "opacity-50" : ""
                                                }
                                              >
                                                <div className="flex items-center justify-between w-full">
                                                  <span>{variant.name}</span>
                                                  {isSelected && (
                                                    <span className="text-xs text-gray-500 ml-2">
                                                      Already selected
                                                    </span>
                                                  )}
                                                </div>
                                              </SelectItem>
                                            );
                                          })}
                                        </SelectContent>
                                      </Select>
                                      {hasError && (
                                        <p className="text-sm text-red-600 flex items-center gap-1">
                                          <span className="text-red-500">
                                            ⚠
                                          </span>
                                          {hasError}
                                        </p>
                                      )}
                                      {hasVariants &&
                                        !variantField.value &&
                                        !hasError && (
                                          <p className="text-xs text-orange-600 flex items-center gap-1">
                                            <span className="text-orange-500">
                                              ℹ
                                            </span>
                                            Variant selection required
                                          </p>
                                        )}
                                    </div>
                                  )}
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            );
                          }}
                        />
                      </TableCell>

                      {/* Current Stock Display */}
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Info className="h-4 w-4 text-blue-500" />
                          <span className="font-medium">
                            {(() => {
                              const formCurrentStock = form.watch(
                                `items.${index}.currentStock`
                              );
                              const productId = form.watch(
                                `items.${index}.productId`
                              );
                              const variantId = form.watch(
                                `items.${index}.variantId`
                              );

                              // In view mode, calculate current stock from selected products if form value is 0 or undefined
                              if (
                                isViewMode &&
                                (!formCurrentStock || formCurrentStock === 0) &&
                                productId
                              ) {
                                return getCurrentStock(productId, variantId);
                              }

                              return formCurrentStock || 0;
                            })()}
                          </span>
                        </div>
                      </TableCell>

                      {/* Quantity Input */}
                      <TableCell>
                        <FormField
                          control={form.control}
                          name={`items.${index}.quantity`}
                          render={({ field: quantityField }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="1"
                                  {...quantityField}
                                  ref={(el) =>
                                    (quantityRefs.current[index] = el)
                                  }
                                  onChange={(e) =>
                                    quantityField.onChange(
                                      Number(e.target.value)
                                    )
                                  }
                                  disabled={isViewMode}
                                  className="w-24 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </TableCell>

                      {/* Actions */}
                      {!isViewMode && (
                        <TableCell>
                          {fields.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => remove(index)}
                              disabled={isViewMode}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Submit Buttons */}
          {!isViewMode && (
            <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t">
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 flex items-center justify-center"
                disabled={adjustmentMutation.isLoading}
              >
                {adjustmentMutation.isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Creating...
                  </>
                ) : (
                  "Create Stock Adjustment"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  form.reset({
                    adjustmentType: "addition",
                    adjustmentReason:
                      existingAdjustment?.adjustmentReason || "",
                    adjustmentDate: new Date().toISOString().split("T")[0],
                    note: "",
                    items: [
                      {
                        productId: "",
                        variantId: "",
                        quantity: 1,
                        currentStock: 0,
                      },
                    ],
                  });
                  setSelectedProducts({});
                  setSearchTerm("");
                  setAllProducts([]);
                }}
              >
                Reset Form
              </Button>
            </div>
          )}
        </form>
      </Form>
    </div>
  );
};

export default StockAdditionForm;
