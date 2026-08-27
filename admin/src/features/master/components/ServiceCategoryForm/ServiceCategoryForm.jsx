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
const createServiceCategorySchema = z.object({
  name: z
    .string()
    .min(3, {
      message: "Service Category name must be at least 3 characters long"
    })
    .max(255, {
      message: "Service Category name cannot exceed 255 characters"
    })
    .regex(/^[a-zA-Z0-9\s\-&',.()]+$/, {
      message: "Only letters, numbers, spaces, and -&',.() are allowed"
    })
    .transform((val) => val.trim()),
  image: z.object({
    url: z.string().url({
      message: "Please provide a valid image URL"
    }),
    publicId: z.string().optional(),
    altText: z.string().max(100, {
      message: "Alt text cannot exceed 100 characters"
    }).optional(),
    resourceType: z.enum(["image", "video"]).default("image")
  }).optional().nullable(),
  status: z.enum(["active", "inactive"]).default("active"),
});

// Update schema extends create schema with optional id and all fields optional
const updateServiceCategorySchema = createServiceCategorySchema
  .extend({
    id: objectIdValidator.optional(),
  })
  .partial();

export function ServiceCategoryFormModal({
  isOpen,
  setIsOpen,
  selectedServiceCategory,
  handleModalSubmit,
  isLoading = false,
}) {
  const isUpdate = Boolean(
    selectedServiceCategory && selectedServiceCategory.id
  );

  const form = useForm({
    resolver: zodResolver(
      isUpdate ? updateServiceCategorySchema : createServiceCategorySchema
    ),
    defaultValues: {
      name: "",
      image: null,
      status: "active",
    },
    mode: "onChange",
    reValidateMode: "onChange"
  });
  const { control, handleSubmit, formState, reset } = form;
  const { errors } = formState;

  // Reset form when modal opens/closes or selectedServiceCategory changes
  useEffect(() => {
    if (isOpen) {
      if (isUpdate && selectedServiceCategory) {
        // Edit mode - populate form with existing data
        reset({
          name: selectedServiceCategory.name ?? "",
          image: selectedServiceCategory.image ?? null,
          status: selectedServiceCategory.status ?? "active",
        });
      } else {
        // Create mode - reset to default values
        reset({
          name: "",
          image: null,
          status: "active",
        });
      }
    }
  }, [isOpen, selectedServiceCategory, isUpdate, reset]);

  const onSubmit = async (data) => {
    try {
      console.log("Form submitted with data:", data);
      
      // Process image data if exists
      const formData = {
        ...data,
        // Ensure image is properly formatted
        image: data.image ? {
          url: data.image.url,
          publicId: data.image.publicId || undefined,
          altText: data.image.altText || `Image for ${data.name}`,
          resourceType: data.image.resourceType || "image"
        } : null
      };

      if (isUpdate) {
        const updateServiceCategoryData = {
          ...formData,
          id: selectedServiceCategory.id,
        };
        await handleModalSubmit(updateServiceCategoryData, "update");
      } else {
        await handleModalSubmit(formData, "create");
      }
      
    } catch (error) {
      console.error("Error submitting form:", error);
      toast.error("Failed to save service category. Please try again.");
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    // Reset form when closing
    reset({
      name: "",
      image: null,
      status: "active",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <Form {...form}>
        <DialogContent className="sm:max-w-[425px] md:max-w-[750px] max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-900 p-6 rounded-lg shadow-md">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-lg font-semibold">
              {selectedServiceCategory?.markedForDeletion
                ? "View Service Category"
                : isUpdate
                  ? "Edit Service Category"
                  : "Create Service Category"}
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              {selectedServiceCategory?.markedForDeletion
                ? "This service category has been deleted and is in read-only mode."
                : isUpdate
                  ? "Edit the details of the service category."
                  : "Fill in the details to create a new service category."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <fieldset disabled={selectedServiceCategory?.markedForDeletion}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
                <FormField
                  control={control}
                  name="name"
                  render={({ field }) => {
                    const remainingChars = 255 - (field.value?.length || 0);
                    return (
                      <FormItem className="min-w-[250px]">
                        <div className="flex items-center justify-between">
                          <FormLabel>Service Category Name</FormLabel>
                          <span className={`text-xs ${remainingChars < 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                            {remainingChars} characters remaining
                          </span>
                        </div>
                        <FormControl>
                          <Input
                            placeholder="e.g., Web Development, Graphic Design"
                            className="dark:bg-gray-800 dark:border-gray-700"
                            {...field}
                            maxLength={255}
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
                  name="status"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>Status</FormLabel>
                      <FormControl>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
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
                  name="image"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>Image</FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          <MediaUploader
                            value={field.value ? [field.value] : []}
                            onChange={(files) => {
                              if (!files || files.length === 0) {
                                field.onChange(null);
                                return;
                              }
                              field.onChange({
                                url: files[0]?.url,
                                altText: files[0]?.altText || `Image for ${form.getValues('name') || 'service category'}`,
                                publicId: files[0]?.publicId || "",
                                resourceType: files[0]?.resourceType || "image",
                              });
                            }}
                            fileCount={1}
                            fileTypes={["image/jpeg", "image/png", "image/webp"]}
                            maxFileSize={2 * 1024 * 1024} // 2MB
                            className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-4"
                          />
                          <p className="text-xs text-muted-foreground">
                            Recommended size: 400x400px. Max file size: 2MB. Formats: JPG, PNG, WebP
                          </p>
                        </div>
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
                  variant="outline"
                  onClick={handleClose}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
              </DialogClose>
              {!selectedServiceCategory?.markedForDeletion && (
                <Button 
                type="submit" 
                disabled={isLoading || !form.formState.isValid}
                className="min-w-[180px]"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {isUpdate ? "Updating..." : "Creating..."}
                  </>
                ) : isUpdate ? (
                  "Update Service Category"
                ) : (
                  "Create Service Category"
                )}
              </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>{" "}
      </Form>
    </Dialog>
  );
}

export default ServiceCategoryFormModal;
