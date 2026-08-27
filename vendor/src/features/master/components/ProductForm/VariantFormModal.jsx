import React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormLabel,
  FormItem,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

// import z and zod
import { set, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useImperativeHandle, forwardRef } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover } from "antd";
import { FaQuestionCircle } from "react-icons/fa";
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { useQuery } from "@tanstack/react-query";
import uomService from "@/services/uomService";
import MediaUploader from "../MediaUploader1";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Utility for MongoDB ObjectId format
const objectIdValidator = z
  .string()
  .regex(/^[a-f\d]{24}$/i, { message: "Invalid ObjectId format" });

// Media schema
const mediaSchema = z.object({
  url: z.string().url(),
  publicId: z.string().trim().optional(),
  altText: z.string().trim().optional(),
  thumbnail: z
    .object({
      imageUrl: z.string().url().optional(),
      publicId: z.string().trim().optional(),
      altText: z.string().trim().optional(),
    })
    .optional()
    .nullable(),
  resourceType: z.enum(["image", "video"]).default("image").optional(),
  isThumbnail: z.boolean().default(false).optional(),
});

// Base schema for creating a variant
const createVariantSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(255, "Name must be at most 255 characters"),
  quantity: z
    .number()
    .min(0, "Quantity must be at least 0")
    .max(10000000, "Quantity must be at most 10,000,000"),
  price: z
    .number()
    .min(0, "Price must be at least 0")
    .max(10000000, "Price must be at most 10,000,000"),
  comparePrice: z
    .number()
    .min(0, "Compare Price must be at least 0")
    .max(10000000, "Compare Price must be at most 10,000,000")
    .optional()
    .nullable(),
  uomId: objectIdValidator,
  medias: z
    .array(mediaSchema)
    .optional()
    .refine(
      (arr) => !arr || arr.length === 0 || arr.every((media) => media.url),
      { message: "Each image must have an imageUrl" }
    ),
  productId: objectIdValidator.optional().nullable(),
  variantType: z.string(),
  variantTypeValue: z.string().optional(),
  status: z.enum(["active", "inactive"]).default("active"),
  isDefaultVariant: z.boolean().default(false).optional(),
  dimensions: z
    .object({
      length: z.number().min(0, "Length must be at least 0").optional(),
      width: z.number().min(0, "Width must be at least 0").optional(),
      height: z.number().min(0, "Height must be at least 0").optional(),
    })
    .optional(),
  weight: z.number().min(0).optional(),
});

const updateVariantSchema = createVariantSchema
  .extend({
    id: objectIdValidator.optional(),
    rowId: z.string().optional(),
  })
  .partial();

const variantTypes = [
  { value: "color", name: "Color" },
  { value: "size", name: "Size" },
  { value: "material", name: "Material" },
  { value: "quantity", name: "Quantity" },
  { value: "weight", name: "Weight" },
  { value: "custom", name: "Custom" },
];

