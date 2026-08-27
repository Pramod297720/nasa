import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormLabel,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

// import z and zod
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover } from "antd";
import { FaQuestionCircle } from "react-icons/fa";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import MediaUploader from "../MediaUploader";
import { useQuery } from "@tanstack/react-query";
import categoryService from "@/services/categoryService";
import serviceCategoryService from "@/services/serviceCategoryService";

// Validator for MongoDB ObjectId format
const objectIdValidator = z
  .string()
  .regex(/^[a-f\d]{24}$/i, { message: "Invalid ObjectId format" });

// Media schema
const imageSchema = z.object({
  url: z.string().url(),
  publicId: z.string().trim().optional(),
  altText: z.string().trim().optional(),
  resourceType: z.enum(["image", "video"]).default("image").optional(),
});

// Base schema for creating a SubCategory
const createSubCategorySchema = z.object({
  name: z
    .string()
    .min(3, "Name must be at least 3 characters long")
    .max(255, "Service sub-category name cannot exceed 255 characters"),
  status: z.enum(["active", "inactive"]).optional(),
  serviceCategory: z.string().min(1, "Service Category ID is required"),
  image: imageSchema.optional(),
});

// Update schema extends create schema with optional id and all fields optional
const updateSubCategorySchema = createSubCategorySchema
  .extend({
    id: objectIdValidator.optional(),
  })
  .partial();

export function ServiceSubCategoryForm({
  isOpen,
  setIsOpen,
  selectedServiceSubCategory: selectedServiceSubCategory,
  handleModalSubmit,
  handleRestoreServiceSubCategory,
  isLoading = false,
}) {
  const isUpdate = Boolean(
    selectedServiceSubCategory && selectedServiceSubCategory.id
  );

  // Fetch service categories for the select dropdown (get 100 to get all)
  const { data: serviceCategoriesData, isLoading: serviceCategoriesLoading } =
    useQuery({
      queryKey: ["serviceCategories", "all"],
      queryFn: async () => {
        const data = await serviceCategoryService.getServiceCategory({
          page: 1,
          size: 100,
          searchTerm: "",
          status: "active",
          sortField: "name",
          sortOrder: "asc",
        });
        return data;
      },
      enabled: isOpen,
    });

  const form = useForm({
    resolver: zodResolver(
      isUpdate ? updateSubCategorySchema : createSubCategorySchema
    ),
    defaultValues: {
      name: "",
      serviceCategory: "",
      image: null,
      status: "active",
    },
  });
  const { control, handleSubmit, formState, reset } = form;
  const { errors } = formState;

  // Reset form when modal opens/closes or selectedSubCategory changes
  useEffect(() => {
    if (isOpen) {
      if (isUpdate && selectedServiceSubCategory) {
        // Edit mode - populate form with existing data
        reset({
          name: selectedServiceSubCategory.name ?? "",
          serviceCategory: selectedServiceSubCategory.serviceCategory?.id ?? "",
          image: selectedServiceSubCategory.image ?? null,
          status: selectedServiceSubCategory.status ?? "active",
        });
      } else {
        // Create mode - reset to defaults
        reset({
          name: "",
          serviceCategory: "",
          image: null,
          status: "active",
        });
      }
    }
  }, [isOpen, selectedServiceSubCategory, isUpdate, reset]);

  const onSubmit = async (data) => {
    try {
      await handleModalSubmit(data);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px] md:max-w-[750px] max-h-[80vh] overflow-y-auto bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-lg font-semibold text-gray-900 dark:text-white">
            {selectedServiceSubCategory?.markedForDeletion
              ? "View Service Sub-Category"
              : isUpdate
                ? "Edit Sub-Category"
                : "Add New Sub-Category"}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-600 dark:text-gray-300">
            {selectedServiceSubCategory?.markedForDeletion
              ? "This service sub-category has been deleted and is in read-only mode."
              : isUpdate
                ? "Update the sub-category information below."
                : "Fill in the details to create a new sub-category."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <fieldset 
              disabled={selectedServiceSubCategory?.markedForDeletion || isLoading}
              className={isLoading ? "opacity-70 pointer-events-none" : ""}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 text-gray-700 dark:text-gray-300">
                {/* Sub-Category Name */}
                <FormField
                  control={control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Sub-Category Name
                        <span className="text-red-500 ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Enter sub-category name"
                          className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                        />
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />

                {/* Service Category Selection */}
                <FormField
                  control={control}
                  name="serviceCategory"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Parent Service Category
                        <span className="text-red-500 ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={(value) => {
                            if (value) {
                              field.onChange(value);
                            }
                          }}
                          value={field.value}
                          disabled={serviceCategoriesLoading}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue
                              placeholder={
                                serviceCategoriesLoading
                                  ? "Loading service categories..."
                                  : "Select a service category"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {serviceCategoriesData?.data?.map(
                              (serviceCategory) => (
                                <SelectItem
                                  key={serviceCategory.id}
                                  value={serviceCategory.id}
                                  className="hover:bg-gray-100 dark:hover:bg-gray-700"
                                >
                                  {serviceCategory.name}
                                </SelectItem>
                              )
                            )}
                          </SelectContent>
                        </Select>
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
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Status
                      </FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active" className="hover:bg-gray-100 dark:hover:bg-gray-700">Active</SelectItem>
                            <SelectItem value="inactive" className="hover:bg-gray-100 dark:hover:bg-gray-700">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />

                {/* Image Upload */}
                <FormField
                  control={control}
                  name="image"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Sub-Category Image
                        <Popover
                          content="Upload an image to represent this sub-category. Recommended size: 200x200px"
                          trigger="hover"
                        >
                          <FaQuestionCircle className="inline ml-1 text-gray-400 dark:text-gray-500 cursor-help" />
                        </Popover>
                      </FormLabel>
                      <FormControl>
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
                              resourceType: files[0]?.resourceType || "image",
                            });
                          }}
                          fileCount={1}
                          fileTypes={["image/*"]}
                        />
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
              </div>
            </fieldset>

            <DialogFooter>
              <DialogClose asChild>
                <Button 
                  type="button" 
                  variant="outline" 
                  className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                  disabled={isLoading}
                >
                  Cancel
                </Button>
              </DialogClose>
              {selectedServiceSubCategory?.markedForDeletion ? (
                <Button
                  type="button"
                  onClick={() =>
                    handleRestoreServiceSubCategory(
                      selectedServiceSubCategory.id
                    )
                  }
                  disabled={isLoading}
                  className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800"
                >
                  Restore Sub-Category
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
                >
                  {isLoading
                    ? "Saving..."
                    : isUpdate
                      ? "Update Sub-Category"
                      : "Create Sub-Category"}
                </Button>
              )}
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
