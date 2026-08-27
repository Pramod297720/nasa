// import React, { useEffect, useState, useRef } from "react";
// import { useForm, useFieldArray } from "react-hook-form";
// import { zodResolver } from "@hookform/resolvers/zod";
// import { z } from "zod";
// import {
//   Form,
//   FormField,
//   FormItem,
//   FormLabel,
//   FormControl,
//   FormMessage,
// } from "@/components/ui/form";
// import { Input } from "@/components/ui/input";
// import { Button } from "@/components/ui/button";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";
// import { Textarea } from "@/components/ui/textarea";
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from "@/components/ui/table";
// import { useMutation, useQuery } from "@tanstack/react-query";
// import { Spin } from "antd";
// import { Trash2, Info, Plus } from "lucide-react";
// import { toast } from "react-toastify";
// import productService from "@/services/productService";
// import adjustmentService from "@/services/adjustmentService";
// import { Route } from "@/routes/(app)/inventory/stock-deduction/$adjustmentId";
// import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
// import { useAuth } from "@/auth/useAuth";
// import { useNavigate } from "@tanstack/react-router";

// const DEDUCTION_REASONS = [
//   "Damaged Stock",
//   "Stock Transfer Out",
//   "Return to Vendor",
//   "Inventory Adjustment",
//   "Other",
// ];

// // Zod schema for validation
// const stockAdjustmentSchema = z.object({
//   adjustmentType: z.literal("deduction"),
//   adjustmentReason: z.enum(
//     [
//       "Damaged Stock",
//       "Stock Transfer Out",
//       "Return to Vendor",
//       "Inventory Adjustment",
//       "Other",
//     ],
//     {
//       required_error: "Please select an adjustment reason",
//     }
//   ),
//   adjustmentDate: z.string().min(1, "Adjustment date is required"),
//   note: z.string().optional(),
//   items: z
//     .array(
//       z.object({
//         productId: z.string().min(1, "Product is required"),
//         variantId: z.string().optional(),
//         quantity: z.number().min(1, "Quantity must be at least 1"),
//       })
//     )
//     .min(1, "At least one item is required")
//     .superRefine((items, ctx) => {
//       // Custom validation to check if variants are required
//       items.forEach((item, index) => {
//         // This will be validated in the component since we need access to selectedProducts
//         // The actual validation happens in the onSubmit function
//       });
//     }),
// });

// const StockDeductionForm = () => {
//   const { adjustmentId } = Route.useLoaderData();
//   const isViewMode = adjustmentId && adjustmentId !== "new";

//   return (
//     <div className="min-w-0 p-4 bg-gray-50">
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-gray-900 mb-2">
//           {isViewMode ? "View Stock Adjustment" : "Create Stock Deduction"}
//         </h1>
//         <p className="text-gray-600">
//           {isViewMode
//             ? "This is a read-only view of the stock adjustment."
//             : "Deduct stock quantities to your inventory with proper tracking."}
//         </p>
//       </div>

//       {isViewMode && (
//         <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
//           <div className="flex items-center">
//             <Info className="h-5 w-5 text-yellow-600 mr-2" />
//             <p className="text-sm text-yellow-800">
//               <strong>Note:</strong> Stock adjustments cannot be modified once
//               created. This is a read-only view.
//             </p>
//           </div>
//         </div>
//       )}

//       <StockAdjustmentForm
//         adjustmentId={adjustmentId}
//         isViewMode={isViewMode}
//       />
//     </div>
//   );
// };

// const StockAdjustmentForm = ({ adjustmentId, isViewMode }) => {
//   const navigate = useNavigate();
//   const { loggedInUser } = useAuth();
//   const [searchTerm, setSearchTerm] = useState("");
//   const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
//   const [selectedProducts, setSelectedProducts] = useState({});
//   const [currentPage, setCurrentPage] = useState(1);
//   const [allProducts, setAllProducts] = useState([]);
//   const [variantErrors, setVariantErrors] = useState({});
//   const itemRefs = useRef([]);

//   const form = useForm({
//     resolver: zodResolver(stockAdjustmentSchema),
//     defaultValues: {
//       adjustmentType: "deduction",
//       adjustmentReason: "",
//       adjustmentDate: new Date().toISOString().split("T")[0],
//       note: "",
//       items: [{ productId: "", variantId: "", quantity: 1, currentStock: 0 }],
//     },
//   });

//   const { fields, append, remove } = useFieldArray({
//     control: form.control,
//     name: "items",
//   });

//   // Debounce search term
//   useEffect(() => {
//     const timer = setTimeout(() => {
//       setDebouncedSearchTerm(searchTerm);
//       setCurrentPage(1); // Reset page when search changes
//       if (searchTerm) {
//         setAllProducts([]);
//       }
//     }, 500);

//     return () => clearTimeout(timer);
//   }, [searchTerm]);

//   // Fetch existing adjustment data if viewing
//   const { data: existingAdjustment, isLoading: loadingAdjustment } = useQuery({
//     queryKey: ["adjustment", adjustmentId],
//     queryFn: async () => {
//       const response = await adjustmentService.getAdjustmentById(adjustmentId);
//       return response.data;
//     },
//     enabled: adjustmentId !== "new" && !!adjustmentId && isViewMode,
//   });

