import React, { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isBefore, subYears } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { User, MapPin, ChevronDown, ChevronUp, X } from "lucide-react";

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

const MyProfile = () => {
  const queryClient = useQueryClient();
  const [isAddressOpen, setIsAddressOpen] = React.useState(true);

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
        "Phone number must be between 10 to 15 digits."
      ),

    gender: z
      .enum(["male", "female", "other"], {
        errorMap: () => ({
          message: "Gender must be male, female, or other.",
        }),
      })
      .optional(),

    panNumber: z
      .string()
      .regex(/^\d{9}$/, "PAN number must be 9 digits")
      .optional(),

    dateOfBirth: z
      .string()
      .refine(
        (val) => {
          const date = new Date(val);
          return isBefore(date, subYears(new Date(), MINIMUM_AGE));
        },
        { message: "You must be at least 16 years old." }
      )
      .optional(),

    addresses: z
      .array(
        z.object({
          type: z.enum(["home", "office", "billing"]).default("home"),
          postalCode: z.string().optional(),
          street: z.string().min(1, "Street is required.").optional(),
          city: z.string().min(1, "City is required.").optional(),
          state: z.string().min(1, "State is required.").optional(),
          country: z.string().min(1, "Country is required.").optional(),
        })
      )
      .optional(),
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
    },
  });

  const { control, handleSubmit, setValue, watch, reset } = form;
  // fields array for addresses
  const { fields, append, remove } = useFieldArray({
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
      console.error("Profile update error:", error);
      toast.error("Something went wrong while updating profile.");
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
        addresses: user.addresses || [],
        panNumber: user.panNumber || null,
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
    };

    if (data.addresses && data.addresses.length === 0) {
      delete formData.addresses;
    }
    if (data.panNumber) {
      formData.panNumber = data.panNumber;
    }

    mutation.mutate(formData);
  };

  if (isLoading) return <div className="p-8">Loading profile data...</div>;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gray-100 flex flex-col">
        <div className="flex-1 p-8 pb-24">
          <div className="flex items-center gap-4 mb-6">
            <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
            <p className="text-gray-600">
              Manage your personal information and settings
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-6">
                {/* Basic Information Card */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <User className="text-blue-600" />
                      <span>Basic Information</span>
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
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Full name" {...field} />
                            </FormControl>
                            <div className="min-h-[1.25rem]">
                              <FormMessage />
                            </div>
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
                            <FormLabel>PAN Number</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Enter 9-digit PAN"
                                maxLength={9}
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
                    </div>
                  </CardContent>
                </Card>

                {/* Addresses Card */}
                <Card>
                  <Collapsible
                    open={isAddressOpen}
                    onOpenChange={setIsAddressOpen}
                  >
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-gray-50">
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
                      <CardContent>
                        <div className="flex items-center justify-between mb-4">
                          <p className="text-sm text-gray-600">
                            Manage your addresses (Home, Office, Billing)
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
                                append({
                                  type: availableTypes[0],
                                  postalCode: "",
                                  street: "",
                                  city: "",
                                  state: "",
                                  country: "",
                                });
                              }}
                              variant="secondary"
                            >
                              Add Address
                            </Button>
                          )}
                        </div>

                        {fields.length === 0 && (
                          <div className="text-center text-gray-500 py-8">
                            No address added yet!
                          </div>
                        )}
                        {fields.map((field, index) => (
                          <Card
                            key={field.id}
                            className="p-4 mb-6 border relative"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              {/* Type */}
                              <FormField
                                control={control}
                                name={`addresses.${index}.type`}
                                render={({ field }) => (
                                  <FormItem className="min-w-[180px]">
                                    <FormLabel>Type</FormLabel>
                                    <FormControl>
                                      <Select
                                        value={field.value}
                                        onValueChange={field.onChange}
                                      >
                                        <SelectTrigger>
                                          <SelectValue placeholder="Type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem
                                            value="home"
                                            disabled={addresses.some(
                                              (addr, i) =>
                                                i !== index &&
                                                addr.type === "home"
                                            )}
                                          >
                                            Home
                                          </SelectItem>
                                          <SelectItem
                                            value="office"
                                            disabled={addresses.some(
                                              (addr, i) =>
                                                i !== index &&
                                                addr.type === "office"
                                            )}
                                          >
                                            Office
                                          </SelectItem>
                                          <SelectItem
                                            value="billing"
                                            disabled={addresses.some(
                                              (addr, i) =>
                                                i !== index &&
                                                addr.type === "billing"
                                            )}
                                          >
                                            Billing
                                          </SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              {/* Postal Code */}
                              <FormField
                                control={control}
                                name={`addresses.${index}.postalCode`}
                                render={({ field }) => (
                                  <FormItem className="min-w-[180px]">
                                    <FormLabel>Postal Code</FormLabel>
                                    <FormControl>
                                      <Input
                                        placeholder="Postal Code"
                                        {...field}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              {/* Street */}
                              <FormField
                                control={control}
                                name={`addresses.${index}.street`}
                                render={({ field }) => (
                                  <FormItem className="min-w-[180px]">
                                    <FormLabel>Street</FormLabel>
                                    <FormControl>
                                      <Input
                                        placeholder="Street address"
                                        {...field}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              {/* City */}
                              <FormField
                                control={control}
                                name={`addresses.${index}.city`}
                                render={({ field }) => (
                                  <FormItem className="min-w-[180px]">
                                    <FormLabel>City</FormLabel>
                                    <FormControl>
                                      <Input placeholder="City" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              {/* State */}
                              <FormField
                                control={control}
                                name={`addresses.${index}.state`}
                                render={({ field }) => (
                                  <FormItem className="min-w-[180px]">
                                    <FormLabel>State</FormLabel>
                                    <FormControl>
                                      <Input placeholder="State" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              {/* Country */}
                              <FormField
                                control={control}
                                name={`addresses.${index}.country`}
                                render={({ field }) => (
                                  <FormItem className="min-w-[180px]">
                                    <FormLabel>Country</FormLabel>
                                    <FormControl>
                                      <Input placeholder="Country" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>

                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  className="absolute top-2 right-2 p-1.5 rounded-full hover:bg-red-100 transition-colors"
                                >
                                  <X className="w-4 h-4 text-gray-700 cursor-pointer hover:text-red-600 transition-colors" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-48 p-3 text-center">
                                <div className="mb-2 text-sm">
                                  Remove this address?
                                </div>
                                <div className="flex justify-center gap-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) =>
                                      e.target.closest("[data-state]")?.blur()
                                    }
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => remove(index)}
                                  >
                                    Remove
                                  </Button>
                                </div>
                              </PopoverContent>
                            </Popover>
                          </Card>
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
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg p-4 z-50">
          <div className="flex justify-end gap-4 max-w-7xl mx-auto">
            <Button
              variant="outline"
              type="button"
              onClick={async () => {
                try {
                  // Invalidate and refetch the query to get fresh data
                  await queryClient.invalidateQueries(["my-profile"]);
                  const { data: freshData } = await refetch();

                  // Manually reset the form with fresh data to ensure it updates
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
                      addresses: user.addresses || [],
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
              className="w-32 bg-blue-700 text-white hover:bg-blue-400"
              type="submit"
              disabled={mutation.isPending}
              onClick={handleSubmit(onSubmit)}
            >
              {mutation.isPending ? "Updating..." : "Update Profile"}
            </Button>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default MyProfile;
