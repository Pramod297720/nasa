// app/profile/page.tsx (or wherever ProfilePage lives)
"use client";

import React, { useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isBefore, subYears } from "date-fns";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  User,
  MapPin,
  ChevronDown,
  ChevronUp,
  Plus,
  Loader2,
  Save,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import authService from "@/lib/services/authService";
import ProductDetailHeader from "@/components/product/ProductDetailHeader";
import Footer from "@/components/layout/Footer";
import AddressSelector from "@/components/AddressSelector";
import { setDefaultAddress } from "@/lib/services/addressService";
import {
  addressFormSchema,
  getEmptyAddress,
  mapAddressToBackend,
} from "@/lib/schema/addressSchema";

import {
  Input,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui";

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
    .min(1, "Phone number is required.")
    .regex(
      /^\+?[0-9]{10,15}$/,
      "Phone number must be between 10 to 15 digits.",
    ),
  gender: z.enum(["male", "female", "other"], {
    errorMap: () => ({ message: "Please select a gender." }),
  }),
  panNumber: z
    .string()
    .regex(/^(|\d{9})$/, "PAN number must be 9 digits if provided.")
    .optional(),
  dateOfBirth: z
    .string()
    .min(1, "Date of birth is required.")
    .refine(
      (val) => {
        const date = new Date(val);
        return isBefore(date, subYears(new Date(), MINIMUM_AGE));
      },
      { message: `You must be at least ${MINIMUM_AGE} years old.` },
    ),
  addresses: z.array(addressFormSchema).optional(),
});