//   // Populate form with existing data
//   useEffect(() => {
//     if (existingAdjustment && isViewMode) {
//       console.log("📥 Loading existing adjustment:", existingAdjustment);
//       const formData = {
//         adjustmentType: existingAdjustment.adjustmentType,
//         adjustmentReason: existingAdjustment.adjustmentReason,
//         adjustmentDate: existingAdjustment.adjustmentDate.split("T")[0],
//         note: existingAdjustment.note || "",
//         items: existingAdjustment.items.map((item, index) => {
//           console.log(`📦 Processing item ${index}:`, item);
//           // Get variant ID from variantDetails if available, otherwise from variant
//           const variantId = item.variantDetails?.id || item.variant || "";
//           console.log(`🔍 Variant ID for item ${index}:`, variantId);

//           let currentStock = 0;
//           if (variantId && item.product?.variants) {
//             const variant = item.product.variants.find(
//               (v) => v.id === variantId
//             );
//             currentStock = variant?.quantity || 0;
//             console.log(
//               `📊 Found variant stock for ${variantId}:`,
//               currentStock
//             );
//           } else if (item.product?.quantity) {
//             currentStock = item.product.quantity;
//             console.log(`📊 Using product stock:`, currentStock);
//           }

//           const formItem = {
//             productId: item?.product?.id,
//             variantId: variantId,
//             quantity: item.quantity,
//             currentStock: currentStock,
//           };
//           console.log(`✅ Form item ${index}:`, formItem);
//           return formItem;
//         }),
//       };
//       console.log("📋 Final form data:", formData);

//       form.reset(formData);

//       // Set selected products for display
//       const productMap = {};
//       existingAdjustment.items.forEach((item) => {
//         if (item.product) {
//           productMap[item.product.id] = item.product; // Use product.id as key
//         }
//       });
//       setSelectedProducts(productMap);
//     }
//   }, [existingAdjustment, isViewMode, form]);

//   // Fetch products for search with pagination and vendor filter
//   const {
//     data: productsData,
//     isLoading: productsLoading,
//     isFetching,
//   } = useQuery({
//     queryKey: ["products-search", debouncedSearchTerm, currentPage],
//     queryFn: async () => {
//       // Get logged in user's vendor ID from auth context
//       if (!loggedInUser?.vendor?.id) {
//         throw new Error("User vendor information not available");
//       }

//       const response = await productService.getProducts({
//         page: currentPage,
//         size: 5, // Page size of 5
//         searchTerm: debouncedSearchTerm ? debouncedSearchTerm : undefined,
//         status: "active",
//         vendorId: loggedInUser.vendor.id, // Set vendorId to logged in user's vendor
//         sortField: "name",
//         sortOrder: "asc",
//       });

//       return {
//         products: response.data.products,
//         pagination: response.data.pagination,
//       };
//     },
//     enabled: !!loggedInUser?.vendor?.id,
//     keepPreviousData: true,
//   });

//   // Accumulate products for load more functionality
//   useEffect(() => {
//     console.log("xcv Products data:", productsData);
//     if (productsData?.products) {
//       if (currentPage === 1) {
//         setAllProducts(productsData.products);
//       } else {
//         setAllProducts((prev) => [...prev, ...productsData.products]);
//       }
//     }
//   }, [productsData, currentPage]);

//   // Load more products function
//   const loadMoreProducts = () => {
//     if (productsData?.pagination?.hasMore && !isFetching) {
//       setCurrentPage((prev) => prev + 1);
//     }
//   };

//   // Submit mutation
//   const adjustmentMutation = useMutation({
//     mutationFn: async (data) => {
//       // Filter out empty rows
//       const filteredItems = data.items.filter(
//         (item) => item.productId && item.quantity > 0
//       );

//       // Transform data for backend - rename productId to product and variantId to variant
//       const transformedItems = filteredItems.map((item) => ({
//         product: item.productId,
//         variant: item.variantId || undefined,
//         quantity: item.quantity,
//       }));

//       const adjustmentData = {
//         ...data,
//         items: transformedItems,
//       };

//       return await adjustmentService.createAdjustment(adjustmentData);
//     },
//     onSuccess: (data) => {
//       toast.success("Stock adjustment created successfully!");
//       form.reset();
//       navigate({
//         to: `/inventory/stock-deduction/${data.data.id}`,
//         replace: true,
//       });
//     },
//     onError: (error) => {
//       console.error("Failed to create stock adjustment:", error);
//       toast.error("Failed to create stock adjustment. Please try again.");
//     },
//   });

//   // Add new row automatically when product is selected (only in create mode)
//   useEffect(() => {
//     if (isViewMode) return; // Don't add rows in view mode

//     const subscription = form.watch((value, { name }) => {
//       if (name && name.includes("items") && name.includes("productId")) {
//         const items = value.items || [];
//         const lastItem = items[items.length - 1];

//         // Add a new row if the last row has a product selected
//         if (lastItem && lastItem.productId) {
//           // Check if there's already an empty row at the end
//           const hasEmptyRow = items.some((item) => !item.productId);
//           if (!hasEmptyRow) {
//             append({
//               productId: "",
//               variantId: "",
//               quantity: 1,
//               currentStock: 0,
//             });
//           }
//         }
//       }
//     });
//     return () => subscription.unsubscribe();
//   }, [form.watch, append, isViewMode]);

