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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Popover } from "antd";
import { FaQuestionCircle } from "react-icons/fa";
import MediaUploader from "../MediaUploader";
import DocumentUploader from "../DocumentUploader";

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

// Document schema
const documentSchema = z.object({
  url: z.string().url(),
  publicId: z.string().trim().optional(),
  altText: z.string().trim().optional(),
  resourceType: z.enum(["image", "raw"]).default("raw").optional(),
});

// Master Content Types
const MASTER_CONTENT_TYPES = [
  "text",
  "number",
  "json",
  "html",
  "image",
  "document",
];

// Base object schema without refinements
const baseMasterContentSchema = z.object({
  key: z.string().min(1, "Key is required"),
  type: z.enum(MASTER_CONTENT_TYPES, {
    required_error: "Type is required",
  }),
  value: z.string().optional(),
  description: z.string().optional(),
  image: imageSchema.optional().nullable(),
  files: z.array(documentSchema).optional().nullable(), // <-- changed from file to files
});

// Create schema with refinements - completely exclude unwanted fields
const createMasterContentSchema = z.preprocess(
  (data) => {
    // Preprocessing to remove unwanted fields based on type
    if (data && typeof data === "object") {
      const cleaned = { ...data };

      if (data.type !== "image") {
        delete cleaned.image;
      }
      if (data.type !== "document") {
        delete cleaned.files;
      }
      if (data.type === "image" || data.type === "document") {
        delete cleaned.value;
      }

      return cleaned;
    }
    return data;
  },
  baseMasterContentSchema.refine(
    (data) => {
      // Validation logic
      if (data.type === "image") {
        return true;
      }
      if (data.type === "document") {
        return true;
      }
      if (data.type && ["text", "number", "json", "html"].includes(data.type)) {
        return true;
      }
      return true;
    },
    {
      message: "Invalid content configuration",
    }
  )
);

// Update schema - extend the base schema first, then add refinements
const updateMasterContentSchema = z.preprocess(
  (data) => {
    // Preprocessing to remove unwanted fields based on type
    if (data && typeof data === "object") {
      const cleaned = { ...data };

      if (data.type !== "image") {
        delete cleaned.image;
      }
      if (data.type !== "document") {
        delete cleaned.files;
      }
      if (data.type === "image" || data.type === "document") {
        delete cleaned.value;
      }

      return cleaned;
    }
    return data;
  },
  baseMasterContentSchema
    .extend({
      id: objectIdValidator.optional(),
    })
    .partial()
    .refine(
      (data) => {
        // Same validation logic for updates
        if (data.type === "image") {
          return true;
        }
        if (data.type === "document") {
          return true;
        }
        if (
          data.type &&
          ["text", "number", "json", "html"].includes(data.type)
        ) {
          return true;
        }
        return true;
      },
      {
        message: "Invalid content configuration",
      }
    )
);

