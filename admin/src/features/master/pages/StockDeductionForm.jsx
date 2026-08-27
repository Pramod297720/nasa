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
import { Trash2, Info, Plus } from "lucide-react";
import { toast } from "react-toastify";
import productService from "@/services/productService";
import adjustmentService from "@/services/adjustmentService";
import vendorService from "@/services/vendorService";
import { Route } from "@/routes/(app)/inventory/stock-deduction/$adjustmentId";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { useNavigate } from "@tanstack/react-router";

const DEDUCTION_REASONS = [
  "Damaged Stock",
  "Stock Transfer Out",
  "Return to Vendor",
  "Inventory Adjustment",
  "Other",
];

// Zod schema for validation
const stockAdjustmentSchema = z.object({
  adjustmentType: z.literal("deduction"),
  vendorId: z.string().min(1, "Please select a vendor"),
  adjustmentReason: z.enum(
    [
      "Damaged Stock",
      "Stock Transfer Out",
      "Return to Vendor",
      "Inventory Adjustment",
      "Other",
    ],
    {
      required_error: "Please select an adjustment reason",
    },
  ),
  adjustmentDate: z.string().min(1, "Adjustment date is required"),
  note: z.string().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Product is required"),
        variantId: z.string().optional(),
        quantity: z.number().min(1, "Quantity must be at least 1"),
      }),
    )
    .min(1, "At least one item is required"),
  // NOTE: variant-required-when-product-has-variants is validated manually in
  // onSubmit (below), same as the vendor version, because the schema doesn't
  // have access to each product's variant list.
});

const StockDeductionForm = () => {
  const { adjustmentId } = Route.useLoaderData();
  const isViewMode = adjustmentId && adjustmentId !== "new";

  return (
    <div className="min-h-screen bg-background p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
            {isViewMode ? "View Stock Adjustment" : "Create Stock Deduction"}
          </h1>
          <p className="text-muted-foreground">
            {isViewMode
              ? "This is a read-only view of the stock adjustment."
              : "Deduct stock quantities to your inventory with proper tracking."}
          </p>
        </div>

        {isViewMode && (
          <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <div className="flex items-center">
              <Info className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mr-2 flex-shrink-0" />
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                <strong>Note:</strong> Stock adjustments cannot be modified once
                created. This is a read-only view.
              </p>
            </div>
          </div>
        )}

        <StockAdjustmentForm
          adjustmentId={adjustmentId}
          isViewMode={isViewMode}
        />
      </div>
    </div>
  );
};