//   // Ensure at least one row is always present (only in create mode)
//   useEffect(() => {
//     if (!isViewMode && fields.length === 0) {
//       append({
//         productId: "",
//         variantId: "",
//         quantity: 1,
//         currentStock: 0,
//       });
//     }
//   }, [fields.length, append, isViewMode]);

//   const onSubmit = async (data) => {
//     // Clear previous variant errors
//     setVariantErrors({});

//     // Custom validation for variants
//     const errors = {};
//     let hasVariantError = false;
//     let firstErrorIndex = -1;

//     data.items.forEach((item, index) => {
//       if (item.productId) {
//         const product = selectedProducts[item.productId];
//         const hasVariants = product?.variants && product.variants.length > 0;

//         if (hasVariants && !item.variantId) {
//           errors[index] = "Variant selection is required for this product";
//           hasVariantError = true;
//           if (firstErrorIndex === -1) {
//             firstErrorIndex = index;
//           }
//         }
//       }
//     });

//     if (hasVariantError) {
//       setVariantErrors(errors);
//       toast.error(
//         "Please select variants for all products that have variants."
//       );

//       // Scroll to first error
//       if (firstErrorIndex !== -1 && itemRefs.current[firstErrorIndex]) {
//         itemRefs.current[firstErrorIndex].scrollIntoView({
//           behavior: "smooth",
//           block: "center",
//         });

//         // Add highlight effect
//         const errorRow = itemRefs.current[firstErrorIndex];
//         errorRow.classList.add("animate-pulse", "bg-red-50", "border-red-200");
//         setTimeout(() => {
//           errorRow.classList.remove(
//             "animate-pulse",
//             "bg-red-50",
//             "border-red-200"
//           );
//         }, 3000);
//       }

//       return; // Don't submit the form
//     }

//     adjustmentMutation.mutate(data);
//   };

//   const getProductVariants = (productId) => {
//     const product = selectedProducts[productId];
//     return product?.variants || [];
//   };

//   const getCurrentStock = (productId, variantId) => {
//     const product = selectedProducts[productId];
//     if (variantId && product?.variants) {
//       const variant = product.variants.find((v) => v.id === variantId);
//       return variant?.quantity || 0;
//     }
//     return product?.quantity || 0;
//   };

//   // Helper functions to check if product/variant is already selected
//   const isVariantSelected = (productId, variantId, currentIndex) => {
//     const items = form.watch("items") || [];
//     return items.some(
//       (item, index) =>
//         index !== currentIndex &&
//         item.productId === productId &&
//         item.variantId === variantId
//     );
//   };

//   if (adjustmentMutation.isLoading || loadingAdjustment) {
//     return (
//       <Spin
//         tip={
//           loadingAdjustment ? "Loading adjustment..." : "Creating adjustment..."
//         }
//         className="flex justify-center items-center h-full"
//       />
//     );
//   }

//   return (
//     <div className="bg-white p-6 rounded-lg shadow-sm border">
//       <div className="mb-6">
//         <h2 className="text-lg font-semibold text-gray-900">
//           {isViewMode
//             ? "Stock Adjustment Details"
//             : "Stock Deduction Information"}
//         </h2>
//         <p className="text-sm text-gray-600 mt-1">
//           {isViewMode
//             ? "Review the details of this stock adjustment."
//             : "Fill in the details to create a new stock deduction."}
//         </p>
//       </div>

//       <Form {...form}>
//         <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
//           {/* Basic Information */}
//           <div className="space-y-4">
//             {/* First Row - Full Width Fields */}
//             <div
//               className={`grid gap-4 ${isViewMode ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2"}`}
//             >
//               <FormField
//                 control={form.control}
//                 name="adjustmentReason"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel>
//                       Adjustment Reason <span className="text-red-500">*</span>
//                     </FormLabel>
//                     <FormControl>
//                       <Select
//                         onValueChange={(value) => {
//                           if (value) {
//                             field.onChange(value);
//                           }
//                         }}
//                         value={field.value}
//                         disabled={isViewMode}
//                       >
//                         <SelectTrigger className="w-full">
//                           <SelectValue placeholder="Select reason" />
//                         </SelectTrigger>
//                         <SelectContent>
//                           {DEDUCTION_REASONS.map((reason) => (
//                             <SelectItem key={reason} value={reason}>
//                               {reason}
//                             </SelectItem>
//                           ))}
//                         </SelectContent>
//                       </Select>
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               <FormField
//                 control={form.control}
//                 name="adjustmentDate"
//                 render={({ field }) => (
//                   <FormItem>
//                     <FormLabel>
//                       Adjustment Date <span className="text-red-500">*</span>
//                     </FormLabel>
//                     <FormControl>
//                       <Input
//                         type="date"
//                         {...field}
//                         max={new Date().toISOString().split("T")[0]}
//                         disabled={isViewMode}
//                       />
//                     </FormControl>
//                     <FormMessage />
//                   </FormItem>
//                 )}
//               />

//               {/* Created By field - only show in view mode */}
//               {isViewMode && existingAdjustment?.createdBy && (
//                 <div>
//                   <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
//                     Created By
//                   </label>
//                   <div className="mt-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm">
//                     {existingAdjustment.createdBy.name}
//                   </div>
//                 </div>
//               )}
//             </div>

