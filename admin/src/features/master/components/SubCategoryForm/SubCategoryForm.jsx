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
    .min(3, "Sub-category name must be at least 3 characters long")
    .max(255, "Sub-category name cannot exceed 255 characters"),
  status: z.enum(["active", "inactive"]).optional(),
  categoryId: z.string().min(1, "Category ID is required"),
  image: imageSchema.optional().nullable(),
});

// Update schema extends create schema with optional id and all fields optional
const updateSubCategorySchema = createSubCategorySchema
  .extend({
    id: objectIdValidator.optional(),
  })
  .partial();

export function SubCategoryFormModal({
  isOpen,
  setIsOpen,
  selectedSubCategory,
  handleModalSubmit,
  handleRestoreSubCategory,
  isLoading = false,
}) {
  const isUpdate = Boolean(selectedSubCategory && selectedSubCategory.id);
  const isDeleted =
    !!selectedSubCategory?.markedForDeletion ||
    !!selectedSubCategory?.deletionDate ||
    !!selectedSubCategory?.deletedAt;

  // Fetch categories for the select dropdown (get 100 to get all)
  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories", "all"],
    queryFn: async () => {
      const data = await categoryService.getCategories({
        page: 1, // page
        size: 100, // pageSize - get all categories
        searchTerm: "", // searchTerm
        status: "active", // only active categories
        sortField: "name", // sortBy
        sortOrder: "asc", // order
      });
      return data;
    },
    enabled: isOpen, // Only fetch when modal is open
  });

  const form = useForm({
    resolver: zodResolver(
      isUpdate ? updateSubCategorySchema : createSubCategorySchema
    ),
    defaultValues: {
      name: "",
      categoryId: "",
      image: null,
      status: "active",
    },
  });
  const { control, handleSubmit, formState, reset } = form;
  const { errors } = formState;

  // Reset form when modal opens/closes or selectedSubCategory changes
  useEffect(() => {
    if (isOpen) {
      if (isUpdate && selectedSubCategory) {
        // Edit mode - populate form with existing data
        reset({
          name: selectedSubCategory.name ?? "",
          categoryId: selectedSubCategory.category.id ?? "",
          image: selectedSubCategory.image ?? null,
          status: selectedSubCategory.status ?? "active",
        });
      } else {
        // Create mode - reset to defaults
        reset({
          name: "",
          categoryId: "",
          image: null,
          status: "active",
        });
      }
    }
  }, [isOpen, selectedSubCategory, isUpdate, reset]);

  const handleClose = () => {
    // Don't close if submission is in progress
    if (isLoading) return;
    setIsOpen(false);
    // Reset form when closing
    reset({
      name: "",
      categoryId: "",
      image: null,
      status: "active",
    });
  };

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
            {isUpdate ? "Edit Sub-Category" : "Add New Sub-Category"}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-600 dark:text-gray-300">
            {isUpdate
              ? "Update the sub-category information below."
              : "Fill in the details to create a new sub-category."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <fieldset
              disabled={isLoading || isDeleted}
              className={
                isLoading || isDeleted ? " pointer-events-none select-none" : ""
              }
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

                {/* Category Selection */}
                <FormField
                  control={control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Parent Category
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
                          disabled={categoriesLoading}
                        >
                          <SelectTrigger className="w-full bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white">
                            <SelectValue
                              placeholder={
                                categoriesLoading
                                  ? "Loading categories..."
                                  : "Select a category"
                              }
                            />
                          </SelectTrigger>
                          <SelectContent className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600">
                            {categoriesData?.data?.map((category) => (
                              <SelectItem 
                                key={category.id} 
                                value={category.id}
                                className="hover:bg-gray-100 dark:hover:bg-gray-700"
                              >
                                {category.name}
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
                          <SelectTrigger className="w-full bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600">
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
                  onClick={handleClose}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
              </DialogClose>
              {isDeleted ? (
                <Button
                  type="button"
                  className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800"
                  onClick={() =>
                    handleRestoreSubCategory &&
                    handleRestoreSubCategory(selectedSubCategory.id)
                  }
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