export default function ProfilePage() {
  const router = useRouter();
  const {
    user: loggedInUser,
    isAuthenticated,
    loading: isAuthLoading,
    updateProfile,
  } = useAuth();
  const [isAddressOpen, setIsAddressOpen] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (
      params.get("showAddForm") === "true" &&
      params.get("tab") === "addresses"
    ) {
      setIsAddressOpen(true);
      const newUrl = new URL(window.location);
      newUrl.searchParams.delete("showAddForm");
      window.history.replaceState({}, "", newUrl);
    }
  }, []);

  const goToCart = () => router.push("/profile/cart");
  const goToWishlist = () => router.push("/profile/wishlist");

  useEffect(() => {
    if (!isAuthLoading && !loggedInUser) router.push("/");
  }, [isAuthLoading, loggedInUser, router]);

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
  const {
    fields: addressFields,
    append: appendAddress,
    remove: removeAddress,
  } = useFieldArray({
    control,
    name: "addresses",
  });

  const addresses = watch("addresses") || [];
  const getAvailableAddressTypes = () => ["other"];

  const { data: userData, isLoading } = useQuery({
    queryKey: ["my-profile"],
    queryFn: async () => {
      const response = await authService.fetchMe();
      return response.user;
    },
    enabled: Boolean(isAuthenticated && loggedInUser),
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: (values) => updateProfile(values),
    onSuccess: () => {
      toast.success("Profile updated successfully");
    },
    onError: (error) => {
      const errorMessage =
        error.response?.data?.error?.message ||
        "Something went wrong while updating profile.";
      toast.error(errorMessage);
    },
  });

  const setDefaultAddressMutation = useMutation({
    mutationFn: setDefaultAddress,
    onSuccess: (_response, addressId) => {
      addresses.forEach((address, index) => {
        setValue(
          `addresses.${index}.isDefault`,
          (address._id || address.id) === addressId,
          { shouldDirty: false },
        );
      });
      toast.success("Default delivery address updated");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Could not update the default address.");
    },
  });

  useEffect(() => {
    if (userData) {
      reset({
        name: userData.name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        gender: userData.gender || "",
        dateOfBirth: userData.dateOfBirth
          ? new Date(userData.dateOfBirth).toISOString().split("T")[0]
          : "",
        addresses: (userData.addresses || []).map((addr, idx) => ({
          ...addr,
          _id: addr._id || addr.id,
          type:
            addr.type ||
            (idx === 0 ? "home" : idx === 1 ? "office" : "billing"),
          province:
            addr.provinceId?.id ||
            addr.provinceId?._id ||
            addr.provinceId ||
            addr.province?.id ||
            addr.province?._id ||
            addr.province ||
            "",
          district:
            addr.districtId?.id ||
            addr.districtId?._id ||
            addr.districtId ||
            addr.district?.id ||
            addr.district?._id ||
            addr.district ||
            "",
          municipality:
            addr.municipalityId?.id ||
            addr.municipalityId?._id ||
            addr.municipalityId ||
            addr.municipality?.id ||
            addr.municipality?._id ||
            addr.municipality ||
            "",
        })),
        panNumber: userData.panNumber || "",
      });
    }
  }, [userData, reset]);

  const onSubmit = (data) => {
    const formData = {
      name: data.name,
      phone: data.phone || undefined,
      gender: data.gender || undefined,
      dateOfBirth: data.dateOfBirth || undefined,
      addresses: data.addresses?.map(mapAddressToBackend),
      panNumber: data.panNumber || undefined,
    };
    if (data.addresses?.length === 0) delete formData.addresses;
    mutation.mutate(formData);
  };

  const onInvalid = (errors) => {
    console.error("Validation errors:", errors);
    toast.error("Please fill all required fields correctly.");
  };

  if (isLoading) {
    return (
      <>
        <ProductDetailHeader />
        <div className="flex justify-center items-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <ProductDetailHeader />
      <TooltipProvider>
        <div className="min-h-screen bg-gray-50 flex flex-col">
          <div className="flex-1 max-w-7xl mx-auto w-full p-4 sm:p-6 md:p-8 pb-24">
            {/* Header */}
            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                My Profile
              </h1>
              <p className="text-gray-600 text-sm mt-1">
                Manage your personal information and settings
              </p>
            </div>

            {/* Profile shortcuts */}
            <div className="mb-6 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <Button
                onClick={goToWishlist}
                variant="outline"
                className="border-orange-500 text-orange-500 hover:bg-orange-50"
                size="sm"
              >
                Wishlist
              </Button>

              <Button
                onClick={goToCart}
                variant="outline"
                className="border-blue-700 text-blue-700 hover:bg-blue-50"
                size="sm"
              >
                Cart
              </Button>

              <Button
                onClick={() => router.push("/profile/second-hand-listings")}
                variant="outline"
                className="border-green-600 text-green-600 hover:bg-green-50"
                size="sm"
              >
                My Listings
              </Button>

              <Button
                onClick={() => router.push("/profile/orders")}
                variant="outline"
                className="border-purple-600 text-purple-600 hover:bg-purple-50"
                size="sm"
              >
                Orders
              </Button>
            </div>

            <Form {...form}>
              <form onSubmit={handleSubmit(onSubmit, onInvalid)}>
                <div className="space-y-6">
                  {/* Basic Information */}
                  <Card className="overflow-hidden border border-slate-200 bg-white shadow-sm">
                    <CardHeader className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 sm:p-6">
                      <CardTitle className="flex items-center gap-3 text-slate-900">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-700 text-white shadow-sm">
                          <User className="h-5 w-5" />
                        </span>
                        <span>
                          <span className="block text-lg font-bold">
                            Basic Information
                          </span>
                          <span className="mt-0.5 block text-sm font-normal text-slate-600">
                            Keep your personal details accurate and up to date.
                          </span>
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-5 sm:p-6">
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
                        {/* Name */}
                        <FormField
                          control={control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-medium text-slate-700">
                                Full Name{" "}
                                <span className="text-red-500">*</span>
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Enter your full name"
                                  {...field}
                                  className="!h-11 !border-slate-300 !bg-white !text-slate-900 placeholder:!text-slate-400 hover:!border-blue-400 focus:!border-blue-500"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Email (disabled) */}
                        <FormField
                          control={control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-medium text-slate-700">
                                Email Address{" "}
                                <span className="text-red-500">*</span>
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="email"
                                  placeholder="example@email.com"
                                  {...field}
                                  disabled
                                  className="!h-11 !border-slate-200 !bg-slate-100 !text-slate-600 disabled:!text-slate-600 cursor-not-allowed"
                                />
                              </FormControl>
                              <p className="mt-1 text-xs text-slate-500">
                                Email cannot be changed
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
                            <FormItem>
                              <FormLabel className="font-medium text-slate-700">
                                Phone Number{" "}
                                <span className="text-red-500">*</span>
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g. 9876543210"
                                  {...field}
                                  className="!h-11 !border-slate-300 !bg-white !text-slate-900 placeholder:!text-slate-400 hover:!border-blue-400 focus:!border-blue-500"
                                />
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
                            <FormItem>
                              <FormLabel className="font-medium text-slate-700">
                                Gender <span className="text-red-500">*</span>
                              </FormLabel>
                              <Select
                                key={field.value ?? "empty"}
                                value={field.value ?? ""}
                                onValueChange={field.onChange}
                              >
                                <FormControl>
                                  <SelectTrigger className="h-11 w-full border-slate-300 bg-white text-slate-900 data-[placeholder]:text-slate-400 [&>span]:text-slate-900">
                                    <SelectValue placeholder="Select gender..." />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent
                                  className="z-[100] border-slate-200 bg-white text-slate-900 shadow-xl"
                                  side="bottom"
                                  align="start"
                                  sideOffset={4}
                                >
                                  <SelectItem
                                    value="male"
                                    className="text-slate-900 focus:bg-blue-50 focus:text-blue-900"
                                  >
                                    Male
                                  </SelectItem>
                                  <SelectItem
                                    value="female"
                                    className="text-slate-900 focus:bg-blue-50 focus:text-blue-900"
                                  >
                                    Female
                                  </SelectItem>
                                  <SelectItem
                                    value="other"
                                    className="text-slate-900 focus:bg-blue-50 focus:text-blue-900"
                                  >
                                    Other
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* Date of Birth */}
                        <FormField
                          control={control}
                          name="dateOfBirth"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-medium text-slate-700">
                                Date of Birth{" "}
                                <span className="text-red-500">*</span>
                              </FormLabel>
                              <FormControl>
                                <Input
                                  aType="date"
                                  {...field}
                                  className="!h-11 !border-slate-300 !bg-white !text-slate-900 hover:!border-blue-400 focus:!border-blue-500"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        {/* PAN Number */}
                        <FormField
                          control={control}
                          name="panNumber"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-medium text-slate-700">
                                PAN Number{" "}
                                <span className="font-normal text-slate-400">
                                  (optional)
                                </span>
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Enter 9-digit PAN number"
                                  {...field}
                                  className="!h-11 !border-slate-300 !bg-white !text-slate-900 placeholder:!text-slate-400 hover:!border-blue-400 focus:!border-blue-500"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="mt-7 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-slate-500">
                          Fields marked with{" "}
                          <span className="text-red-500">*</span> are required.
                        </p>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Button
                            type="submit"
                            disabled={mutation.isPending}
                            className="min-w-40 bg-blue-700 text-white shadow-sm hover:bg-blue-800"
                          >
                            {mutation.isPending ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />{" "}
                                Saving...
                              </>
                            ) : (
                              <>
                                <Save className="h-4 w-4" /> Save Profile
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Addresses Card */}
                  <Card className="shadow-sm border border-gray-200">
                    <Collapsible
                      open={isAddressOpen}
                      onOpenChange={setIsAddressOpen}
                    >
                      <CollapsibleTrigger asChild>
                        <CardHeader className="cursor-pointer hover:bg-gray-50 p-4 sm:p-6 border-b border-gray-100">
                          <CardTitle className="flex items-center justify-between text-gray-900">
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
                        <CardContent className="bg-slate-50/50 p-4 sm:p-6">
                          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="font-medium text-slate-900">
                                Delivery addresses
                              </p>
                              <p className="mt-0.5 text-sm text-slate-600">
                                Add addresses for home, office, billing, or other
                                locations.
                              </p>
                            </div>
                            {getAvailableAddressTypes().length === 0 ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    disabled
                                    size="sm"
                                    className="bg-slate-200 text-slate-500"
                                  >
                                    <Plus className="w-4 h-4 mr-1" /> Add
                                    Address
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
                                size="sm"
                                className="bg-blue-700 text-white shadow-sm hover:bg-blue-800"
                              >
                                <Plus className="w-4 h-4 mr-1" /> Add Address
                              </Button>
                            )}
                          </div>

                          {addressFields.length === 0 && (
                            <div className="rounded-xl border-2 border-dashed border-blue-200 bg-white px-5 py-10 text-center shadow-sm">
                              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50">
                                <MapPin className="h-6 w-6 text-blue-600" />
                              </div>
                              <p className="font-semibold text-slate-900">
                                No address added yet
                              </p>
                              <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-600">
                                Select{" "}
                                <span className="font-medium text-blue-700">
                                  Add Address
                                </span>{" "}
                                to enter your delivery location.
                              </p>
                            </div>
                          )}

                          {addressFields.map((field, index) => (
                            <div key={field.id}>
                              <AddressSelector
                                control={control}
                                index={index}
                                onRemove={() => removeAddress(index)}
                                allAddresses={addresses}
                                setValue={setValue}
                                watch={watch}
                                fieldPrefix="addresses"
                                showTypeSelector
                                showRemoveButton
                                addressId={field._id}
                                isDefault={addresses[index]?.isDefault}
                                isSettingDefault={setDefaultAddressMutation.isPending}
                                onSetDefault={() =>
                                  setDefaultAddressMutation.mutate(field._id)
                                }
                              />
                            </div>
                          ))}

                          {addressFields.length > 0 && (
                            <div className="mt-6 flex justify-end">
                              <Button
                                type="button"
                                onClick={handleSubmit(onSubmit, onInvalid)}
                                disabled={mutation.isPending}
                                className="min-w-36 bg-blue-700 text-white shadow-sm hover:bg-blue-800"
                              >
                                {mutation.isPending ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />{" "}
                                    Saving...
                                  </>
                                ) : (
                                  "Save Addresses"
                                )}
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </CollapsibleContent>
                    </Collapsible>
                  </Card>
                </div>
              </form>
            </Form>
          </div>
        </div>
      </TooltipProvider>
      <Footer />
    </>
  );
}