//             {/* Second Row - Full Width Note */}
//             <FormField
//               control={form.control}
//               name="note"
//               render={({ field }) => (
//                 <FormItem>
//                   <FormLabel>Note (Optional)</FormLabel>
//                   <FormControl>
//                     <Textarea
//                       placeholder="Add any notes..."
//                       {...field}
//                       rows={5}
//                       className="resize-none overflow-y-auto max-h-32"
//                       disabled={isViewMode}
//                     />
//                   </FormControl>
//                   <FormMessage />
//                 </FormItem>
//               )}
//             />
//           </div>

//           {/* Items Table */}
//           <div className="space-y-4">
//             <div className="flex items-center justify-between">
//               <h3 className="text-lg font-medium text-gray-900">Items</h3>
//               <div className="flex items-center gap-3">
//                 {!isViewMode && (
//                   <Button
//                     type="button"
//                     variant="outline"
//                     size="sm"
//                     className="flex items-center gap-2"
//                     onClick={() =>
//                       append({
//                         productId: "",
//                         variantId: "",
//                         quantity: 1,
//                         currentStock: 0,
//                       })
//                     }
//                   >
//                     <Plus className="h-4 w-4" />
//                     Add New Row
//                   </Button>
//                 )}
//               </div>
//             </div>
//             <div className="border rounded-lg overflow-hidden bg-white">
//               <Table className="border border-gray-200">
//                 <TableHeader>
//                   <TableRow className="bg-gray-50">
//                     <TableHead className="w-[300px] font-medium px-4 py-2 border-b border-gray-200">
//                       Product
//                     </TableHead>
//                     <TableHead className="w-[200px] font-medium px-4 py-2 border-b border-gray-200">
//                       Variant
//                     </TableHead>
//                     <TableHead className="w-[120px] font-medium px-4 py-2 border-b border-gray-200">
//                       Current Stock
//                     </TableHead>
//                     <TableHead className="w-[120px] font-medium px-4 py-2 border-b border-gray-200">
//                       Quantity
//                     </TableHead>
//                     {!isViewMode && (
//                       <TableHead className="w-[80px] font-medium px-4 py-2 border-b border-gray-200">
//                         Actions
//                       </TableHead>
//                     )}
//                   </TableRow>
//                 </TableHeader>
//                 <TableBody>
//                   {fields.map((field, index) => (
//                     <TableRow
//                       key={field.id}
//                       ref={(el) => (itemRefs.current[index] = el)}
//                       className={
//                         variantErrors[index] ? "border-red-200 bg-red-50" : ""
//                       }
//                     >
//                       {/* Product Selection */}
//                       <TableCell
//                         className="relative"
//                         style={{ overflow: "visible", zIndex: 1 }}
//                       >
//                         <FormField
//                           control={form.control}
//                           name={`items.${index}.productId`}
//                           render={({ field: productField }) => (
//                             <FormItem>
//                               <FormControl>
//                                 <div className="space-y-2">
//                                   {isViewMode ? (
//                                     <div className="text-sm font-medium">
//                                       {selectedProducts[productField.value]
//                                         ?.name || "Unknown Product"}
//                                     </div>
//                                   ) : (
//                                     <SearchableSelect
//                                       value={productField.value}
//                                       onValueChange={(value, product) => {
//                                         // Always store only the id (string) in form state
//                                         const id =
//                                           typeof value === "object" && value?.id
//                                             ? value.id
//                                             : value;
//                                         setSelectedProducts((prev) => ({
//                                           ...prev,
//                                           [id]: product,
//                                         }));
//                                         productField.onChange(id);

//                                         // Clear variant errors for this row
//                                         if (variantErrors[index]) {
//                                           setVariantErrors((prev) => {
//                                             const newErrors = { ...prev };
//                                             delete newErrors[index];
//                                             return newErrors;
//                                           });
//                                         }

//                                         // Reset variant selection
//                                         form.setValue(
//                                           `items.${index}.variantId`,
//                                           ""
//                                         );
//                                         // Set current stock
//                                         form.setValue(
//                                           `items.${index}.currentStock`,
//                                           product.quantity || 0
//                                         );
//                                       }}
//                                       searchTerm={searchTerm}
//                                       setSearchTerm={setSearchTerm}
//                                       data={(() => {
//                                         console.log(allProducts, "xcvz");
//                                         const exists = allProducts.some(
//                                           (p) => p.id === productField.value
//                                         );
//                                         let selectedProduct =
//                                           selectedProducts[productField.value];
//                                         const fullProduct =
//                                           allProducts.find(
//                                             (p) => p.id === productField.value
//                                           ) || selectedProduct;
//                                         if (
//                                           !exists &&
//                                           productField.value &&
//                                           fullProduct
//                                         ) {
//                                           return [fullProduct, ...allProducts];
//                                         }
//                                         return allProducts;
//                                       })()}
//                                       isLoading={productsLoading || isFetching}
//                                       hasMore={
//                                         productsData?.pagination?.hasMore
//                                       }
//                                       loadMore={loadMoreProducts}
//                                       placeholder="Search products..."
//                                       showStock={true}
//                                       selectedItems={form
//                                         .watch("items")
//                                         .map((item) => ({
//                                           productId: item.productId,
//                                           variantId: item.variantId,
//                                         }))}
//                                       currentIndex={index}
//                                     />
//                                   )}
//                                 </div>
//                               </FormControl>
//                               <FormMessage />
//                             </FormItem>
//                           )}
//                         />
//                       </TableCell>

