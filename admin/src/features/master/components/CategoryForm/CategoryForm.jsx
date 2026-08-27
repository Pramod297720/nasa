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

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import MediaUploader from "../MediaUploader";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { FaQuestionCircle } from "react-icons/fa";

// Default color constant
const DEFAULT_BACKGROUND_COLOR = "#3B82F6";

// Validator for MongoDB ObjectId format
const objectIdValidator = z
  .string()
  .regex(/^[a-f\d]{24}$/i, { message: "Invalid ObjectId format" });

// Media schema
const mediaSchema = z.object({
  url: z.string().url(),
  publicId: z.string().trim().optional(),
  altText: z.string().trim().optional(),

  resourceType: z.enum(["image", "video"]).default("image").optional(),
});

// Base schema for creating a Category
const createCategorySchema = z.object({
  name: z
    .string()
    .min(3, "Category name must be at least 3 characters long")
    .max(255, "Category name cannot exceed 255 characters"),
  image: mediaSchema.optional().nullable(),
  status: z.enum(["active", "inactive"]).default("active"),
  backgroundColor: z
    .string()
    .regex(/^#[0-9A-F]{6}$/i, "Please enter a valid hex color code")
    .optional(),
  order: z.number().min(1).max(5).nullable().optional(),
  listingOrder: z
    .number()
    .refine((val) => Number.isInteger(val), {
      message: "Listing order must be an integer",
    })
    .optional(),
});

// Update schema extends create schema with optional id and all fields optional
const updateCategorySchema = createCategorySchema
  .extend({
    id: objectIdValidator.optional(),
  })
  .partial();

const getDialogTexts = (isUpdate, isDeleted) => {
  if (isDeleted) {
    return {
      title: "View Category",
      description: "This category has been deleted and cannot be edited.",
    };
  }
  if (isUpdate) {
    return {
      title: "Edit Category",
      description: "Edit the details of the category.",
    };
  }

  return {
    title: "Create Category",
    description: "Fill in the details to create a new category.",
  };
};

export function CategoryFormModal({
  isOpen,
  setIsOpen,
  selectedCategory,
  handleModalSubmit,
  handleRestoreCategory,
  isLoading = false,
}) {
  const isUpdate = !!selectedCategory?.id;
  const isDeleted =
    !!selectedCategory?.markedForDeletion || !!selectedCategory?.deletedAt;

  const form = useForm({
    resolver: zodResolver(
      isUpdate ? updateCategorySchema : createCategorySchema
    ),
    defaultValues: {
      name: "",
      image: null,
      status: "active",
      backgroundColor: DEFAULT_BACKGROUND_COLOR,
      order: null,
      listingOrder: undefined,
    },
  });
  const { control, handleSubmit, reset } = form;

  useEffect(() => {
    if (isOpen) {
      if (isUpdate && selectedCategory) {
        // Edit mode - populate form with existing data
        reset({
          name: selectedCategory.name ?? "",
          image: selectedCategory.image ?? null,
          status: selectedCategory.status ?? "active",
          backgroundColor:
            selectedCategory.backgroundColor ?? DEFAULT_BACKGROUND_COLOR,
          order: selectedCategory.order ?? null,
        });
      } else {
        // Create mode - reset to default values
        reset({
          name: "",
          image: null,
          status: "active",
          backgroundColor: DEFAULT_BACKGROUND_COLOR,
          order: null,
        });
      }
    }
  }, [isOpen, selectedCategory, isUpdate, reset]);

  const onSubmit = (data = {}) => {
    if (isUpdate) {
      const updateCategoryData = {
        ...data,
        id: selectedCategory.id,
      };
      handleModalSubmit(updateCategoryData, "update");
    } else {
      handleModalSubmit(data, "create");
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    // Reset form when closing
    reset({
      name: "",
      image: null,
      status: "active",
      backgroundColor: DEFAULT_BACKGROUND_COLOR,
      order: null,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <Form {...form}>
        <DialogContent className="sm:max-w-[425px] md:max-w-[750px] max-h-[80vh] overflow-y-auto bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-lg font-semibold text-gray-900 dark:text-white">
              {isUpdate ? "Edit Category" : "Create Category"}
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-600 dark:text-gray-300">
              {isUpdate
                ? "Edit the details of the category."
                : "Fill in the details to create a new category."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <fieldset
              disabled={isLoading || isDeleted}
              className={
                (isLoading || isDeleted ? " pointer-events-none select-none" : "") + 
                " space-y-4 text-gray-700 dark:text-gray-300"
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
                <FormField
                  control={control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 dark:text-gray-300">Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Category name" 
                          className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 dark:text-gray-300">Status</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600">
                          <SelectItem value="active" className="hover:bg-gray-100 dark:hover:bg-gray-700">Active</SelectItem>
                          <SelectItem value="inactive" className="hover:bg-gray-100 dark:hover:bg-gray-700">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="listingOrder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 dark:text-gray-300">Listing Order</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Enter listing order (integer)"
                          value={field.value ?? ""}
                          min={1}
                          step={1}
                          onChange={(e) => {
                            const value = e.target.value;
                            field.onChange(
                              value === "" ? undefined : parseInt(value, 10)
                            );
                          }}
                          className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="order"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 dark:text-gray-300">Home Page Order</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={5}
                          placeholder="Enter order (1-5)"
                          value={field.value ?? ""}
                          onChange={(e) => {
                            const value = e.target.value;
                            field.onChange(value === "" ? null : Number(value));
                          }}
                          className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="backgroundColor"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-2">
                        <FormLabel className="text-gray-700 dark:text-gray-300">Background Color</FormLabel>
                        <Tooltip>
                          <TooltipTrigger type="button">
                            <FaQuestionCircle className="text-gray-400 h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent className="bg-gray-800 text-white dark:bg-gray-700">
                            <p>Enter a hex color code (e.g., #3B82F6)</p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <div className="flex gap-2">
                        <FormControl>
                          <Input
                            placeholder="#3B82F6"
                            className="w-32 bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                            {...field}
                          />
                        </FormControl>
                        <div
                          className="w-10 h-10 rounded border border-gray-300 dark:border-gray-600"
                          style={{ backgroundColor: field.value }}
                        />
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="image"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px] ">
                      <FormLabel className="text-gray-700 dark:text-gray-300">Image</FormLabel>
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
                      <FormMessage />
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
                  onClick={() => handleRestoreCategory(selectedCategory.id)}
                >
                  Restore Category
                </Button>
              ) : (
                <Button 
                  type="submit" 
                  disabled={isLoading}
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
                >
                  {isUpdate ? "Update" : "Create"} Category
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>{" "}
      </Form>
    </Dialog>
  );
}

export default CategoryFormModal;