export function MasterContentFormModal({
  isOpen,
  setIsOpen,
  selectedMasterContent,
  selectedKey,
  selectedKeyRule,
  handleModalSubmit,
  handleDelete,
  isLoading = false,
  isDeleting = false,
}) {
  const isUpdate = Boolean(selectedMasterContent && selectedMasterContent.id);

  // Format key name for display
  const formatKeyName = (key) => {
    return key
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const form = useForm({
    resolver: zodResolver(
      isUpdate ? updateMasterContentSchema : createMasterContentSchema
    ),
    defaultValues: {
      key: "",
      type: "text",
      value: "",
      description: "",
      image: null,
      files: [],
    },
  });

  const { control, handleSubmit, formState, reset, watch, setValue } = form;
  const { errors } = formState;
  const watchType = watch("type");
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Reset form when modal opens/closes or selectedMasterContent changes
  useEffect(() => {
    if (isOpen) {
      setIsInitialLoad(true);
      if (isUpdate && selectedMasterContent) {
        // Edit mode - populate form with existing data
        console.log(
          "Resetting form with selectedMasterContent:",
          selectedMasterContent
        );
        console.log("Raw files from API:", selectedMasterContent.files);

        // Ensure files have the required 'type' field for DocumentUploader
        const filesWithType = Array.isArray(selectedMasterContent.files)
          ? selectedMasterContent.files.map((file) => ({
              ...file,
              type: file.type || "Other",
              verified: file.verified || false,
            }))
          : [];

        console.log("Files with type added:", filesWithType);

        const resetData = {
          key: selectedMasterContent.key ?? "",
          type: selectedMasterContent.type ?? "text",
          value: selectedMasterContent.value ?? "",
          description: selectedMasterContent.description ?? "",
          image: selectedMasterContent.image ?? null,
          files: filesWithType,
        };

        console.log("Resetting form with data:", resetData);
        reset(resetData);
      } else {
        // Create mode - reset to defaults with selected key and rule type
        const defaultType = selectedKeyRule?.type || "text";
        reset({
          key: selectedKey ?? "",
          type: defaultType,
          value: "",
          description: "",
          image: null,
          files: [],
        });
      }
      // Allow a brief moment for the form to settle, then mark initial load as complete
      setTimeout(() => setIsInitialLoad(false), 150);
    } else {
      // When modal closes, completely reset form
      reset({
        key: "",
        type: "text",
        value: "",
        description: "",
        image: null,
        files: [],
      });
      setIsInitialLoad(true);
    }
  }, [
    isOpen,
    selectedMasterContent,
    selectedKey,
    selectedKeyRule,
    isUpdate,
    reset,
  ]);

  // Clear file/image fields when type changes (but not during initial load)
  useEffect(() => {
    console.log(
      "Type change effect - watchType:",
      watchType,
      "isInitialLoad:",
      isInitialLoad
    );
    if (watchType && !isInitialLoad) {
      console.log("Clearing fields based on type change");
      if (watchType !== "image") {
        setValue("image", null, { shouldValidate: false, shouldDirty: false });
      }
      if (watchType !== "document") {
        console.log("Type is not document, clearing files");
        setValue("files", [], { shouldValidate: false, shouldDirty: false });
        setTimeout(() => {
          setValue("files", [], { shouldValidate: false, shouldDirty: false });
        }, 100);
      }
      // Clear value field for file types
      if (watchType === "image" || watchType === "document") {
        setValue("value", "", { shouldValidate: false, shouldDirty: false });
      }
    }
  }, [watchType, setValue, isInitialLoad]);

  // Additional cleanup to ensure file/image are completely null when not needed (but not during initial load)
  useEffect(() => {
    if (!isInitialLoad) {
      const currentValues = form.getValues();

      // If type is not document, ensure file is completely null
      if (currentValues.type !== "document") {
        if (currentValues.files && currentValues.files.length > 0) {
          setValue("files", [], { shouldValidate: false, shouldDirty: false });
          setTimeout(() => {
            setValue("files", [], {
              shouldValidate: false,
              shouldDirty: false,
            });
          }, 50);
        }
      }

      // If type is not image, ensure image is completely null
      if (currentValues.type !== "image") {
        if (currentValues.image !== null && currentValues.image !== undefined) {
          console.log("Force clearing image field:", currentValues.image);
          setValue("image", null, {
            shouldValidate: false,
            shouldDirty: false,
          });
        }
      }
    }
  }, [watchType, form, setValue, isInitialLoad]);

  console.log("Form errors:", errors);
  console.log("Form data:", form.getValues());
  console.log("Form files field:", form.watch("files"));
  const onSubmit = async (data) => {
    try {
      // Force clear inappropriate fields right before submission
      if (data.type !== "document") {
        data.files = [];
        delete data.files;
      }
      if (data.type !== "image") {
        data.image = null;
        delete data.image;
      }

      // Create a completely new object with only the required fields
      const cleanedData = {};

      cleanedData.key = data.key;
      cleanedData.type = data.type;
      if (data.description) {
        cleanedData.description = data.description;
      }

      if (data.type === "image") {
        if (data.image && data.image.url) {
          cleanedData.image = data.image;
        }
      } else if (data.type === "document") {
        if (Array.isArray(data.files) && data.files.length > 0) {
          cleanedData.files = data.files.filter((f) => f && f.url);
        }
      } else {
        cleanedData.value = data.value || "";
      }

      await handleModalSubmit(cleanedData);
    } catch (error) {
      console.error("Form submission error:", error);
    }
  };
  console.log("xcv", selectedMasterContent);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px] md:max-w-[750px] max-h-[80vh] overflow-y-auto bg-white p-6 rounded-lg shadow-md">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-lg font-semibold">
            {isUpdate
              ? "Edit Master Content"
              : `Add ${selectedKey ? formatKeyName(selectedKey) : "Master Content"}`}
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-600">
            {isUpdate
              ? "Update the master content information below."
              : "Fill in the details to create new master content."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
              {/* Key Field */}
              <FormField
                control={control}
                name="key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Key
                      <span className="text-red-500 ml-1">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Enter key"
                        disabled={!isUpdate && selectedKey} // Disable if creating with selected key
                        className={!isUpdate && selectedKey ? "bg-gray-50" : ""}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              {/* Type Selection */}
              <FormField
                control={control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Type
                      <span className="text-red-500 ml-1">*</span>
                    </FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          // No longer need to reset file upload toggle
                        }}
                        value={field.value}
                        disabled={selectedKeyRule} // Disable if there's a rule for this key
                      >
                        <SelectTrigger
                          className={`w-full ${selectedKeyRule ? "bg-gray-50" : ""}`}
                        >
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          {MASTER_CONTENT_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type.charAt(0).toUpperCase() + type.slice(1)}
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

              {/* Value Field - Show for non-file types only */}
              {watchType !== "document" && watchType !== "image" && (
                <FormField
                  control={control}
                  name="value"
                  render={({ field }) => (
                    <FormItem
                      className={
                        watchType === "html" || watchType === "json"
                          ? "md:col-span-2"
                          : ""
                      }
                    >
                      <FormLabel className="text-sm font-medium text-gray-700">
                        Value
                        <span className="text-red-500 ml-1">*</span>
                      </FormLabel>
                      <FormControl>
                        {watchType === "html" || watchType === "json" ? (
                          <Textarea
                            {...field}
                            placeholder={`Enter ${watchType} content...`}
                            rows={4}
                          />
                        ) : (
                          <Input
                            {...field}
                            type={watchType === "number" ? "number" : "text"}
                            placeholder={`Enter ${watchType} value...`}
                          />
                        )}
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
              )}

              {/* File Upload Components for image and document types */}
              {(watchType === "document" || watchType === "image") && (
                <div className="md:col-span-2">
                  {watchType === "image" ? (
                    // MediaUploader for images/media
                    <FormField
                      control={control}
                      name="image"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Upload Media
                            <span className="text-red-500 ml-1">*</span>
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
                                  resourceType:
                                    files[0]?.resourceType || "image",
                                });
                              }}
                              acceptedTypes={
                                selectedKeyRule?.allowedExtensions || [
                                  "image/jpeg",
                                  "image/png",
                                  "image/gif",
                                  "image/webp",
                                ]
                              }
                              maxSize={5}
                              folder="master-content"
                            />
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />
                  ) : (
                    // DocumentUploader for files
                    <FormField
                      control={control}
                      name="files"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700">
                            Upload File(s)
                            <span className="text-red-500 ml-1">*</span>
                          </FormLabel>
                          <FormControl>
                            <DocumentUploader
                              value={field.value}
                              onChange={(files) => {
                                // Always set as array
                                const filesArray = Array.isArray(files)
                                  ? files
                                  : [files];
                                const mappedFiles = filesArray
                                  .filter((file) => file?.url)
                                  .map((file) => ({
                                    url: file.url,
                                    type: file.type || "Other",
                                    publicId: file.publicId || "",
                                    resourceType: "raw",
                                    verified: file.verified || false,
                                  }));
                                field.onChange(mappedFiles);
                              }}
                              acceptedTypes={
                                selectedKeyRule?.allowedExtensions || [
                                  "application/pdf",
                                  "application/msword",
                                  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                                  "text/plain",
                                ]
                              }
                              maxSize={
                                selectedKeyRule?.maxFiles === 1 ? 10 : 10
                              }
                              folder="master-content"
                              fileCount={selectedKeyRule?.maxFiles || 1}
                              documentTypes={
                                selectedKeyRule?.documentTypes &&
                                selectedKeyRule.documentTypes.length > 0
                                  ? selectedKeyRule.documentTypes
                                  : []
                              }
                              needsVerification={false}
                              fileTitle={
                                selectedKey
                                  ? formatKeyName(selectedKey)
                                  : "Document"
                              }
                            />
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              )}

              {/* Description */}
              <FormField
                control={control}
                name="description"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Description
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Enter description..."
                        rows={3}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="flex justify-between">
              <div className="flex space-x-2">
                <DialogClose asChild>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isLoading || isDeleting}
                  >
                    Cancel
                  </Button>
                </DialogClose>
                {isUpdate && handleDelete && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleDelete}
                    disabled={isLoading || isDeleting}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    {isDeleting ? "Deleting..." : "Delete"}
                  </Button>
                )}
              </div>
              <Button
                type="submit"
                disabled={isLoading || isDeleting}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isLoading
                  ? "Saving..."
                  : isUpdate
                    ? "Update Master Content"
                    : "Create Master Content"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