//                       {/* Variant Selection */}
//                       <TableCell>
//                         <FormField
//                           control={form.control}
//                           name={`items.${index}.variantId`}
//                           render={({ field: variantField }) => {
//                             const productId = form.watch(
//                               `items.${index}.productId`
//                             );
//                             const variants = getProductVariants(productId);
//                             const hasVariants = variants.length > 0;
//                             const hasError = variantErrors[index];

//                             return (
//                               <FormItem>
//                                 <FormControl>
//                                   {isViewMode ? (
//                                     <div className="text-sm">
//                                       {variants.find(
//                                         (v) => v.id === variantField.value
//                                       )?.name || "No variant"}
//                                     </div>
//                                   ) : (
//                                     <div className="space-y-1">
//                                       <Select
//                                         onValueChange={(value) => {
//                                           variantField.onChange(value);
//                                           // Clear error when variant is selected
//                                           if (hasError) {
//                                             setVariantErrors((prev) => {
//                                               const newErrors = { ...prev };
//                                               delete newErrors[index];
//                                               return newErrors;
//                                             });
//                                           }
//                                           // Update current stock for variant
//                                           const currentStock = getCurrentStock(
//                                             productId,
//                                             value
//                                           );
//                                           form.setValue(
//                                             `items.${index}.currentStock`,
//                                             currentStock
//                                           );
//                                         }}
//                                         value={variantField.value}
//                                         disabled={!hasVariants}
//                                       >
//                                         <SelectTrigger
//                                           className={
//                                             hasError
//                                               ? "border-red-500 focus:border-red-500"
//                                               : ""
//                                           }
//                                         >
//                                           <SelectValue
//                                             placeholder={
//                                               hasVariants
//                                                 ? "Select variant"
//                                                 : "No variants"
//                                             }
//                                           />
//                                         </SelectTrigger>
//                                         <SelectContent>
//                                           {variants.map((variant) => {
//                                             const isSelected =
//                                               isVariantSelected(
//                                                 productId,
//                                                 variant.id,
//                                                 index
//                                               );
//                                             return (
//                                               <SelectItem
//                                                 key={variant.id}
//                                                 value={variant.id}
//                                                 disabled={isSelected}
//                                                 className={
//                                                   isSelected ? "opacity-50" : ""
//                                                 }
//                                               >
//                                                 <div className="flex items-center justify-between w-full">
//                                                   <span>{variant.name}</span>
//                                                   {isSelected && (
//                                                     <span className="text-xs text-gray-500 ml-2">
//                                                       Already selected
//                                                     </span>
//                                                   )}
//                                                 </div>
//                                               </SelectItem>
//                                             );
//                                           })}
//                                         </SelectContent>
//                                       </Select>
//                                       {hasError && (
//                                         <p className="text-sm text-red-600 flex items-center gap-1">
//                                           <span className="text-red-500">
//                                             ⚠
//                                           </span>
//                                           {hasError}
//                                         </p>
//                                       )}
//                                       {hasVariants &&
//                                         !variantField.value &&
//                                         !hasError && (
//                                           <p className="text-xs text-orange-600 flex items-center gap-1">
//                                             <span className="text-orange-500">
//                                               ℹ
//                                             </span>
//                                             Variant selection required
//                                           </p>
//                                         )}
//                                     </div>
//                                   )}
//                                 </FormControl>
//                                 <FormMessage />
//                               </FormItem>
//                             );
//                           }}
//                         />
//                       </TableCell>

//                       {/* Current Stock Display */}
//                       <TableCell>
//                         <div className="flex items-center gap-1">
//                           <Info className="h-4 w-4 text-blue-500" />
//                           <span className="font-medium">
//                             {(() => {
//                               const formCurrentStock = form.watch(
//                                 `items.${index}.currentStock`
//                               );
//                               const productId = form.watch(
//                                 `items.${index}.productId`
//                               );
//                               const variantId = form.watch(
//                                 `items.${index}.variantId`
//                               );

//                               // In view mode, calculate current stock from selected products if form value is 0 or undefined
//                               if (
//                                 isViewMode &&
//                                 (!formCurrentStock || formCurrentStock === 0) &&
//                                 productId
//                               ) {
//                                 return getCurrentStock(productId, variantId);
//                               }

//                               return formCurrentStock || 0;
//                             })()}
//                           </span>
//                         </div>
//                       </TableCell>

//                       {/* Quantity Input */}
//                       <TableCell>
//                         <FormField
//                           control={form.control}
//                           name={`items.${index}.quantity`}
//                           render={({ field: quantityField }) => (
//                             <FormItem>
//                               <FormControl>
//                                 <Input
//                                   type="number"
//                                   min="1"
//                                   // max is set dynamically based on current stock of product or variant
//                                   max={(() => {
//                                     const productId = form.watch(
//                                       `items.${index}.productId`
//                                     );
//                                     const variantId = form.watch(
//                                       `items.${index}.variantId`
//                                     );
//                                     return getCurrentStock(
//                                       productId,
//                                       variantId
//                                     );
//                                   })()}
//                                   {...quantityField}
//                                   onChange={(e) => {
//                                     // Calculate max based on current stock
//                                     const productId = form.watch(
//                                       `items.${index}.productId`
//                                     );
//                                     const variantId = form.watch(
//                                       `items.${index}.variantId`
//                                     );
//                                     const max = getCurrentStock(
//                                       productId,
//                                       variantId
//                                     );

//                                     const inputValue = Number(e.target.value);
//                                     let finalValue;