const StockAdjustmentForm = ({ adjustmentId, isViewMode }) => {
  const navigate = useNavigate();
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

  const form = useForm({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      adjustmentType: "deduction",
      vendorId: "",
      adjustmentReason: "",
      adjustmentDate: new Date().toISOString().split("T")[0],
      note: "",
      items: [{ productId: "", variantId: "", quantity: 1, currentStock: 0 }],
    },
  });

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
    watch,
    setValue,
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  // A field is editable only when we're not viewing a past adjustment AND a
  // vendor has actually been chosen (products/variants can't resolve without one).
  const canEditItems = !isViewMode && !!selectedVendor;

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setCurrentPage(1);
      setAllProducts([]);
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
        searchTerm: vendorSearchTerm,
        status: "active",
      });
      return response.data || [];
    },
    enabled: !isViewMode,
    keepPreviousData: true,
  });
  const vendors = vendorsData;
  const vendorsHasMore = vendors.length === 10;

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

  // Populate form with existing data (runs once per fetched adjustment)
  useEffect(() => {
    if (!existingAdjustment || !isViewMode || form.formState.isDirty) return;

    const formData = {
      adjustmentType: existingAdjustment.adjustmentType,
      adjustmentReason: existingAdjustment.adjustmentReason,
      adjustmentDate: existingAdjustment.adjustmentDate.split("T")[0],
      note: existingAdjustment.note || "",
      vendorId:
        existingAdjustment.vendor?.id || existingAdjustment.vendorId || "",
      items: existingAdjustment.items.map((item) => {
        const variantId = item.variantDetails?.id || item.variant || "";
        let currentStock = 0;

        if (variantId && item.product?.variants) {
          const variant = item.product.variants.find((v) => v.id === variantId);
          currentStock = variant?.quantity || 0;
        } else if (item.product?.quantity) {
          currentStock = item.product.quantity;
        }

        return {
          productId: item.product?.id,
          variantId,
          quantity: item.quantity,
          currentStock,
        };
      }),
    };

    // Ensure the form is fully mounted before resetting
    setTimeout(() => {
      form.reset(formData);
    }, 0);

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
  }, [existingAdjustment, isViewMode, form]);

  const vendorId = watch("vendorId");

  // Fetch products for search with pagination and vendor filter.
  // Skipped entirely in view mode - the products we need are already on
  // existingAdjustment.items and were loaded into selectedProducts above.
  const {
    data: productsData,
    isLoading: productsLoading,
    isFetching,
  } = useQuery({
    queryKey: ["products-search", vendorId, debouncedSearchTerm, currentPage],
    queryFn: async () => {
      if (!vendorId) {
        throw new Error("Please select a vendor first");
      }

      const response = await productService.getProducts({
        page: currentPage,
        size: 5,
        searchTerm: debouncedSearchTerm,
        status: "active",
        vendorId,
        sortField: "name",
        sortOrder: "asc",
      });

      return {
        products: response.data.products,
        pagination: response.data.pagination,
      };
    },
    enabled: !isViewMode && !!vendorId,
    keepPreviousData: true,
  });

  // Accumulate products for load-more functionality
  useEffect(() => {
    if (productsData?.products) {
      if (currentPage === 1) {
        setAllProducts(productsData.products);
      } else {
        setAllProducts((prev) => [...prev, ...productsData.products]);
      }
    }
  }, [productsData, currentPage]);

  const loadMoreProducts = () => {
    if (productsData?.pagination?.hasMore && !isFetching) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  // Submit mutation
  const adjustmentMutation = useMutation({
    mutationFn: async (data) => {
      const filteredItems = data.items.filter(
        (item) => item.productId && item.quantity > 0,
      );

      const transformedItems = filteredItems.map((item) => {
        let variantId = "";
        if (item.variantId) {
          if (typeof item.variantId === "string") {
            variantId = item.variantId;
          } else if (typeof item.variantId === "object" && item.variantId.id) {
            variantId = String(item.variantId.id);
          }
        }

        return {
          product: item.productId,
          variant: variantId,
          quantity: item.quantity,
        };
      });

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
        to: `/inventory/stock-deduction/${data.data.id}`,
        replace: true,
      });
    },
    onError: (error) => {
      console.error("Failed to create stock adjustment:", error);
      toast.error("Failed to create stock adjustment. Please try again.");
    },
  });

  const lastProcessed = useRef({});

  // Add new row automatically when a product is selected (create mode only)
  useEffect(() => {
    if (isViewMode) return;

    const subscription = form.watch((value, { name }) => {
      if (JSON.stringify(lastProcessed.current) === JSON.stringify(value)) {
        return;
      }
      lastProcessed.current = value;

      if (name && name.includes("items") && name.includes("productId")) {
        const items = value.items || [];
        const lastItem = items[items.length - 1];

        if (lastItem && lastItem.productId) {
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

  // Ensure at least one row is always present (create mode only)
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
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
        "Please select variants for all products that have variants.",
      );

      if (firstErrorIndex !== -1 && itemRefs.current[firstErrorIndex]) {
        itemRefs.current[firstErrorIndex].scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        const errorRow = itemRefs.current[firstErrorIndex];
        errorRow.classList.add("animate-pulse", "bg-red-50", "border-red-200");
        setTimeout(() => {
          errorRow.classList.remove(
            "animate-pulse",
            "bg-red-50",
            "border-red-200",
          );
        }, 3000);
      }

      return;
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

  const isVariantSelected = (productId, variantId, currentIndex) => {
    const items = watch("items") || [];
    return items.some(
      (item, index) =>
        index !== currentIndex &&
        item.productId === productId &&
        item.variantId === variantId,
    );
  };

  if (adjustmentMutation.isLoading || loadingAdjustment) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-foreground">
            {loadingAdjustment
              ? "Loading adjustment..."
              : "Creating adjustment..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-foreground">
          {isViewMode
            ? "Stock Adjustment Details"
            : "Stock Deduction Information"}
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          {isViewMode
            ? "Review the details of this stock adjustment."
            : "Select a vendor, then fill in the details to create a new stock deduction."}
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div
              className={`grid gap-4 ${
                isViewMode
                  ? "grid-cols-1 md:grid-cols-3"
                  : "grid-cols-1 md:grid-cols-2"
              }`}
            >
              {/* Vendor Selection */}
              <FormField
                control={control}
                name="vendorId"
                render={({ field }) => {
                  if (isViewMode) {
                    return (
                      <FormItem>
                        <FormLabel className="text-foreground">
                          Vendor
                        </FormLabel>
                        <div className="px-3 py-2 bg-muted/50 border border-border rounded-md text-sm text-foreground">
                          {selectedVendor?.vendorName || "-"}
                        </div>
                      </FormItem>
                    );
                  }

                  let selectData = vendors;
                  let selectedObj = vendors.find((sc) => sc.id === field.value);

                  if (field.value && !selectedObj) {
                    selectedObj =
                      selectedVendor && selectedVendor.id === field.value
                        ? selectedVendor
                        : {
                            id: field.value,
                            vendorName: selectedVendor?.vendorName || "",
                          };

                    const existsInData = vendors.some(
                      (vendor) => vendor.id === field.value,
                    );
                    if (!existsInData) {
                      selectData = [selectedObj, ...vendors];
                    }
                  }

                  return (
                    <FormItem>
                      <FormLabel className="text-foreground">
                        Select Vendor{" "}
                        <span className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <SearchableSelect
                          value={field.value}
                          onValueChange={(id, vendor) => {
                            const newVendorId =
                              typeof id === "object" && id?.id ? id.id : id;
                            field.onChange(newVendorId);

                            const obj =
                              vendors.find((sc) => sc.id === newVendorId) ||
                              vendor;
                            setSelectedVendor(
                              obj || { id: newVendorId, vendorName: "" },
                            );

                            // Changing vendor invalidates any products/variants
                            // that were already picked for the old vendor.
                            setSearchTerm("");
                            setAllProducts([]);
                            setSelectedProducts({});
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
                          className="bg-background text-foreground border-input"
                        />
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage className="text-destructive" />
                      </div>
                    </FormItem>
                  );
                }}
              />

              {/* Adjustment Reason */}
              <FormField
                control={control}
                name="adjustmentReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">
                      Adjustment Reason{" "}
                      <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      {isViewMode ? (
                        <div className="px-3 py-2 bg-muted/50 border border-border rounded-md text-sm text-foreground">
                          {field.value || "-"}
                        </div>
                      ) : (
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={!selectedVendor}
                        >
                          <SelectTrigger className="w-full bg-background text-foreground border-input">
                            <SelectValue placeholder="Select a reason" />
                          </SelectTrigger>
                          <SelectContent className="bg-background border-border">
                            {DEDUCTION_REASONS.map((reason) => (
                              <SelectItem
                                key={reason}
                                value={reason}
                                className="hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                              >
                                {reason}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage className="text-destructive" />
                    </div>
                  </FormItem>
                )}
              />

              {isViewMode && existingAdjustment?.createdBy && (
                <div>
                  <label className="text-sm font-medium text-foreground">
                    Created By
                  </label>
                  <div className="mt-2 px-3 py-2 bg-muted/50 border border-border rounded-md text-sm text-foreground">
                    {existingAdjustment.createdBy.name}
                  </div>
                </div>
              )}
            </div>

            {/* Adjustment Date */}
            <FormField
              control={control}
              name="adjustmentDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Adjustment Date <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      {...field}
                      max={new Date().toISOString().split("T")[0]}
                      disabled={isViewMode || !selectedVendor}
                      className={`bg-background text-foreground border-input ${
                        isViewMode || !selectedVendor ? "bg-muted/50" : ""
                      }`}
                    />
                  </FormControl>
                  <div className="min-h-[1.25rem]">
                    <FormMessage className="text-destructive" />
                  </div>
                </FormItem>
              )}
            />

            {/* Note */}
            <FormField
              control={control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground">
                    Note (Optional)
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any notes..."
                      {...field}
                      rows={4}
                      className="resize-none overflow-y-auto max-h-32 bg-background text-foreground border-input"
                      disabled={isViewMode || !selectedVendor}
                    />
                  </FormControl>
                  <FormMessage className="text-destructive" />
                </FormItem>
              )}
            />
          </div>

          {/* Items Table */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-medium text-foreground m-0">
                  Items
                </h3>
                {!isViewMode && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="bg-background text-foreground hover:bg-accent hover:text-accent-foreground border-input"
                    disabled={!selectedVendor}
                    onClick={() =>
                      append({
                        productId: "",
                        variantId: "",
                        quantity: 1,
                        currentStock: 0,
                      })
                    }
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                )}
              </div>
              {!isViewMode && !selectedVendor && (
                <span className="text-sm text-muted-foreground">
                  Select a vendor to add items
                </span>
              )}
            </div>

            <div className="border border-border rounded-lg overflow-x-auto bg-card">
              <Table className="min-w-[800px]">
                <TableHeader className="bg-muted/50">
                  <TableRow className="hover:bg-muted/50">
                    <TableHead className="min-w-[220px] text-foreground">
                      Product
                    </TableHead>
                    <TableHead className="min-w-[200px] text-foreground">
                      Variant
                    </TableHead>
                    <TableHead className="min-w-[140px] text-foreground">
                      Current Stock
                    </TableHead>
                    <TableHead className="min-w-[140px] text-foreground">
                      Quantity
                    </TableHead>
                    {!isViewMode && (
                      <TableHead className="w-[80px] text-foreground">
                        Actions
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fields.map((field, index) => (
                    <TableRow
                      key={field.id}
                      ref={(el) => (itemRefs.current[index] = el)}
                      className={`${
                        variantErrors[index]
                          ? "bg-destructive/10 dark:bg-destructive/20"
                          : "hover:bg-muted/50"
                      } border-border`}
                    >
                      {/* Product Selection */}
                      <TableCell
                        className="relative"
                        style={{ overflow: "visible", zIndex: 1 }}
                      >
                        <FormField
                          control={control}
                          name={`items.${index}.productId`}
                          render={({ field: productField }) => (
                            <FormItem>
                              <FormControl>
                                <div className="space-y-2">
                                  {isViewMode ? (
                                    <div className="text-sm font-medium text-foreground">
                                      {selectedProducts[productField.value]
                                        ?.name || "Unknown Product"}
                                    </div>
                                  ) : !selectedVendor ? (
                                    <div className="text-sm text-muted-foreground italic px-3 py-2 border border-dashed border-border rounded-md">
                                      Select a vendor first
                                    </div>
                                  ) : (
                                    <SearchableSelect
                                      value={productField.value}
                                      onValueChange={(value, product) => {
                                        const id =
                                          typeof value === "object" && value?.id
                                            ? value.id
                                            : value;
                                        // This is the key fix: without storing
                                        // the full product object here,
                                        // variants/current stock can never
                                        // resolve for this row.
                                        const fullProduct =
                                          allProducts.find(
                                            (p) => p.id === id,
                                          ) || product;

                                        setSelectedProducts((prev) => ({
                                          ...prev,
                                          [id]: fullProduct,
                                        }));
                                        productField.onChange(id);

                                        if (variantErrors[index]) {
                                          setVariantErrors((prev) => {
                                            const newErrors = { ...prev };
                                            delete newErrors[index];
                                            return newErrors;
                                          });
                                        }

                                        form.setValue(
                                          `items.${index}.variantId`,
                                          "",
                                        );
                                        form.setValue(
                                          `items.${index}.currentStock`,
                                          fullProduct?.quantity || 0,
                                        );

                                        // Focus management: jump to variant if
                                        // this product has one, else quantity.
                                        setTimeout(() => {
                                          const hasVariants =
                                            fullProduct?.variants &&
                                            fullProduct.variants.length > 0;
                                          if (hasVariants) {
                                            variantRefs.current[
                                              index
                                            ]?.focus?.();
                                          } else {
                                            quantityRefs.current[
                                              index
                                            ]?.focus?.();
                                          }
                                        }, 0);
                                      }}
                                      searchTerm={searchTerm}
                                      setSearchTerm={setSearchTerm}
                                      data={(() => {
                                        const exists = allProducts.some(
                                          (p) => p.id === productField.value,
                                        );
                                        const selectedProduct =
                                          selectedProducts[productField.value];
                                        const fullProduct =
                                          allProducts.find(
                                            (p) => p.id === productField.value,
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
                                      placeholder="Search products..."
                                      showStock={true}
                                      selectedItems={watch("items").map(
                                        (item) => ({
                                          productId: item.productId,
                                          variantId: item.variantId,
                                        }),
                                      )}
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
                          control={control}
                          name={`items.${index}.variantId`}
                          render={({ field: variantField }) => {
                            const productId = watch(`items.${index}.productId`);
                            const variants = getProductVariants(productId);
                            const hasVariants = variants.length > 0;
                            const hasError = variantErrors[index];

                            if (isViewMode) {
                              return (
                                <FormItem>
                                  <FormControl>
                                    <div className="text-sm text-foreground">
                                      {variants.find(
                                        (v) => v.id === variantField.value,
                                      )?.name || "No variant"}
                                    </div>
                                  </FormControl>
                                </FormItem>
                              );
                            }

                            if (!selectedVendor) {
                              return (
                                <FormItem>
                                  <FormControl>
                                    <div className="text-sm text-muted-foreground italic">
                                      -
                                    </div>
                                  </FormControl>
                                </FormItem>
                              );
                            }

                            return (
                              <FormItem>
                                <FormControl>
                                  <div className="space-y-1">
                                    <Select
                                      onValueChange={(value) => {
                                        const safeValue =
                                          typeof value === "string"
                                            ? value
                                            : "";
                                        variantField.onChange(safeValue);

                                        if (hasError) {
                                          setVariantErrors((prev) => {
                                            const newErrors = { ...prev };
                                            delete newErrors[index];
                                            return newErrors;
                                          });
                                        }

                                        const currentStock = getCurrentStock(
                                          productId,
                                          safeValue,
                                        );
                                        form.setValue(
                                          `items.${index}.currentStock`,
                                          currentStock,
                                        );

                                        setTimeout(() => {
                                          quantityRefs.current[
                                            index
                                          ]?.focus?.();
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
                                        ref={(el) =>
                                          (variantRefs.current[index] = el)
                                        }
                                        className={
                                          hasError
                                            ? "w-full bg-background text-foreground border-input border-destructive"
                                            : "w-full bg-background text-foreground border-input"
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
                                      <SelectContent className="bg-background border-border">
                                        {variants.map((variant) => {
                                          const isSelected = isVariantSelected(
                                            productId,
                                            String(variant.id),
                                            index,
                                          );
                                          const variantValue = String(
                                            variant.id,
                                          );
                                          return (
                                            <SelectItem
                                              key={variant.id}
                                              value={variantValue}
                                              disabled={isSelected}
                                              className={
                                                isSelected
                                                  ? "opacity-50 hover:bg-accent hover:text-accent-foreground"
                                                  : "hover:bg-accent hover:text-accent-foreground"
                                              }
                                            >
                                              <div className="flex items-center justify-between w-full">
                                                <span>{variant.name}</span>
                                                {isSelected && (
                                                  <span className="text-xs text-muted-foreground ml-2">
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
                                      <p className="text-sm text-destructive flex items-center gap-1">
                                        <span>⚠</span>
                                        {hasError}
                                      </p>
                                    )}
                                    {hasVariants &&
                                      !variantField.value &&
                                      !hasError && (
                                        <p className="text-xs text-orange-500 dark:text-orange-400 flex items-center gap-1">
                                          <span>ℹ</span>
                                          Variant selection required
                                        </p>
                                      )}
                                  </div>
                                </FormControl>
                              </FormItem>
                            );
                          }}
                        />
                      </TableCell>

                      {/* Current Stock Display */}
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Info className="h-4 w-4 text-blue-500" />
                          <span className="font-medium text-foreground">
                            {(() => {
                              const formCurrentStock = watch(
                                `items.${index}.currentStock`,
                              );
                              const productId = watch(
                                `items.${index}.productId`,
                              );
                              const variantId = watch(
                                `items.${index}.variantId`,
                              );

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
                          control={control}
                          name={`items.${index}.quantity`}
                          render={({ field: quantityField }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="1"
                                  max={(() => {
                                    const productId = watch(
                                      `items.${index}.productId`,
                                    );
                                    const variantId = watch(
                                      `items.${index}.variantId`,
                                    );
                                    return getCurrentStock(
                                      productId,
                                      variantId,
                                    );
                                  })()}
                                  {...quantityField}
                                  ref={(el) =>
                                    (quantityRefs.current[index] = el)
                                  }
                                  onChange={(e) => {
                                    const productId = watch(
                                      `items.${index}.productId`,
                                    );
                                    const variantId = watch(
                                      `items.${index}.variantId`,
                                    );
                                    const max = getCurrentStock(
                                      productId,
                                      variantId,
                                    );

                                    const inputValue = Number(e.target.value);
                                    let finalValue;
                                    if (inputValue > max) {
                                      finalValue = max;
                                    } else if (inputValue < 1) {
                                      finalValue = 1;
                                    } else {
                                      finalValue = inputValue;
                                    }

                                    quantityField.onChange(finalValue);
                                  }}
                                  disabled={isViewMode || !selectedVendor}
                                  className="w-24 bg-background text-foreground border-input"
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
                              disabled={!selectedVendor}
                              onClick={() => {
                                remove(index);
                                const remainingItems = form
                                  .getValues("items")
                                  .filter((_, i) => i !== index);
                                const hasEmptyRow = remainingItems.some(
                                  (item) => !item.productId,
                                );
                                if (
                                  !hasEmptyRow &&
                                  remainingItems.length === 0
                                ) {
                                  append({
                                    productId: "",
                                    variantId: "",
                                    quantity: 1,
                                    currentStock: 0,
                                  });
                                }
                              }}
                              className="text-destructive hover:text-destructive/80 hover:bg-destructive/10"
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
            <div className="flex flex-col sm:flex-row justify-end gap-3 mt-6 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate({ to: "/inventory/stock-deduction" })}
                className="bg-background text-foreground hover:bg-accent hover:text-accent-foreground border-input"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !selectedVendor}
                className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2"></div>
                    Saving...
                  </>
                ) : (
                  "Save Deduction"
                )}
              </Button>
            </div>
          )}
        </form>
      </Form>
    </div>
  );
};

export default StockDeductionForm;
