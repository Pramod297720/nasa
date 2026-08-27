import React, { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/auth/useAuth";
import { serviceFormSchema } from "./serviceSchema";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Icons
import { Trash2 } from "lucide-react";
import {
  FaQuestionCircle,
  FaSave,
  FaTrash,
  FaArrowLeft,
  FaInfoCircle,
  FaTags,
  FaImages,
  FaChevronCircleUp,
  FaChevronCircleDown,
} from "react-icons/fa";

// Custom Components
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import MediaUploader from "@/features/master/components/MediaUploader1";

// Services
import serviceService from "@/services/serviceService";
import serviceCategoryService from "@/services/serviceCategoryService";
import TagInput from "../components/tagInput/TagInput";
import { Route } from "@/routes/(app)/inventory/services/$serviceId";
import { Modal } from "antd";

const ServiceDetail = () => {
  const { serviceId } = Route.useLoaderData();

  return (
    <div>
      <ServiceDetailForm serviceId={serviceId} />
    </div>
  );
};

// Handle form validation errors and scroll to the first error field
const handleFormErrors = (form, setIsMediaOpen) => {
  const errors = form.formState.errors;
  if (Object.keys(errors).length > 0) {
    // Open accordions if there are errors in those sections
    if (errors.medias || errors.thumbnailImage) {
      setIsMediaOpen(true);
    }

    // Scroll to the first error
    const firstErrorField = Object.keys(errors)[0];
    const element = document.querySelector(`[name="${firstErrorField}"]`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.focus();
    }
  }
};

const ServiceDetailForm = ({ serviceId }) => {
  // Service SubCategories state
  const [serviceSubCategorySearchTerm, setServiceSubCategorySearchTerm] =
    useState("");
  const [selectedServiceSubCategory, setSelectedServiceSubCategory] =
    useState(null);

  const { loggedInUser } = useAuth();

  // Initialize form before using it in useQuery
  const form = useForm({
    resolver: zodResolver(serviceFormSchema),
    mode: "onChange",
    defaultValues: {
      mode: serviceId !== "new" ? "update" : "create",
      name: "",
      description: "",
      shortDescription: "",
      serviceCategory: undefined,
      serviceSubCategory: undefined,
      vendor: undefined,
      price: 0,
      comparePrice: 0,
      pricingUnit: "per_job",
      location: "",
      tags: [],
      medias: [],
      thumbnailImage: null,
      isFeatured: false,
      status: "active",
    },
  });
  const [discardChangesModalOpen, setDiscardChangesModalOpen] = useState(false);

  // TanStack Query for serviceSubCategories
  const {
    data: serviceSubCategories = [],
    isLoading: serviceSubCategoriesLoading,
    refetch: refetchServiceSubCategories,
  } = useQuery({
    queryKey: [
      "serviceSubCategories",
      form.getValues("serviceCategory"),
      serviceSubCategorySearchTerm,
    ],
    queryFn: async () => {
      const categoryId = form.getValues("serviceCategory");
      if (!categoryId) return [];
      // Fetch subcategories for selected service category
      const res = await serviceCategoryService.getServiceSubCategoriesById(
        categoryId,
        serviceSubCategorySearchTerm
      );
      return res.data || [];
    },
    enabled: !!form.getValues("serviceCategory"),
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });

  const [isMediaOpen, setIsMediaOpen] = useState(false);

  // Service Categories state
  const [serviceCategorySearchTerm, setServiceCategorySearchTerm] =
    useState("");
  const [serviceCategoriesPage, setServiceCategoriesPage] = useState(1);
  const [selectedServiceCategory, setSelectedServiceCategory] = useState(null);

  // Service Categories Query
  const {
    data: serviceCategoriesData = [],
    isLoading: serviceCategoriesLoading,
    isFetching: serviceCategoriesFetching,
    refetch: refetchServiceCategories,
  } = useQuery({
    queryKey: [
      "serviceCategories",
      serviceCategorySearchTerm,
      serviceCategoriesPage,
    ],
    queryFn: async () => {
      const res = await serviceCategoryService.getServiceCategory({
        searchTerm: serviceCategorySearchTerm,
        page: serviceCategoriesPage,
        size: 10,
      });
      return res.data;
    },
    keepPreviousData: true,
  });
  const serviceCategories = serviceCategoriesData;
  const serviceCategoriesHasMore = serviceCategories.length === 10;

  useEffect(() => {
    setServiceCategoriesPage(1);
  }, [serviceCategorySearchTerm]);

  const loadMoreServiceCategories = () => {
    if (serviceCategoriesLoading || !serviceCategoriesHasMore) return;
    setServiceCategoriesPage((prev) => prev + 1);
  };

  // Service Data Query
  const {
    data: serviceData,
    isPending: isServicePending,
    error: serviceError,
  } = useQuery({
    queryKey: ["service", serviceId],
    queryFn: async () => {
      const response = await serviceService.getServiceById(serviceId);
      if (!response?.data) {
        throw new Error("Service not found");
      }
      return response.data;
    },
    enabled: serviceId !== "new" && !!serviceId,
    retry: false,
  });

  // Form Reset Effect
  useEffect(() => {
    if (serviceData) {
      // Debug: Log the backend data
      console.log("Backend data:", serviceData);

      const formData = {
        mode: "update",
        name: serviceData.name || "",
        description: serviceData.description || "",
        shortDescription: serviceData.shortDescription || "",
        serviceCategory:
          serviceData.serviceCategory?.id ||
          serviceData.serviceCategory ||
          undefined,
        serviceSubCategory:
          serviceData.serviceSubCategory?.id ||
          serviceData.serviceSubCategory ||
          undefined,
        vendor: loggedInUser?.vendor?.id || null,
        price: serviceData.price || 0,
        comparePrice: serviceData.comparePrice || 0,
        pricingUnit: serviceData.pricingUnit || "per_job",
        location: serviceData.location || "",
        tags: serviceData.tags || [],
        medias: serviceData.medias || [],
        thumbnailImage: serviceData.thumbnailImage || null,
        isFeatured: serviceData.isFeatured || false,
        status: serviceData.status || "active",
      };

      form.reset(formData);

      // Set selected objects for display
      if (serviceData.serviceCategory) {
        setSelectedServiceCategory(serviceData.serviceCategory);
      }
      if (serviceData.serviceSubCategory) {
        setSelectedServiceSubCategory(serviceData.serviceSubCategory);
      }
    }
  }, [serviceData, form]);

  const { control, handleSubmit } = form;
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Service Mutation
  const serviceMutation = useMutation({
    mutationFn: async (data) => {
      if (serviceId === "new") {
        return await serviceService.createService(data);
      } else {
        return await serviceService.updateService(serviceId, data);
      }
    },
    onSuccess: (data) => {
      if (!data.success) {
        throw new Error(data.error?.message || "Failed to save service");
      }

      // Invalidate and refetch service data
      queryClient.invalidateQueries(["service", serviceId]);
      queryClient.invalidateQueries(["services"]);

      if (serviceId === "new") {
        // If creating a new service, navigate to the newly created service detail page
        navigate({ to: `/inventory/services/${data.data.id}` });
      } else {
        // If updating an existing service, navigate back to services list
        navigate({ to: "/inventory/services" });
      }
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message || "Failed to save service";
      console.error("Service save error:", errorMessage);
    },
  });

  // Delete Service Handler
  const handleDeleteService = async (deleteType = "soft") => {
    const actionText =
      deleteType === "hard" ? "permanently delete" : "deactivate";
    const confirmed = window.confirm(
      `Are you sure you want to ${actionText} this service? ${
        deleteType === "hard"
          ? "This action cannot be undone."
          : "You can reactivate it later."
      }`
    );

    if (!confirmed) {
      return;
    }

    try {
      if (deleteType === "hard") {
        await serviceService.deleteService(serviceId);
      } else {
        // Soft delete - update logic (status removed)
        await serviceService.updateService(serviceId, {});
      }

      queryClient.invalidateQueries(["services"]);
      queryClient.invalidateQueries(["service", serviceId]);

      const successText =
        deleteType === "hard" ? "permanently deleted" : "deactivated";
      console.log(`Service ${successText} successfully`);

      if (deleteType === "hard") {
        navigate({ to: "/inventory/services" });
      }
    } catch (error) {
      const actionText = deleteType === "hard" ? "delete" : "deactivate";
      console.error(`Error ${actionText} service:`, error);
    }
  };

  // Form Submit Handler
  const handleFormSubmit = async (e) => {
    e.preventDefault();

    // Trigger validation
    const isValid = await form.trigger();

    if (!isValid) {
      handleFormErrors(form, setIsMediaOpen);
      return;
    } else {
      // Call the actual submit handler
      handleSubmit(onSubmit)(e);
    }
  };

  // Form Submit Logic
  const onSubmit = async (data) => {
    let submitServiceData = {
      ...data,
      serviceCategory: data.serviceCategory || null,
      vendor: data.vendor || null,
      thumbnailImage: data.thumbnailImage || null,
      medias: data.medias || [],
      tags: data.tags || [],
      status: data.status || "active",
    };

    // Remove mode and id if present
    delete submitServiceData.mode;
    delete submitServiceData.id;

    // Clean object deeply
    const cleanObject = (obj) => {
      return Object.fromEntries(
        Object.entries(obj).filter(([_, v]) => {
          if (v === null || v === undefined || v === "") return false;
          if (Array.isArray(v) && v.length === 0) return false;
          if (typeof v === "object" && Object.keys(v).length === 0)
            return false;
          return true;
        })
      );
    };

    submitServiceData = cleanObject(submitServiceData);

    serviceMutation.mutate(submitServiceData);
  };
  console.log("Form errors: ", form.formState.errors);
  if (serviceId !== "new" && isServicePending) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading service...</p>
        </div>
      </div>
    );
  }

  if (serviceError) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-red-600 mb-4">Failed to load service</p>
          <Button onClick={() => navigate({ to: "/inventory/services" })}>
            Back to Services
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto w-full px-2 sm:px-4 md:px-6 py-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Service Detail Form
        </h1>
        <p className="text-gray-600">
          Create and manage your service information
        </p>
        {serviceData && (
          <p className="text-sm text-gray-500 mt-1">
            Service ID: {serviceData.id}
          </p>
        )}
      </div>

      <Form {...form}>
        <form
          onSubmit={handleFormSubmit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
            }
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-6">
            {/* Basic Information */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FaInfoCircle className="text-blue-600" />
                  <span>Basic Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="min-w-[180px]">
                      <FormLabel>Service Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter service name" {...field} />
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                  <FormField
                    control={control}
                    name="price"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel className="flex items-center gap-1">
                          Price *
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span
                                  className="text-muted-foreground cursor-pointer"
                                  tabIndex={0}
                                >
                                  <FaQuestionCircle className="text-xs" />
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="right">
                                <p className="text-sm max-w-xs">
                                  Set the price customers will pay for this
                                  service.
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter service price"
                            value={field.value || ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              field.onChange(value === "" ? 0 : Number(value));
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
                      <FormItem className="min-w-[180px]">
                        <FormLabel className="flex items-center gap-1">
                          Compare Price
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span
                                  className="text-muted-foreground cursor-pointer"
                                  tabIndex={0}
                                >
                                  <FaQuestionCircle className="text-xs" />
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="right">
                                <p className="text-sm max-w-xs">
                                  Optional. Displays the original (higher) price
                                  crossed out to highlight discounts.
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            placeholder="Enter compare price"
                            value={field.value || ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              field.onChange(value === "" ? 0 : Number(value));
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
                    name="pricingUnit"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel>Pricing Unit *</FormLabel>
                        <FormControl>
                          <Select
                            onValueChange={(value) => {
                              if (value !== "") field.onChange(value);
                            }}
                            value={field.value}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select unit" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="per_hour">Per Hour</SelectItem>
                              <SelectItem value="per_day">Per Day</SelectItem>
                              <SelectItem value="per_job">Per Job</SelectItem>
                              <SelectItem value="per_unit">Per Unit</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Service Categorization */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FaTags className="text-blue-600" />
                  <span>Categorization</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={control}
                  name="serviceCategory"
                  render={({ field }) => {
                    let selectData = serviceCategories;
                    let selectedObj = serviceCategories.find(
                      (sc) => sc.id === field.value
                    );
                    if (!selectedObj && field.value) {
                      selectedObj = { id: field.value, name: "Loading..." };
                      selectData = [selectedObj, ...serviceCategories];
                    }
                    return (
                      <FormItem className="min-w-[180px]">
                        <FormLabel>Service Category *</FormLabel>
                        <FormControl>
                          <SearchableSelect
                            value={field.value}
                            onValueChange={(id) => {
                              field.onChange(id);
                              const selected = serviceCategories.find(
                                (sc) => sc.id === id
                              );
                              setSelectedServiceCategory(selected);
                            }}
                            searchTerm={serviceCategorySearchTerm}
                            setSearchTerm={setServiceCategorySearchTerm}
                            data={selectData}
                            isLoading={serviceCategoriesLoading}
                            hasMore={serviceCategoriesHasMore}
                            loadMore={loadMoreServiceCategories}
                            placeholder="Search service categories..."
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
                {/* Service SubCategory Field */}
                <FormField
                  control={control}
                  name="serviceSubCategory"
                  render={({ field }) => {
                    let selectData = serviceSubCategories;
                    let selectedObj = serviceSubCategories.find(
                      (sc) => sc.id === field.value
                    );
                    if (!selectedObj && field.value) {
                      selectedObj = { id: field.value, name: "Loading..." };
                      selectData = [selectedObj, ...serviceSubCategories];
                    }
                    return (
                      <FormItem className="min-w-[180px]">
                        <FormLabel>Service SubCategory</FormLabel>
                        <FormControl>
                          <SearchableSelect
                            value={field.value}
                            onValueChange={(id) => {
                              field.onChange(id);
                              const selected = serviceSubCategories.find(
                                (sc) => sc.id === id
                              );
                              setSelectedServiceSubCategory(selected);
                            }}
                            searchTerm={""}
                            setSearchTerm={() => {}}
                            data={selectData}
                            isLoading={serviceSubCategoriesLoading}
                            hasMore={false}
                            loadMore={() => {}}
                            placeholder="Search service subcategories..."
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
              </CardContent>
            </Card>

            {/* Service Description */}
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <i className="fas fa-align-left text-blue-600"></i>
                  <span>Service Description</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={control}
                    name="shortDescription"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel>Short Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter a short description"
                            {...field}
                            rows={3}
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-h-32 max-h-32 overflow-y-scroll resize-none"
                          />
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage>
                            <span className="text-xs text-gray-500">
                              Keep it concise and engaging
                            </span>
                          </FormMessage>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter a detailed description"
                            {...field}
                            rows={3}
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-h-32 max-h-32 overflow-y-scroll resize-none"
                          />
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage>
                            <p className="text-xs text-gray-500">
                              Provide comprehensive service details
                            </p>
                          </FormMessage>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Additional Information */}
            <Collapsible
              open={isMediaOpen}
              onOpenChange={setIsMediaOpen}
              className="lg:col-span-3"
            >
              <Card>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-gray-50">
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <i className="fas fa-cog text-blue-600"></i>
                        <span>Additional Information</span>
                      </div>
                      {isMediaOpen ? (
                        <FaChevronCircleUp className="text-gray-400" />
                      ) : (
                        <FaChevronCircleDown className="text-gray-400" />
                      )}
                    </CardTitle>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                      <FormField
                        control={control}
                        name="location"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>Location</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Service location"
                                {...field}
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
                        name="status"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px] w-full">
                            <FormLabel>Status</FormLabel>
                            <FormControl>
                              <Select
                                onValueChange={(value) => {
                                  if (value !== "") field.onChange(value);
                                }}
                                value={field.value}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="active">Active</SelectItem>
                                  <SelectItem value="inactive">
                                    Inactive
                                  </SelectItem>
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
                        name="isFeatured"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <div className="flex items-center space-x-3 py-2">
                              <Switch
                                id="isFeatured"
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                              <FormLabel
                                htmlFor="isFeatured"
                                className="text-sm font-medium text-gray-700 cursor-pointer"
                              >
                                Featured Service
                              </FormLabel>
                            </div>
                            <div className="min-h-[1.25rem]">
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={control}
                      name="tags"
                      render={({ field }) => (
                        <FormItem className="min-w-[180px]">
                          <FormLabel>Tags</FormLabel>
                          <FormControl>
                            <div data-field="tags">
                              <TagInput
                                placeholder="Press enter or comma to add tags"
                                {...field}
                                onChange={(data) => {
                                  field.onChange(data);
                                }}
                              />
                            </div>
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <FormField
                        control={control}
                        name="thumbnailImage"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>Thumbnail Image</FormLabel>
                            <FormControl>
                              <div
                                data-field="thumbnailImage"
                                className="w-full max-w-full overflow-hidden"
                              >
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
                                  fileCount={1}
                                  fileTypes={["image/*"]}
                                />
                              </div>
                            </FormControl>
                            <div className="min-h-[1.25rem]">
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={control}
                        name="medias"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>Service Images</FormLabel>
                            <FormControl>
                              <div
                                data-field="medias"
                                className="w-full max-w-full overflow-hidden"
                              >
                                <MediaUploader
                                  value={field.value}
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
                                        resourceType:
                                          file?.resourceType || "image",
                                      }))
                                    );
                                  }}
                                  fileCount={5}
                                  fileTypes={["image/*"]}
                                />
                              </div>
                            </FormControl>
                            <div className="min-h-[1.25rem]">
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          </div>
          <div className="w-full flex justify-end mt-2">
            <span className="text-sm text-gray-500 italic ">
              By clicking <b>Save Service</b>, you agree to the{" "}
              <a
                href="/terms/service-provider-terms"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-blue-600 hover:text-blue-800"
              >
                service provider terms
              </a>{" "}
              as outlined by the platform.
            </span>
          </div>

          <div className="flex justify-end space-x-2 mt-6 p-4">
            <Button
              type="submit"
              disabled={serviceMutation.isPending}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {serviceMutation.isPending ? "Saving..." : "Save Service"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={(e) => {
                e.preventDefault();
                setDiscardChangesModalOpen(true);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Form>
      {/* create a on cancel clicked modal on clicked shows, all changes made will be reverted!  */}
      <Modal
        title="Discard Changes?"
        centered
        open={discardChangesModalOpen}
        onCancel={() => {
          setDiscardChangesModalOpen(false);
        }}
        onOk={() => {
          navigate({ to: "/inventory/services" });
        }}
      >
        <p className="text-sm">
          Are you sure you want to discard all changes made to this service?
        </p>
      </Modal>
    </div>
  );
};

export default ServiceDetail;
