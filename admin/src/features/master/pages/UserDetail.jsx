import React, { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isBefore, subYears } from "date-fns";
import AddressSelector from "@/components/AddressSelector/AddressSelector";
import { addressFormSchema, getEmptyAddress } from "@/lib/schema/addressSchema";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  User,
  MapPin,
  ChevronDown,
  ChevronUp,
  X,
  Shield,
  RotateCcw,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";

import userService from "@/services/userService";
import vendorService from "@/services/vendorService";
import { Route } from "@/routes/(app)/master/users/$userId";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import SearchableSelect from "@/components/SearchableSelect/SearchableSelect";
import { useAuth } from "@/auth/useAuth";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
import { Switch } from "@/components/ui/switch";
const UserDetail = () => {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const { userId } = Route.useLoaderData();
  const isCreating = userId === "new";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAddressOpen, setIsAddressOpen] = React.useState(true);
  const [isAdminOpen, setIsAdminOpen] = React.useState(true);

  // Vendor search and pagination state
  const [vendorSearchTerm, setVendorSearchTerm] = React.useState("");
  const [vendorsPage, setVendorsPage] = React.useState(1);

  // Ref to store accumulated data for load more functionality
  const accumulatedVendorsRef = React.useRef([]);
  const MINIMUM_AGE = 16;

  const formSchema = z.object({
    name: z
      .string()
      .min(3, "Name must be at least 3 characters.")
      .max(255, "Name must be at most 255 characters.")
      .regex(/^[A-Za-z ]+$/, "Name must contain only letters and spaces."),

    email: z
      .string()
      .email("Invalid email address.")
      .min(3, "Email must be at least 3 characters")
      .max(255, "Email must be at most 255 characters"),

    phone: z
      .string()
      .regex(
        /^\+?[0-9]{10,15}$/,
        "Phone number must be between 10 to 15 digits.",
      ),

    gender: z
      .enum(["male", "female", "other", ""], {
        errorMap: () => ({
          message: "Gender must be male, female, or other.",
        }),
      })
      .optional(),
    panNumber: z
      .string()
      .regex(/^(|\d{9})$/, "PAN number must be 9 digits if provided.")
      .optional(),

    dateOfBirth: z
      .string()
      .refine(
        (val) => {
          if (!val) return true; // Make it optional
          const date = new Date(val);
          return isBefore(date, subYears(new Date(), MINIMUM_AGE));
        },
        { message: "You must be at least 16 years old." },
      )
      .optional(),

    // Address schema with cascading dropdowns
    addresses: z.array(addressFormSchema).optional(),
  });

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      addresses: [],
      gender: "",
      dateOfBirth: "",
      role: "customer",
      status: "inactive",
      vendorId: "",
      ...(isCreating ? { password: "" } : {}),
    },
  });
  const { loggedInUser } = useAuth();
  const loggedInUserRole = useMemo(() => loggedInUser?.role, [loggedInUser]);
  const { control, handleSubmit, setValue, watch, reset } = form;

  // Watch role to conditionally show vendor selection
  const selectedRole = watch("role");
  const selectedVendorId = watch("vendorId");
  // fields array for addresses
  const { fields, append, remove } = useFieldArray({
    control,
    name: "addresses",
  });

  // Watch addresses to track selected types
  const addresses = watch("addresses") || [];

  // Compute maximum allowed date for DOB (16 years ago from today)
  const maxDateOfBirth = React.useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 16);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }, []);

  // Helper to get available address types
  const ADDRESS_TYPES = ["home", "office", "billing"];
  const getAvailableAddressTypes = () => {
    const usedTypes = addresses.map((addr) => addr.type);
    return ADDRESS_TYPES.filter((type) => !usedTypes.includes(type));
  };

  const { data: userData, isLoading } = useQuery({
    queryKey: ["user", userId],
    queryFn: async () => {
      const response = await userService.getUserById(userId);
      return response.data;
    },
    enabled: !!userId && userId !== "new",
  });

  // Vendor query for searchable select
  const {
    data: vendorsData = [],
    isLoading: vendorsLoading,
    isFetching: vendorsFetching,
  } = useQuery({
    queryKey: ["vendors", vendorSearchTerm, vendorsPage],
    queryFn: async ({ queryKey }) => {
      const [, searchTerm, page] = queryKey;
      const res = await vendorService.getVendors({
        searchTerm: searchTerm,
        page: page,
        size: 10,
      });
      return {
        data: res.data,
        page: page,
        searchTerm: searchTerm,
        currentPageLength: res.data.length,
      };
    },
    keepPreviousData: true,
    select: (data) => {
      // If it's page 1 or search term changed, return fresh data
      if (data.page === 1) {
        accumulatedVendorsRef.current = data.data;
        return { data: data.data, currentPageLength: data.currentPageLength };
      }
      // If it's a load more (page > 1), append to previous data
      const previousData = accumulatedVendorsRef.current || [];
      const existingIds = previousData.map((item) => item.id);
      const newUniqueData = data.data.filter(
        (item) => !existingIds.includes(item.id),
      );
      const combinedData = [...previousData, ...newUniqueData];
      accumulatedVendorsRef.current = combinedData;
      return { data: combinedData, currentPageLength: data.currentPageLength };
    },
  });
  const vendors = vendorsData?.data || [];
  const vendorsHasMore = (vendorsData?.currentPageLength || 0) === 10;

  const loadMoreVendors = () => {
    if (vendorsLoading || !vendorsHasMore) return;
    setVendorsPage((prev) => prev + 1);
  };

  React.useEffect(() => {
    setVendorsPage(1);
  }, [vendorSearchTerm]);

  const mutation = useMutation({
    mutationFn: (values) => {
      const userData = {
        ...values,
        // Only include vendorId if role is vendor_user
        ...(values.role === "vendor_user" && values.vendorId
          ? { vendorId: values.vendorId }
          : {}),
      };

      return isCreating
        ? userService.createUser(userData)
        : userService.updateUser(userId, userData);
    },
    onSuccess: () => {
      if (userId === "new") {
        toast.success("User created successfully");
      } else {
        toast.success("User updated successfully");
      }
      queryClient.invalidateQueries(["user", userId]);
      navigate({ to: "/master/users" });
    },
    onError: (error) => {
      console.error("User mutation error:", error);
      toast.error("Something went wrong while saving user.");
    },
  });

  const changeUserStatusMutation = useMutation({
    mutationFn: ({ status }) => {
      return userService.changeUserStatus({ id: userId, status });
    },
    onSuccess: () => {
      toast.success("User status updated successfully");
      queryClient.invalidateQueries(["user", userId]);
    },
    onError: (error) => {
      console.log("Change status error:", error);
      console.error("Change status error:", error);
      const errorMessage =
        error?.response?.data?.message || "Failed to update user status.";
      toast.error(errorMessage);
    },
  });

  useEffect(() => {
    if (userData) {
      const getVendorId = () => {
        if (userData.role === "vendor_user") {
          return userData.vendorId || userData.vendor?.id || "";
        }
        return "";
      };
      setUserStatus(userData.status || "inactive");

      reset({
        name: userData.name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        gender: userData.gender || "",
        dateOfBirth: userData.dateOfBirth
          ? new Date(userData.dateOfBirth).toISOString().split("T")[0]
          : "",
        addresses: (userData.addresses || []).map((addr) => ({
          ...addr,
          province: addr.province?.id || addr.province || "",
          district: addr.district?.id || addr.district || "",
          municipality: addr.municipality?.id || addr.municipality || "",
        })),
        role: userData.role || "customer",
        status: userData.status || "inactive",
        vendorId: getVendorId(),
        panNumber: userData.panNumber || undefined,
      });
    }
  }, [userData, reset]);
  const onSubmit = (data) => {
    const formData = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      gender: data.gender,
      dateOfBirth: data.dateOfBirth,
      addresses: data.addresses?.map(
        ({ _id, type, province, district, municipality, area, landmark, postalCode }) => ({
          ...(_id ? { _id } : {}),
          type,
          province,
          district,
          municipality,
          area,
          landmark,
          postalCode: postalCode || "",
        }),
      ),
      panNumber: data.panNumber,
      role: data.role,
    };

    // Add password for creation
    if (isCreating && data.password) {
      formData.password = data.password;
    }

    // Add vendorId only if role is vendor_user
    if (data.role === "vendor_user" && data.vendorId) {
      formData.vendorId = data.vendorId;
    }

    // Remove empty addresses
    if (formData.addresses?.length === 0) {
      delete formData.addresses;
    }
    if (formData.panNumber?.length === 0) {
      delete formData.panNumber;
    }

    mutation.mutate(formData);
  };
  console.log("FORM ERRORS:", form.formState.errors);
  const [userStatus, setUserStatus] = useState(
    isCreating ? "inactive" : userData?.status || "inactive",
  );
  const [selectedVendor, setSelectedVendor] = useState(null);

  // Keep selectedVendor in sync with vendorId and vendors list
  useEffect(() => {
    if (selectedRole === "vendor_user" && form.watch("vendorId")) {
      let vendorObj = vendors.find((v) => v.id === form.watch("vendorId"));
      if (!vendorObj && form.watch("vendorId")) {
        vendorObj = selectedVendor || {
          id: form.watch("vendorId"),
          vendorName: form.watch("vendorId"),
          vendorPhone: "",
        };
      }
      setSelectedVendor(vendorObj);
    } else {
      setSelectedVendor(null);
    }
  }, [form.watch("vendorId"), vendors, selectedRole]);

  if (isLoading)
    return (
      <div className="p-8 dark:bg-gray-900 dark:text-white">
        Loading user data...
      </div>
    );

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex flex-col">
        <div className="flex-1 p-8 pb-24">
          <div className="flex items-center gap-4 mb-6">
            <Button
              variant="outline"
              className="dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
            <h1 className="text-xl font-semibold dark:text-white">
              User Details
            </h1>
          </div>

          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)} autoComplete="off">
              <div className="space-y-6">
                {/* Basic Information Card */}
                <Card>
                  <CardHeader className="dark:border-gray-700 dark:bg-gray-800">
                    <CardTitle className="flex  items-center justify-between">
                      <div className="items-center space-x-2 flex">
                        <User className="text-blue-600 dark:text-blue-400" />
                        <span className="dark:text-white">
                          Basic Information
                        </span>
                      </div>{" "}
                      {isCreating ? null : (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={userStatus === "active"}
                          onClick={() => {
                            const newStatus =
                              userStatus === "active" ? "inactive" : "active";
                            setUserStatus(newStatus);
                            changeUserStatusMutation.mutate({
                              status: newStatus,
                            });
                          }}
                          className={`relative inline-flex h-8 w-24 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                            userStatus === "active"
                              ? "bg-green-600 focus-visible:ring-green-600"
                              : "bg-gray-400 focus-visible:ring-gray-400"
                          }`}
                        >
                          <span
                            className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-transform duration-200 ${
                              userStatus === "active"
                                ? "translate-x-[4.25rem]"
                                : "translate-x-1"
                            }`}
                          />
                          <span
                            className={`absolute top-1/2 -translate-y-1/2 text-xs font-semibold text-white pointer-events-none transition-all duration-200 ${
                              userStatus === "active"
                                ? "left-2 px-2"
                                : "right-2"
                            }`}
                          >
                            {userStatus === "active" ? "Active" : "Inactive"}
                          </span>
                        </button>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {/* Name */}
                      <FormField
                        control={control}
                        name="name"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel className="dark:text-gray-300">
                              Name
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Full name"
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

                      {/* Email */}
                      <FormField
                        control={control}
                        name="email"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel className="dark:text-gray-300">
                              Email
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="example@email.com"
                                autoComplete="off"
                                className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                {...field}
                              />
                            </FormControl>
                            <div className="min-h-[1.25rem]">
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />

                      {/* Phone */}
                      <FormField
                        control={control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel className="dark:text-gray-300">
                              Phone
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="9876543210"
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

                      {/* PAN Number */}
                      <FormField
                        control={control}
                        name="panNumber"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel className="dark:text-gray-300">
                              PAN Number
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="123456789"
                                maxLength={9}
                                className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                                {...field}
                              />
                            </FormControl>
                            <div className="min-h-[1.25rem]">
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />

                      {/* Gender */}
                      <FormField
                        control={control}
                        name="gender"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel className="dark:text-gray-300">
                              Gender
                            </FormLabel>
                            <FormControl>
                              <Select
                                key={field.value ?? "empty"}
                                value={field.value ?? ""}
                                onValueChange={(value) => {
                                  field.onChange(value);
                                }}
                                className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                              >
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Select gender..." />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem key="male" value="male">
                                    Male
                                  </SelectItem>
                                  <SelectItem key="female" value="female">
                                    Female
                                  </SelectItem>
                                  <SelectItem key="other" value="other">
                                    Other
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

                      {/* Date Of Birth */}
                      <FormField
                        control={control}
                        name="dateOfBirth"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>Date of Birth</FormLabel>
                            <FormControl>
                              <Input
                                type="date"
                                placeholder="YYYY-MM-DD"
                                max={maxDateOfBirth}
                                {...field}
                                onChange={(e) => {
                                  field.onChange(e);
                                  // Trigger validation immediately on change
                                  form.trigger("dateOfBirth");
                                }}
                              />
                            </FormControl>
                            <div className="min-h-[1.25rem]">
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />

                      {isCreating && (
                        <FormField
                          control={control}
                          name="password"
                          render={({ field }) => (
                            <FormItem className="min-w-[180px]">
                              <FormLabel>Password</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Enter password"
                                  type="password"
                                  autoComplete="new-password"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Admin Settings Card */}
                <Card>
                  <Collapsible open={isAdminOpen} onOpenChange={setIsAdminOpen}>
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                        <CardTitle className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            <span>Admin Settings</span>
                          </div>
                          {isAdminOpen ? (
                            <ChevronUp className="text-gray-400" />
                          ) : (
                            <ChevronDown className="text-gray-400" />
                          )}
                        </CardTitle>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                          {/* Role Selection */}
                          <FormField
                            control={control}
                            name="role"
                            render={({ field }) => (
                              <FormItem className="min-w-[250px]">
                                <FormLabel>User Role</FormLabel>
                                <FormControl>
                                  <Select
                                    disabled={
                                      userId !== "new" &&
                                      loggedInUserRole !== "super_admin"
                                    }
                                    value={field.value ?? "customer"}
                                    onValueChange={(value) => {
                                      if (value) {
                                        field.onChange(value);
                                      }
                                      // Clear vendorId when switching to customer
                                      if (value === "customer") {
                                        setValue("vendorId", "");
                                      }
                                    }}
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue placeholder="Select user role" />
                                    </SelectTrigger>
                                    <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                                      <SelectItem value="customer">
                                        Customer
                                      </SelectItem>
                                      <SelectItem value="vendor_user">
                                        Vendor User
                                      </SelectItem>
                                      {loggedInUserRole === "super_admin" && (
                                        <SelectItem value="admin">
                                          Admin
                                        </SelectItem>
                                      )}
                                    </SelectContent>
                                  </Select>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {/* Vendor Selection - Only show if role is vendor_user */}
                          {selectedRole === "vendor_user" && (
                            <FormField
                              control={control}
                              name="vendorId"
                              render={({ field }) => {
                                // Always put the selected vendor at the top if it exists
                                let selectData = vendors;
                                if (selectedVendor) {
                                  selectData = [
                                    selectedVendor,
                                    ...vendors.filter(
                                      (v) => v.id !== selectedVendor.id,
                                    ),
                                  ];
                                }

                                return (
                                  <FormItem className="min-w-[250px]">
                                    <FormLabel>Select Vendor</FormLabel>
                                    <FormControl>
                                      <SearchableSelect
                                        disabled={
                                          userId !== "new" &&
                                          loggedInUserRole !== "super_admin"
                                        }
                                        value={field.value || ""}
                                        onValueChange={(id) => {
                                          const idValue =
                                            typeof id === "object" && id?.id
                                              ? id.id
                                              : id;
                                          field.onChange(idValue);
                                        }}
                                        searchTerm={vendorSearchTerm}
                                        setSearchTerm={setVendorSearchTerm}
                                        data={selectData}
                                        isLoading={vendorsLoading}
                                        hasMore={vendorsHasMore}
                                        loadMore={loadMoreVendors}
                                        placeholder="Search vendors..."
                                        // displayProperty="vendorName"

                                        displayFunction={(vendor) =>
                                          `${vendor.vendorName} - ${vendor.vendorPhone}`
                                        }
                                        valueProperty="id"
                                        noDataText="Can't find vendor? Check if vendor is active."
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                );
                              }}
                            />
                          )}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>

                {/* Addresses Card */}
                <Card>
                  <Collapsible
                    open={isAddressOpen}
                    onOpenChange={setIsAddressOpen}
                  >
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                        <CardTitle className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <MapPin className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            <span>Addresses</span>
                          </div>
                          {isAddressOpen ? (
                            <ChevronUp className="text-gray-400" />
                          ) : (
                            <ChevronDown className="text-gray-400" />
                          )}
                        </CardTitle>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent>
                        <div className="flex items-center justify-end space-x-4 mt-6 border-t pt-4 dark:border-gray-700">
                          <p className="text-sm text-gray-600 dark:text-gray-300">
                            Manage user addresses (Home, Office, Billing)
                          </p>
                          {getAvailableAddressTypes().length === 0 ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  disabled={true}
                                  variant="secondary"
                                >
                                  Add Address
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Maximum addresses added</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <Button
                              type="button"
                              onClick={() => {
                                const availableTypes =
                                  getAvailableAddressTypes();
                                append(getEmptyAddress(availableTypes[0]));
                              }}
                              variant="secondary"
                            >
                              Add Address
                            </Button>
                          )}
                        </div>

                        {fields.length === 0 && (
                          <div className="text-center text-gray-500 py-8">
                            No address added!!
                          </div>
                        )}

                        {fields.map((field, index) => (
                          <AddressSelector
                            key={field.id}
                            control={control}
                            index={index}
                            onRemove={() => remove(index)}
                            allAddresses={addresses}
                            setValue={setValue}
                            watch={watch}
                            fieldPrefix="addresses"
                          />
                        ))}
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              </div>
            </form>
          </Form>
        </div>

        {/* Sticky Footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t dark:border-gray-800 shadow-lg p-4 z-50">
          <div className="flex justify-end gap-4 max-w-7xl mx-auto">
            <Button
              variant="outline"
              type="button"
              className="dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              onClick={() => {
                navigate({ to: "/master/users" });
              }}
            >
              Cancel
            </Button>
            {userId !== "new" && userData?.markedForDeletion ? (
              <Button
                variant="outline"
                type="button"
                className="flex items-center text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-900/30 border-green-300 dark:border-green-700 dark:text-green-400 dark:hover:text-green-300 transition-colors"
                onClick={async () => {
                  try {
                    await userService.restoreUser(userId);
                    toast.success("User restored successfully");
                    navigate({ to: "/master/users" });
                  } catch (error) {
                    console.error("Error restoring user:", error);
                    const errorMessage =
                      error?.response?.data?.error?.message ||
                      "Failed to restore user. Try again.";
                    toast.error(errorMessage);
                  }
                }}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Restore User
              </Button>
            ) : (
              <>
                {userId !== "new" && (
                  <Button
                    variant="destructive"
                    type="button"
                    className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 dark:text-white"
                    onClick={() => setIsDeleteModalOpen(true)}
                  >
                    Delete Permanently
                  </Button>
                )}
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-700 dark:hover:bg-blue-800"
                  type="submit"
                  disabled={mutation.isPending}
                  onClick={handleSubmit(onSubmit)}
                >
                  {mutation.isPending
                    ? "Saving..."
                    : userId !== "new"
                      ? "Update User"
                      : "Create User"}
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Confirm Delete Modal */}
        <ConfirmDeleteModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={async () => {
            try {
              await userService.deleteUser(userId, "hard");
              toast.success("User deleted permanently");
              navigate({ to: "/master/users" });
            } catch (error) {
              console.error("Error deleting user:", error);
              const errorMessage =
                error?.response?.data?.error?.message ||
                "Failed to delete user. Try again.";
              toast.error(errorMessage);
            }
          }}
          itemName="user"
        />
      </div>
    </TooltipProvider>
  );
};

export default UserDetail;
