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
import MediaUploader from "../MediaUploader1";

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
    .min(1, "Name is required")
    .max(255, "Name must be at most 255 characters"),
  image: mediaSchema.optional().nullable(),
  status: z.enum(["active", "inactive"]).default("active"),
});

// Update schema extends create schema with optional id and all fields optional
const updateCategorySchema = createCategorySchema
  .extend({
    id: objectIdValidator.optional(),
  })
  .partial();

export function CategoryFormModal({
  isOpen,
  setIsOpen,
  selectedCategory,
  handleModalSubmit,
}) {
  const isUpdate = Boolean(selectedCategory && selectedCategory.id);

  const form = useForm({
    resolver: zodResolver(
      isUpdate ? updateCategorySchema : createCategorySchema
    ),
    defaultValues: {
      name: "",
      image: null,
      status: "active",
    },
  });
  const { control, handleSubmit, formState, reset } = form;
  const { errors } = formState;

  // Reset form when modal opens/closes or selectedCategory changes
  useEffect(() => {
    if (isOpen) {
      if (isUpdate && selectedCategory) {
        // Edit mode - populate form with existing data
        reset({
          name: selectedCategory.name ?? "",
          image: selectedCategory.image ?? null,
          status: selectedCategory.status ?? "active",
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
  }, [isOpen, selectedCategory, isUpdate, reset]);

  const onSubmit = (data) => {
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
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <Form {...form}>
        <DialogContent className="sm:max-w-[425px] md:max-w-[750px] max-h-[80vh] overflow-y-auto bg-white p-6 rounded-lg shadow-md">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-lg font-semibold">
              {isUpdate ? "Edit Category" : "Create Category"}
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              {isUpdate
                ? "Edit the details of the category."
                : "Fill in the details to create a new category."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
              <FormField
                control={control}
                name="name"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Category Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter category name" {...field} />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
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
                  <FormItem className="min-w-[250px] ">
                    <FormLabel>Image</FormLabel>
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
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" onClick={handleClose}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit">
                {isUpdate ? "Update Category" : "Create Category"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>{" "}
      </Form>
    </Dialog>
  );
}

export default CategoryFormModal;