//                                     // Validation logic
//                                     if (inputValue > max) {
//                                       finalValue = max;
//                                     } else if (inputValue < 1) {
//                                       finalValue = 1;
//                                     } else {
//                                       finalValue = inputValue;
//                                     }

//                                     quantityField.onChange(finalValue);
//                                   }}
//                                   disabled={isViewMode}
//                                 />
//                               </FormControl>
//                               <FormMessage />
//                             </FormItem>
//                           )}
//                         />
//                       </TableCell>

//                       {/* Actions */}
//                       {!isViewMode && (
//                         <TableCell>
//                           {fields.length > 1 && (
//                             <Button
//                               type="button"
//                               variant="outline"
//                               size="sm"
//                               onClick={() => {
//                                 remove(index);
//                                 // Ensure at least one empty row remains
//                                 const remainingItems = form
//                                   .getValues("items")
//                                   .filter((_, i) => i !== index);
//                                 const hasEmptyRow = remainingItems.some(
//                                   (item) => !item.productId
//                                 );
//                                 if (
//                                   !hasEmptyRow &&
//                                   remainingItems.length === 0
//                                 ) {
//                                   append({
//                                     productId: "",
//                                     variantId: "",
//                                     quantity: 1,
//                                     currentStock: 0,
//                                   });
//                                 }
//                               }}
//                               className="text-red-600 hover:text-red-700 hover:bg-red-50"
//                             >
//                               <Trash2 className="h-4 w-4" />
//                             </Button>
//                           )}
//                         </TableCell>
//                       )}
//                     </TableRow>
//                   ))}
//                 </TableBody>
//               </Table>
//             </div>
//           </div>

//           {/* Submit Buttons */}
//           {!isViewMode && (
//             <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t">
//               <Button
//                 type="submit"
//                 className="bg-blue-600 hover:bg-blue-700 flex items-center justify-center"
//                 disabled={adjustmentMutation.isLoading}
//               >
//                 {adjustmentMutation.isLoading ? (
//                   <>
//                     <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
//                     Creating...
//                   </>
//                 ) : (
//                   "Create Stock Adjustment"
//                 )}
//               </Button>
//               <Button
//                 type="button"
//                 variant="outline"
//                 onClick={() => {
//                   form.reset({
//                     adjustmentType: "deduction",
//                     adjustmentReason: "",
//                     adjustmentDate: new Date().toISOString().split("T")[0],
//                     note: "",
//                     items: [
//                       {
//                         productId: "",
//                         variantId: "",
//                         quantity: 1,
//                         currentStock: 0,
//                       },
//                     ],
//                   });
//                   setSelectedProducts({});
//                   setSearchTerm("");
//                   setAllProducts([]);
//                 }}
//               >
//                 Reset Form
//               </Button>
//             </div>
//           )}
//         </form>
//       </Form>
//     </div>
//   );
// };

// export default StockDeductionForm;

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
import { Route } from "@/routes/(app)/inventory/stock-deduction/$adjustmentId";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { useAuth } from "@/auth/useAuth";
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
    .min(1, "At least one item is required"),
});

const StockDeductionForm = () => {
  const { adjustmentId } = Route.useLoaderData();
  const isViewMode = adjustmentId && adjustmentId !== "new";

  return (
    <div className="min-w-0 p-4 bg-gray-50">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {isViewMode ? "View Stock Adjustment" : "Create Stock Deduction"}
        </h1>
        <p className="text-gray-600">
          {isViewMode
            ? "This is a read-only view of the stock adjustment."
            : "Deduct stock quantities to your inventory with proper tracking."}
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

      <StockAdjustmentForm
        adjustmentId={adjustmentId}
        isViewMode={isViewMode}
      />
    </div>
  );
};