export const VariantFormModal = forwardRef(
  (
    {
      isOpen,
      setIsOpen,
      selectedVariant,
      handleModalSubmit,
      handleVariantDelete = () => {},
    },
    ref
  ) => {
    const isUpdate = Boolean(selectedVariant?.rowId);

    // UOM search and pagination state
    const [uomSearchTerm, setUomSearchTerm] = React.useState("");
    const [uomsPage, setUomsPage] = React.useState(1);

    // Ref to store accumulated data for load more functionality
    const accumulatedUomsRef = React.useRef([]);

    const {
      data: uomsData = [],
      isLoading: uomsLoading,
      isFetching: uomsFetching,
    } = useQuery({
      queryKey: ["uoms", uomSearchTerm, uomsPage],
      queryFn: async ({ queryKey }) => {
        const [, searchTerm, page] = queryKey;
        const res = await uomService.getUoms({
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
          accumulatedUomsRef.current = data.data;
          return data.data;
        }
        // If it's a load more (page > 1), append to previous data
        const previousData = accumulatedUomsRef.current || [];
        const existingIds = previousData.map((item) => item.id);
        const newUniqueData = data.data.filter(
          (item) => !existingIds.includes(item.id)
        );
        const combinedData = [...previousData, ...newUniqueData];
        accumulatedUomsRef.current = combinedData;
        return combinedData;
      },
    });
    const uoms = uomsData;
    const uomsHasMore = uomsData.length > 0 && uomsData.length % 10 === 0;

    const loadMoreUoms = () => {
      if (uomsLoading || !uomsHasMore) return;
      setUomsPage((prev) => prev + 1);
    };

    React.useEffect(() => {
      setUomsPage(1);
    }, [uomSearchTerm]);
    const form = useForm({
      resolver: zodResolver(
        isUpdate ? updateVariantSchema : createVariantSchema
      ),
      mode: "onChange",
      defaultValues: {
        name: selectedVariant?.name ?? "",
        quantity: selectedVariant?.quantity ?? 0,
        price: selectedVariant?.price ?? 0,
        uomId: selectedVariant?.uomId ?? "",
        comparePrice: selectedVariant?.comparePrice ?? 0,
        medias: selectedVariant?.medias ?? [],
        productId: selectedVariant?.productId ?? null,
        variantType: selectedVariant?.variantType ?? "",
        variantTypeValue: selectedVariant?.variantTypeValue ?? "",
        status: selectedVariant?.status ?? "active",
        isDefaultVariant: selectedVariant?.isDefaultVariant ?? false,
        dimensions: {
          length: selectedVariant?.dimensions?.length ?? 0,
          width: selectedVariant?.dimensions?.width ?? 0,
          height: selectedVariant?.dimensions?.height ?? 0,
        },
        weight: selectedVariant?.weight ?? 0,
      },
    });

    const { control, handleSubmit, formState } = form;
    const { errors } = formState;

    // Expose resetForm method to parent component
    useImperativeHandle(ref, () => ({
      resetForm: () => {
        form.reset({
          name: "",
          quantity: 0,
          price: 0,
          uomId: "",
          comparePrice: 0,
          medias: [],
          productId: null,
          variantType: "",
          variantTypeValue: "",
          status: "active",
          isDefaultVariant: false,
          dimensions: {
            length: 0,
            width: 0,
            height: 0,
          },
          weight: 0,
        });
      },
    }));

    useEffect(() => {
      if (isUpdate && selectedVariant) {
        form.reset({
          name: selectedVariant.name ?? "",
          quantity: selectedVariant.quantity ?? 0,
          price: selectedVariant.price ?? 0,
          uomId: (selectedVariant?.uomId || selectedVariant?.uom?.id) ?? "",
          comparePrice: selectedVariant.comparePrice ?? 0,
          medias: selectedVariant.medias ?? [],
          productId: selectedVariant.productId ?? null,
          variantType: selectedVariant.variantType ?? "",
          variantTypeValue: selectedVariant.variantTypeValue ?? "",
          status: selectedVariant.status ?? "active",
          isDefaultVariant: selectedVariant.isDefaultVariant ?? false,
          dimensions: {
            length: selectedVariant.dimensions?.length ?? 0,
            width: selectedVariant.dimensions?.width ?? 0,
            height: selectedVariant.dimensions?.height ?? 0,
          },
          weight: selectedVariant.weight ?? 0,
        });
      }
    }, [selectedVariant, isUpdate]);

    const onSubmit = (data) => {
      if (isUpdate) {
        const updateVariantData = {
          ...data,
          rowId: selectedVariant.rowId,
        };
        handleModalSubmit(updateVariantData, "update");
      } else {
        handleModalSubmit(data, "create");
      }
    };

    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <Form {...form}>
          <DialogContent className="sm:max-w-[425px] md:max-w-[750px] max-h-[80vh] overflow-y-auto bg-white p-4 rounded-lg shadow-md">
            <DialogHeader className="mb-4">
              <DialogTitle className="text-lg font-semibold">
                {isUpdate ? "Edit Variant" : "Create Variant"}
              </DialogTitle>
              <DialogDescription className="text-sm text-gray-600">
                {isUpdate
                  ? "Edit the details of the variant."
                  : "Fill in the details to create a new variant."}
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmit(onSubmit)();
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
                <FormField
                  control={control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>Variant Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter variant name" {...field} />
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
                    <FormItem className="min-w-[250px]">
                      <FormLabel>
                        <p className="w-full flex items-center gap-2 ">
                          <span>Quantity</span>

                          <Popover
                            content={
                              <span className="text-sm text-semibold">
                                Quantity must be between 0 and 10,000,000.
                              </span>
                            }
                          >
                            <span className="text-muted-foreground cursor-pointer">
                              <FaQuestionCircle />
                            </span>
                          </Popover>
                        </p>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={10000000}
                          placeholder="Enter Variant Quantity..."
                          {...field}
                          onChange={(e) => {
                            const value = e.target.value;
                            let updateValue = 0;
                            if (value === "" || !isNaN(Number(value))) {
                              updateValue = value;
                            }
                            if (updateValue < 0) {
                              updateValue = 0;
                            }
                            if (updateValue > 10000000) {
                              updateValue = 10000000;
                            }
                            field.onChange(Number(updateValue));
                          }}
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
                  name="price"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>
                        <p className="w-full flex items-center gap-2 ">
                          <span>Selling Price</span>

                          <Popover
                            content={
                              <span className="text-sm text-semibold">
                                The price customers will actually pay. If you
                                add an Original Price, this should be lower so
                                buyers see the discount
                              </span>
                            }
                          >
                            <span className="text-muted-foreground cursor-pointer">
                              <FaQuestionCircle />
                            </span>
                          </Popover>
                        </p>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={10000000}
                          placeholder="Enter Price..."
                          {...field}
                          onChange={(e) => {
                            const value = e.target.value;
                            let updateValue = 0;
                            if (value === "" || !isNaN(Number(value))) {
                              updateValue = value;
                            }
                            if (updateValue < 0) {
                              updateValue = 0;
                            }
                            if (updateValue > 10000000) {
                              updateValue = 10000000;
                            }
                            field.onChange(Number(updateValue));
                          }}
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
                    <FormItem className="min-w-[250px]">
                      <FormLabel>
                        <p className="w-full flex items-center gap-2 ">
                          <span>Original Price</span>

                          <Popover
                            content={
                              <span className="text-sm text-semibold">
                                (Optional) The previous or regular price of the
                                product. It will be shown crossed out beside the
                                Selling Price to highlight savings.{" "}
                              </span>
                            }
                          >
                            <span className="text-muted-foreground cursor-pointer">
                              <FaQuestionCircle />
                            </span>
                          </Popover>
                        </p>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={10000000}
                          placeholder="Enter Compare Price..."
                          {...field}
                          onChange={(e) => {
                            const value = e.target.value;
                            let updateValue = 0;
                            if (value === "" || !isNaN(Number(value))) {
                              updateValue = value;
                            }
                            if (updateValue < 0) {
                              updateValue = 0;
                            }
                            if (updateValue > 10000000) {
                              updateValue = 10000000;
                            }
                            field.onChange(Number(updateValue));
                          }}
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
                  name="uomId"
                  render={({ field }) => {
                    let selectData = uoms;
                    let selectedObj = uoms.find((u) => u.id === field.value);
                    if (!selectedObj && field.value) {
                      selectedObj = { id: field.value, name: "" };
                      selectData = [selectedObj, ...uoms];
                    }
                    return (
                      <FormItem className="min-w-[250px]">
                        <FormLabel>Unit of Measure (UOM)</FormLabel>
                        <FormControl>
                          <SearchableSelect
                            value={field.value || ""}
                            onValueChange={(id) => {
                              // Always store only the id (string) in form state
                              field.onChange(
                                typeof id === "object" && id?.id ? id.id : id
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
                <FormField
                  control={control}
                  name="variantType"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>Variant Type</FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={(value) => {
                            if (value) field.onChange(value);
                          }}
                          value={field.value}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select Variant Type" />
                          </SelectTrigger>
                          <SelectContent>
                            {variantTypes?.map((type) => (
                              <SelectItem value={type.value} key={type.value}>
                                {type.name}
                              </SelectItem>
                            ))}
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
                  name="variantTypeValue"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>Variant Type Value</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter variant type value"
                          {...field}
                          value={field.value || ""}
                          onChange={(e) => field.onChange(e.target.value)}
                        />
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
                <div className="col-span-full">
                  <FormField
                    control={control}
                    name="medias"
                    render={({ field }) => (
                      <FormItem className="min-w-[250px] max-w-full">
                        <FormLabel>Medias</FormLabel>
                        <FormControl>
                          {/* <div className="w-full max-w-[325px]"> */}
                          <MediaUploader
                            value={field.value}
                            // width={325}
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
                                  resourceType: file?.resourceType || "image",
                                }))
                              );
                            }}
                            fileCount={5}
                            fileTypes={["image/*"]}
                          />
                          {/* </div> */}
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
                <div className="space-y-4 col-span-full">
                  <h4 className="font-medium text-gray-900">Dimensions (cm)</h4>
                  <FormField
                    control={control}
                    name="dimensions"
                    render={({ field }) => (
                      <FormItem>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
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
                                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-w-0"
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
                                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-w-0"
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
                                className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-w-0"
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
                <FormField
                  control={control}
                  name="weight"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>Weight (kg)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Enter weight in kg"
                          value={field.value || ""}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value ? Number(e.target.value) : 0
                            )
                          }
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
                  name="isDefaultVariant"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>Set as Default Variant</FormLabel>
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                {isUpdate && (
                  <Button
                    variant={"destructive"}
                    onClick={(e) => {
                      e.preventDefault();
                      handleVariantDelete(selectedVariant.rowId);
                    }}
                  >
                    Delete Variant
                  </Button>
                )}
                <Button type="submit">
                  {isUpdate ? "Update Variant" : "Create Variant"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>{" "}
        </Form>
      </Dialog>
    );
  }
);

VariantFormModal.displayName = "VariantFormModal";

export default VariantFormModal;
