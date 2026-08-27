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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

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
  FaTrashRestore,
} from "react-icons/fa";

// Custom Components
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import MediaUploader from "@/features/master/components/MediaUploader";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";

// Services
import serviceService from "@/services/serviceService";
import serviceCategoryService from "@/services/serviceCategoryService";
import vendorService from "@/services/vendorService";
import { Route } from "@/routes/(app)/inventory/services/$serviceId";
import TagInput from "../components/tagInput/TagInput";

const ServiceDetail = () => {
  const { serviceId } = Route.useLoaderData();

  return (
    <div className="dark:bg-gray-900 min-h-screen">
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
  // Service form initialization (must be first)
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
      status: "active",
      location: "",
      tags: [],
      medias: [],
      thumbnailImage: null,
      isFeatured: false,
    },
  });

  // Service SubCategories state
  const [selectedServiceSubCategory, setSelectedServiceSubCategory] =
    useState(null);

  // TanStack Query for serviceSubCategories
  const {
    data: serviceSubCategories = [],
    isLoading: serviceSubCategoriesLoading,
    refetch: refetchServiceSubCategories,
  } = useQuery({
    queryKey: ["serviceSubCategories", form.getValues("serviceCategory")],
    queryFn: async () => {
      const categoryId = form.getValues("serviceCategory");
      if (!categoryId) return [];
      console.log("Fetching sub-categories for categoryId:", categoryId);
      const res =
        await serviceCategoryService.getServiceSubCategoriesById(categoryId);

      console.log("Fetched sub-categories:", res);
      return res.data || [];
    },
    enabled: !!form.getValues("serviceCategory"),
    staleTime: 5 * 60 * 1000,
    keepPreviousData: true,
  });

  // Refetch subcategories when serviceCategory changes
  useEffect(() => {
    refetchServiceSubCategories();
  }, [form.watch("serviceCategory")]);

  // On load, if serviceData has serviceCategory, refetch subcategories
  useEffect(() => {
    if (form.watch("serviceCategory")) {
      refetchServiceSubCategories();
    }
  }, [form.watch("serviceCategory"), refetchServiceSubCategories]);
  const { loggedInUser } = useAuth();

  const [isMediaOpen, setIsMediaOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Service Categories state
  const [serviceCategorySearchTerm, setServiceCategorySearchTerm] =
    useState("");
  const [serviceCategoriesPage, setServiceCategoriesPage] = useState(1);
  const [selectedServiceCategory, setSelectedServiceCategory] = useState(null);

  // Vendors state
  const [vendorSearchTerm, setVendorSearchTerm] = useState("");
  const [vendorsPage, setVendorsPage] = useState(1);
  const [selectedVendor, setSelectedVendor] = useState(null);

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

  // Vendors Query
  const {
    data: vendorsData = [],
    isLoading: vendorsLoading,
    isFetching: vendorsFetching,
    refetch: refetchVendors,
  } = useQuery({
    queryKey: ["vendors", vendorSearchTerm, vendorsPage],
    queryFn: async () => {
      const res = await vendorService.getVendors({
        searchTerm: vendorSearchTerm,
        page: vendorsPage,
        size: 10,
      });
      return res.data || [];
    },
    keepPreviousData: true,
  });
  const vendors = Array.isArray(vendorsData) ? vendorsData : [];
  const vendorsHasMore = vendors.length === 10;

  // Pagination handlers
  useEffect(() => {
    setServiceCategoriesPage(1);
  }, [serviceCategorySearchTerm]);

  useEffect(() => {
    setVendorsPage(1);
  }, [vendorSearchTerm]);

  const loadMoreServiceCategories = () => {
    if (serviceCategoriesLoading || !serviceCategoriesHasMore) return;
    setServiceCategoriesPage((prev) => prev + 1);
  };

  const loadMoreVendors = () => {
    if (vendorsLoading || !vendorsHasMore) return;
    setVendorsPage((prev) => prev + 1);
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
      // Debug: Log the status value from backend
      console.log("Backend data:", serviceData);
      console.log(
        "Backend status value:",
        serviceData.status,
        "Type:",
        typeof serviceData.status
      );

      // Ensure status is always a valid enum value
      const validStatus =
        serviceData.status === "active" || serviceData.status === "inactive"
          ? serviceData.status
          : "inactive";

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
        vendor: serviceData.vendor?.id || serviceData.vendor || undefined,
        price: serviceData.price || 0,
        comparePrice: serviceData.comparePrice || 0,
        pricingUnit: serviceData.pricingUnit || "per_job",
        status: validStatus,
        location: serviceData.location || "",
        tags: serviceData.tags || [],
        medias: serviceData.medias || [],
        thumbnailImage: serviceData.thumbnailImage || null,
        isFeatured: serviceData.isFeatured || false,
      };

      form.reset(formData);

      // Set selected objects for display
      if (serviceData.serviceCategory) {
        setSelectedServiceCategory(serviceData.serviceCategory);
      }
      if (serviceData.vendor) {
        setSelectedVendor(serviceData.vendor);
      }
      // Optionally set selectedServiceSubCategory if you use it in UI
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
      navigate({ to: "/inventory/services" });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message || "Failed to save service";
      console.error("Service save error:", errorMessage);
    },
  });

  // Delete Service Handler
  const handleDeleteService = async () => {
    try {
      await serviceService.deleteService(serviceId);

      queryClient.invalidateQueries(["services"]);
      queryClient.invalidateQueries(["service", serviceId]);

      console.log(`Service permanently deleted successfully`);
      navigate({ to: "/inventory/services" });
    } catch (error) {
      console.error(`Error deleting service:`, error);
    }
  };

  // Restore Service Handler
  const handleRestoreService = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to restore this service?`
    );

    if (!confirmed) {
      return;
    }

    try {
      await serviceService.restoreService(serviceId);

      queryClient.invalidateQueries(["services"]);
      queryClient.invalidateQueries(["service", serviceId]);

      console.log(`Service restored successfully`);
      window.location.reload(); // Reload to show updated status
    } catch (error) {
      console.error(`Error restoring service:`, error);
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
      serviceSubCategory: data.serviceSubCategory || null,
      vendor: data.vendor || null,
      thumbnailImage: data.thumbnailImage || null,
      medias: data.medias || [],
      tags: data.tags || [],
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
      <div className="flex items-center justify-center min-h-[400px] dark:bg-gray-900">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading service...</p>
        </div>
      </div>
    );
  }

  if (serviceError) {
    return (
      <div className="flex items-center justify-center min-h-[400px] dark:bg-gray-900">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-4">Failed to load service</p>
          <Button onClick={() => navigate({ to: "/inventory/services" })}>
            Back to Services
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto w-full px-2 sm:px-4 md:px-6 py-4 dark:bg-gray-900 min-h-screen">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Service Detail Form
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Create and manage your service information
        </p>
        {serviceData && (
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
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
          <fieldset
            disabled={
              serviceMutation.isLoading || serviceData?.markedForDeletion
            }
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-6">
              {/* Basic Information */}
              <Card className="lg:col-span-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2 dark:text-white">
                    <FaInfoCircle className="text-blue-600 dark:text-blue-400" />
                    <span className="dark:text-white">Basic Information</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={control}
                    name="name"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel className="dark:text-gray-300">Service Name *</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter service name" 
                            {...field} 
                            className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                          />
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
                          <FormLabel className="flex items-center gap-1 dark:text-gray-300">
                            Price *
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    className="text-muted-foreground cursor-pointer dark:text-gray-400"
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
                                field.onChange(
                                  value === "" ? 0 : Number(value)
                                );
                              }}
                              className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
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
                          <FormLabel className="flex items-center gap-1 dark:text-gray-300">
                            Compare Price
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span
                                    className="text-muted-foreground cursor-pointer dark:text-gray-400"
                                    tabIndex={0}
                                  >
                                    <FaQuestionCircle className="text-xs" />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                  <p className="text-sm max-w-xs">
                                    Optional. Displays the original (higher)
                                    price crossed out to highlight discounts.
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
                                field.onChange(
                                  value === "" ? 0 : Number(value)
                                );
                              }}
                              className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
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
                                <SelectItem value="per_hour">
                                  Per Hour
                                </SelectItem>
                                <SelectItem value="per_day">Per Day</SelectItem>
                                <SelectItem value="per_job">Per Job</SelectItem>
                                <SelectItem value="per_unit">
                                  Per Unit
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
                  </div>
                </CardContent>
              </Card>

              {/* Service Categorization */}
              <Card className="dark:bg-gray-800 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2 dark:text-white">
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

                  <FormField
                    control={control}
                    name="vendor"
                    render={({ field }) => {
                      let selectData = vendors;
                      let selectedObj = vendors.find(
                        (v) => v.id === field.value
                      );
                      if (!selectedObj && field.value) {
                        selectedObj = {
                          id: field.value,
                          vendorName: "Loading...",
                        };
                        selectData = [selectedObj, ...vendors];
                      }
                      return (
                        <FormItem className="min-w-[180px]">
                          <FormLabel>Vendor</FormLabel>
                          <FormControl>
                            <SearchableSelect
                              value={field.value}
                              onValueChange={(id) => {
                                field.onChange(id);
                                const selected = vendors.find(
                                  (v) => v.id === id
                                );
                                setSelectedVendor(selected);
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
                      <FormItem className="min-w-[180px]">
                        <FormLabel>Status</FormLabel>
                        <FormControl>
                          <Select
                            onValueChange={(value) => {
                              if (value && value !== "") {
                                field.onChange(value);
                              }
                            }}
                            value={field.value}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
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
                </CardContent>
              </Card>

              {/* Service Description */}
              <Card className="lg:col-span-3 dark:bg-gray-800 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2 dark:text-white">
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
                              className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-h-32 max-h-32 overflow-y-scroll resize-none dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                            />
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage>
                              <span className="text-xs text-gray-500 dark:text-gray-400">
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
                              className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 min-h-32 max-h-32 overflow-y-scroll resize-none dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                            />
                          </FormControl>
                          <div className="min-h-[1.25rem]">
                            <FormMessage>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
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
                <Card className="dark:bg-gray-800 dark:border-gray-700">
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <i className="fas fa-cog text-blue-600"></i>
                          <span className="dark:text-white">Additional Information</span>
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
                                  className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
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
                                  className="text-sm font-medium text-gray-700 cursor-pointer dark:text-gray-300"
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
                                    fileTypes={["image/*", "video/*"]}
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
          </fieldset>
          <div className="flex justify-end space-x-2 mt-6 p-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate({ to: "/inventory/services" })}
              className="mr-2 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              Cancel
            </Button>
            {!serviceData?.markedForDeletion && (
              <Button
                type="submit"
                disabled={serviceMutation.isPending}
                className="min-w-[100px] bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {serviceMutation.isPending ? "Saving..." : "Save Service"}
              </Button>
            )}
            {serviceId !== "new" && serviceData?.markedForDeletion && (
              <Button
                type="button"
                variant="default"
                onClick={handleRestoreService}
                disabled={serviceMutation.isPending}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center space-x-2 dark:bg-green-700 dark:hover:bg-green-800"
              >
                <FaTrashRestore className="h-4 w-4" />
                <span>Restore Service</span>
              </Button>
            )}
            {serviceId !== "new" && !serviceData?.markedForDeletion && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => setIsDeleteModalOpen(true)}
                disabled={serviceMutation.isPending}
                className="min-w-[100px] dark:bg-red-600 dark:hover:bg-red-700 text-white rounded hover:bg-red-700 flex items-center space-x-2"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete Permanently</span>
              </Button>
            )}
          </div>
        </form>
      </Form>

      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteService}
        itemName={serviceData?.name || "service"}
      />
    </div>
  );
};

export default ServiceDetail;