const StockAdjustmentForm = ({ adjustmentId, isViewMode }) => {
  const navigate = useNavigate();
  const { loggedInUser } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [selectedProducts, setSelectedProducts] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [allProducts, setAllProducts] = useState([]);
  const [variantErrors, setVariantErrors] = useState({});
  const itemRefs = useRef([]);
  const quantityRefs = useRef([]); // Added missing ref
  const variantRefs = useRef([]); // Added missing ref

  console.log("xcv", selectedProducts);

  const form = useForm({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      adjustmentType: "deduction",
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
      const previousSearchTerm = debouncedSearchTerm;
      setDebouncedSearchTerm(searchTerm);
      setCurrentPage(1); // Reset page when search changes
      // Only clear products if search term actually changed (not initial mount)
      if (previousSearchTerm !== searchTerm) {
        console.log("🔄 Search term changed, clearing products:", {
          from: previousSearchTerm,
          to: searchTerm,
        });
        setAllProducts([]); // Clear existing products when search changes
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm, debouncedSearchTerm]);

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
      console.log("📥 Loading existing adjustment:", existingAdjustment);

      const formData = {
        adjustmentType: existingAdjustment.adjustmentType,
        adjustmentReason: existingAdjustment.adjustmentReason,
        adjustmentDate: existingAdjustment.adjustmentDate.split("T")[0],
        note: existingAdjustment.note || "",
        items: existingAdjustment.items.map((item, index) => {
          console.log(`📦 Processing item ${index}:`, item);
          const variantId = item.variantDetails?.id || item.variant || "";
          console.log(`🔍 Variant ID for item ${index}:`, variantId);

          let currentStock = 0;
          if (variantId && item.product?.variants) {
            const variant = item.product.variants.find(
              (v) => v.id === variantId
            );
            currentStock = variant?.quantity || 0;
            console.log(
              `📊 Found variant stock for ${variantId}:`,
              currentStock
            );
          } else if (item.product?.quantity) {
            currentStock = item.product.quantity;
            console.log(`📊 Using product stock:`, currentStock);
          }

          const formItem = {
            productId: item?.product?.id,
            variantId: variantId,
            quantity: item.quantity,
            currentStock: currentStock,
          };
          console.log(`✅ Form item ${index}:`, formItem);
          return formItem;
        }),
      };
      console.log("📋 Final form data:", formData);

      // Use setTimeout to ensure the form is fully mounted
      setTimeout(() => {
        form.reset(formData);
      }, 0);

      // Set selected products for display
      const productMap = {};
      existingAdjustment.items.forEach((item) => {
        if (item.product) {
          productMap[item.product.id] = item.product;
        }
      });
      setSelectedProducts(productMap);
    }
  }, [existingAdjustment, isViewMode]);

  // Fetch products for search with pagination and vendor filter
  const {
    data: productsData,
    isLoading: productsLoading,
    isFetching,
  } = useQuery({
    queryKey: ["products-search", debouncedSearchTerm, currentPage],
    queryFn: async () => {
      console.log("🔍 Fetching products with:", {
        currentPage,
        debouncedSearchTerm,
        vendorId: loggedInUser.vendor.id,
      });

      if (!loggedInUser?.vendor?.id) {
        throw new Error("User vendor information not available");
      }

      const response = await productService.getProducts({
        page: currentPage,
        size: 5,
        searchTerm: debouncedSearchTerm,
        status: "active",
        vendorId: loggedInUser.vendor.id,
        sortField: "name",
        sortOrder: "asc",
      });

      console.log("✅ Products fetched:", {
        productsCount: response.data.products?.length || 0,
        products: response.data.products,
        pagination: response.data.pagination,
      });

      return {
        products: response.data.products,
        pagination: response.data.pagination,
      };
    },
    enabled: !!loggedInUser?.vendor?.id,
    keepPreviousData: true,
  });

  // Accumulate products for load more functionality
  useEffect(() => {
    console.log("🔄 Products useEffect triggered:", {
      hasProductsData: !!productsData?.products,
      productsCount: productsData?.products?.length || 0,
      currentPage,
      products: productsData?.products,
    });
    if (productsData?.products) {
      if (currentPage === 1) {
        console.log("📝 Setting allProducts (page 1):", productsData.products);
        setAllProducts(productsData.products);
      } else {
        console.log("📝 Appending to allProducts (page " + currentPage + ")");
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
      console.log("🔍 Raw form data before transformation:", data);

      // Filter out empty rows
      const filteredItems = data.items.filter(
        (item) => item.productId && item.quantity > 0
      );

      console.log("🔍 Filtered items:", filteredItems);

      // Transform data for backend
      const transformedItems = filteredItems.map((item, index) => {
        console.log(`🔍 Processing item ${index}:`, item);
        console.log(`  - variantId type: ${typeof item.variantId}`);
        console.log(`  - variantId value:`, item.variantId);

        // Ensure variant is always a string ID, never an object
        let variantId = "";
        if (item.variantId) {
          if (typeof item.variantId === "string") {
            variantId = item.variantId;
          } else if (typeof item.variantId === "object" && item.variantId.id) {
            variantId = String(item.variantId.id);
          }
        }

        console.log(`  - Final variantId: ${variantId}`);

        return {
          product: item.productId,
          variant: variantId,
          quantity: item.quantity,
        };
      });

      console.log("🔍 Transformed items:", transformedItems);

      const adjustmentData = {
        ...data,
        items: transformedItems,
      };

      console.log("🔍 Final adjustment data:", adjustmentData);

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

  // Add new row automatically when product is selected (only in create mode)
  useEffect(() => {
    if (isViewMode) return;

    const subscription = form.watch((value, { name }) => {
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
    console.log("🚀 Form submitted with data:", data);
    console.log(
      "🚀 All form items:",
      data.items.map((item, i) => ({
        index: i,
        productId: item.productId,
        variantId: item.variantId,
        variantIdType: typeof item.variantId,
        quantity: item.quantity,
      }))
    );
    setVariantErrors({});

    const errors = {};
    let hasVariantError = false;
    let firstErrorIndex = -1;

    data.items.forEach((item, index) => {
      if (item.productId) {
        const product = selectedProducts[item.productId];
        const hasVariants = product?.variants && product.variants.length > 0;
        console.log(`🔍 Validating item ${index}:`, {
          productId: item.productId,
          variantId: item.variantId,
          hasVariants,
          product,
          variants: product?.variants,
        });

        if (hasVariants && !item.variantId) {
          console.log(`❌ Variant required but missing at index ${index}`);
          errors[index] = "Variant selection is required for this product";
          hasVariantError = true;
          if (firstErrorIndex === -1) {
            firstErrorIndex = index;
          }
        } else {
          console.log(`✅ Item ${index} validation passed`);
        }
      }
    });

    if (hasVariantError) {
      setVariantErrors(errors);
      toast.error(
        "Please select variants for all products that have variants."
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
            "border-red-200"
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
      <Spin
        tip={
          loadingAdjustment ? "Loading adjustment..." : "Creating adjustment..."
        }
        className="flex justify-center items-center h-full"
      />
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900">
          {isViewMode
            ? "Stock Adjustment Details"
            : "Stock Deduction Information"}
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          {isViewMode
            ? "Review the details of this stock adjustment."
            : "Fill in the details to create a new stock deduction."}
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <div
              className={`grid gap-4 ${isViewMode ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2"}`}
            >
              <FormField
                control={form.control}
                name="adjustmentReason"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Adjustment Reason <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      {isViewMode ? (
                        <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm">
                          {field.value || "-"}
                        </div>
                      ) : (
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select reason" />
                          </SelectTrigger>
                          <SelectContent>
                            {DEDUCTION_REASONS.map((reason) => (
                              <SelectItem key={reason} value={reason}>
                                {reason}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </FormControl>
                    <div className="min-h-[1.25rem]">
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
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              {isViewMode && existingAdjustment?.createdBy && (
                <div>
                  <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    Created By
                  </label>
                  <div className="mt-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-sm">
                    {existingAdjustment.createdBy.name}
                  </div>
                </div>
              )}
            </div>

            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Note (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Add any notes..."
                      {...field}
                      rows={5}
                      className="resize-none overflow-y-auto max-h-32"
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
                    <h3 className="text-lg font-medium text-gray-900 m-0">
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
            <div className="border rounded-lg overflow-x-auto bg-white">
              <Table className="min-w-[800px]">
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="min-w-[200px] font-medium">
                      Product
                    </TableHead>
                    <TableHead className="min-w-[200px] font-medium">
                      Variant
                    </TableHead>
                    <TableHead className="min-w-[200px] font-medium">
                      Current Stock
                    </TableHead>
                    <TableHead className="min-w-[200px] font-medium">
                      Quantity
                    </TableHead>
                    {!isViewMode && (
                      <TableHead className="min-w-[200px] font-medium">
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
                      className={
                        variantErrors[index] ? "border-red-200 bg-red-50" : ""
                      }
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
                                        console.log(
                                          `🎯 Product selected at index ${index}:`,
                                          {
                                            value,
                                            product,
                                            hasVariants:
                                              product?.variants?.length > 0,
                                          }
                                        );
                                        const id =
                                          typeof value === "object" && value?.id
                                            ? value.id
                                            : value;
                                        const fullProduct =
                                          allProducts.find(
                                            (p) => p.id === id
                                          ) || product;
                                        console.log(
                                          `📦 Full product data at index ${index}:`,
                                          fullProduct
                                        );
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

                                        console.log(
                                          `🔄 Resetting variant for index ${index}`
                                        );
                                        form.setValue(
                                          `items.${index}.variantId`,
                                          ""
                                        );
                                        console.log(
                                          `✅ Variant reset complete. Current form values:`,
                                          form.getValues(`items.${index}`)
                                        );
                                        form.setValue(
                                          `items.${index}.currentStock`,
                                          fullProduct.quantity || 0
                                        );

                                        // Focus management
                                        setTimeout(() => {
                                          const hasVariants =
                                            fullProduct?.variants &&
                                            fullProduct.variants.length > 0;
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
                                        const exists = allProducts.some(
                                          (p) => p.id === productField.value
                                        );
                                        let selectedProduct =
                                          selectedProducts[productField.value];
                                        const fullProduct =
                                          allProducts.find(
                                            (p) => p.id === productField.value
                                          ) || selectedProduct;
                                        console.log("📦 Product data:", {
                                          exists,
                                          productFieldValue: productField.value,
                                          selectedProduct,
                                          fullProduct,
                                          allProductsCount: allProducts.length,
                                        });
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
                                            `🎨 Variant selected at index ${index}:`,
                                            { value, type: typeof value }
                                          );
                                          const safeValue =
                                            typeof value === "string"
                                              ? value
                                              : "";
                                          console.log(
                                            `💾 Setting variant to: "${safeValue}"`
                                          );
                                          variantField.onChange(safeValue);
                                          console.log(
                                            `✅ Variant set complete. Current form values:`,
                                            form.getValues(`items.${index}`)
                                          );
                                          if (hasError) {
                                            setVariantErrors((prev) => {
                                              const newErrors = { ...prev };
                                              delete newErrors[index];
                                              return newErrors;
                                            });
                                          }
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
                                  max={(() => {
                                    const productId = form.watch(
                                      `items.${index}.productId`
                                    );
                                    const variantId = form.watch(
                                      `items.${index}.variantId`
                                    );
                                    return getCurrentStock(
                                      productId,
                                      variantId
                                    );
                                  })()}
                                  {...quantityField}
                                  ref={(el) =>
                                    (quantityRefs.current[index] = el)
                                  }
                                  onChange={(e) => {
                                    const productId = form.watch(
                                      `items.${index}.productId`
                                    );
                                    const variantId = form.watch(
                                      `items.${index}.variantId`
                                    );
                                    const max = getCurrentStock(
                                      productId,
                                      variantId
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
                                  disabled={isViewMode}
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
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                remove(index);
                                const remainingItems = form
                                  .getValues("items")
                                  .filter((_, i) => i !== index);
                                const hasEmptyRow = remainingItems.some(
                                  (item) => !item.productId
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
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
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
                    adjustmentType: "deduction",
                    adjustmentReason: "",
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

export default StockDeductionForm;
