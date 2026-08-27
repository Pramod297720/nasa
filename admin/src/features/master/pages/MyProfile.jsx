import React, { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isBefore, subYears } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { User, MapPin, ChevronDown, ChevronUp, Plus } from "lucide-react";
import AddressSelector from "../../../components/AddressSelector/AddressSelector";
import { addressFormSchema, getEmptyAddress } from "@/lib/schema/addressSchema";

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

import authService from "@/auth/authService";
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

const MINIMUM_AGE = 16;

import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/auth/useAuth";

const ProfilePage = () => {
  const queryClient = useQueryClient();
  const [isAddressOpen, setIsAddressOpen] = React.useState(true);
  const { loggedInUser } = useAuth();
  const navigate = useNavigate();

  // Handle 'showAddForm' parameter from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const showAddForm = params.get("showAddForm");
    const tab = params.get("tab");

    if (showAddForm === "true" && tab === "addresses") {
      setIsAddressOpen(true);
      // Remove the parameter from URL without refreshing
      const newUrl = new URL(window.location);
      newUrl.searchParams.delete("showAddForm");
      window.history.replaceState({}, "", newUrl);
    }
  }, []);

  const goToCart = () => navigate({ to: "/profile/cart" });
  const goToWishlist = () => navigate({ to: "/profile/wishlist" });

  useEffect(() => {
    if (!loggedInUser) {
      navigate({ to: "/", replace: true });
    }
  }, [loggedInUser, navigate]);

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
      .refine(
        (val) => !val || /^\+?[0-9]{10,15}$/.test(val),
        "Phone number must be between 10 to 15 digits.",
      )
      .optional()
      .nullable(),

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
      panNumber: "",
    },
  });

  const { control, handleSubmit, setValue, watch, reset } = form;
  // fields array for addresses
  const {
    fields: addressFields,
    append: appendAddress,
    remove: removeAddress,
  } = useFieldArray({
    control,
    name: "addresses",
  });

  // Watch addresses to track selected types
  const addresses = watch("addresses") || [];

  // Helper to get available address types
  const ADDRESS_TYPES = ["home", "office", "billing"];
  const getAvailableAddressTypes = () => {
    const usedTypes = addresses.map((addr) => addr.type);
    return ADDRESS_TYPES.filter((type) => !usedTypes.includes(type));
  };

  const {
    data: userData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["my-profile"],
    queryFn: async () => {
      const response = await authService.fetchMe();
      return response.user;
    },
  });

  const mutation = useMutation({
    mutationFn: (values) => authService.updateMe(values),
    onSuccess: () => {
      toast.success("Profile updated successfully");
      queryClient.invalidateQueries(["my-profile"]);
    },
    onError: (error) => {
      const errorMessage =
        error.response?.data?.error?.message ||
        "Something went wrong while updating profile.";
      toast.error(errorMessage);
    },
  });

  useEffect(() => {
    if (userData) {
      const user = userData;
      reset({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        gender: user.gender || "",
        dateOfBirth: user.dateOfBirth
          ? new Date(user.dateOfBirth).toISOString().split("T")[0]
          : "",
        addresses: (user.addresses || []).map((addr) => ({
          ...addr,
          type: addr.type,
          area: addr.area,
          province:
            typeof addr.province === "object"
              ? addr.province?.id || ""
              : addr.province || "",
          district:
            typeof addr.district === "object"
              ? addr.district?.id || ""
              : addr.district || "",
          municipality:
            typeof addr.municipality === "object"
              ? addr.municipality?.id || ""
              : addr.municipality || "",
        })),
        panNumber: user.panNumber || "",
      });
    }
  }, [userData, reset]);

  const onSubmit = (data) => {
    const formData = {
      name: data.name,
      phone: data.phone,
      gender: data.gender,
      dateOfBirth: data.dateOfBirth,
      addresses: data.addresses,
      panNumber: data.panNumber,
    };

    // Allow sending empty array to clear addresses
    if (data.addresses && data.addresses.length === 0) {
      formData.addresses = [];
    }

    mutation.mutate(formData);
  };

  if (isLoading) return <div className="p-8">Loading profile data...</div>;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <div className="flex-1 p-4 sm:p-6 md:p-8 pb-24">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
            My Profile
          </h1>
          <div className="flex flex-col gap-4 mb-6">
            <p className="text-gray-600 text-sm">
              Manage your personal information and settings
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-4 sm:space-y-6">
                {/* Basic Information Card */}
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <User className="text-blue-600" />
                      <span>Basic Information</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
                      {/* Name */}
                      <FormField
                        control={control}
                        name="name"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Full name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Email - Disabled */}
                      <FormField
                        control={control}
                        name="email"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input
                                type="email"
                                placeholder="example@email.com"
                                {...field}
                                disabled={true}
                                className="bg-gray-100 border-gray-300 text-gray-600 cursor-not-allowed"
                              />
                            </FormControl>
                            <p className="text-xs text-gray-500 mt-1">
                              Email cannot be changed from profile
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Phone */}
                      <FormField
                        control={control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                              <Input placeholder="9876543210" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Gender */}
                      <FormField
                        control={control}
                        name="gender"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>Gender</FormLabel>
                            <FormControl>
                              <Select
                                key={field.value ?? "empty"}
                                value={field.value ?? ""}
                                onValueChange={(value) => {
                                  field.onChange(value);
                                }}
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
                        name="panNumber"
                        render={({ field }) => (
                          <FormItem className="min-w-[180px]">
                            <FormLabel>PAN Number</FormLabel>
                            <FormControl>
                              <Input placeholder="123456789" {...field} />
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

                {/* Addresses Card */}
                <Card className="shadow-sm">
                  <Collapsible
                    open={isAddressOpen}
                    onOpenChange={setIsAddressOpen}
                  >
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-gray-50 p-4 sm:p-6">
                        <CardTitle className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <MapPin className="text-blue-600" />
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
                      <CardContent className="p-4 sm:p-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                          <p className="text-sm text-gray-600">
                            Manage your addresses
                            <span className="hidden sm:inline">
                              {" "}
                              (Home, Office, Billing)
                            </span>
                          </p>
                          {getAvailableAddressTypes().length === 0 ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  disabled={true}
                                  variant="secondary"
                                  size="sm"
                                  className="whitespace-nowrap"
                                >
                                  <Plus className="w-4 h-4 mr-1" />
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
                                appendAddress(
                                  getEmptyAddress(availableTypes[0]),
                                );
                              }}
                              variant="secondary"
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Add Address
                            </Button>
                          )}
                        </div>

                        {addressFields.length === 0 && (
                          <div className="text-center text-gray-500 py-6 text-sm border-2 border-dashed border-gray-200 rounded-lg">
                            <MapPin className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                            <p>No addresses added yet!</p>
                            <p className="text-xs mt-1">
                              Click "Add Address" to add one
                            </p>
                          </div>
                        )}

                        {addressFields.map((field, index) => (
                          <AddressSelector
                            key={field.id}
                            control={control}
                            index={index}
                            onRemove={() => removeAddress(index)}
                            allAddresses={addresses}
                            setValue={setValue}
                            watch={watch}
                            fieldPrefix="addresses"
                            showTypeSelector={true}
                            showRemoveButton={true}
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

        {/* Action buttons at the bottom */}
        <div className="sticky bottom-0 bg-white border-t p-4 sm:p-6 shadow-md z-10 flex gap-4 justify-end">
          <Button
            variant="outline"
            className="px-6"
            type="button"
            onClick={async () => {
              try {
                await queryClient.invalidateQueries(["my-profile"]);
                const { data: freshData } = await refetch();

                if (freshData) {
                  const user = freshData;
                  reset({
                    name: user.name || "",
                    email: user.email || "",
                    phone: user.phone || "",
                    gender: user.gender || "",
                    dateOfBirth: user.dateOfBirth
                      ? new Date(user.dateOfBirth).toISOString().split("T")[0]
                      : "",
                    addresses: (user.addresses || []).map((addr) => ({
                      ...addr,
                      province:
                        typeof addr.province === "object"
                          ? addr.province?._id || ""
                          : addr.province || "",
                      district:
                        typeof addr.district === "object"
                          ? addr.district?._id || ""
                          : addr.district || "",
                      municipality:
                        typeof addr.municipality === "object"
                          ? addr.municipality?._id || ""
                          : addr.municipality || "",
                    })),
                    panNumber: user.panNumber || "",
                  });
                }
              } catch (error) {
                console.error("Error resetting form:", error);
                toast.error("Failed to reset form");
              }
            }}
          >
            Reset Changes
          </Button>

          <Button
            className="bg-blue-700 text-white hover:bg-blue-600 px-6"
            type="submit"
            disabled={mutation.isPending}
            onClick={handleSubmit(onSubmit, (errs) => {
              console.error(errs);
              toast.error("Please fix the validation errors before updating.");
            })}
          >
            {mutation.isPending ? "Updating..." : "Update Profile"}
          </Button>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default ProfilePage;
