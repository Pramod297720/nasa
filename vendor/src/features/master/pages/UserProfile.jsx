import React, { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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

import ResendVerificationButton from "../components/ResendVerificationButton";
import userService from "@/services/userService";
import authService from "@/auth/authService";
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

const UserDetail = () => {
  const { userId } = Route.useLoaderData();
  const isCreating = userId === "new";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAddressOpen, setIsAddressOpen] = React.useState(true);

  const formSchema = z.object({
    name: z.string().min(3, "Name must be at least 3 characters."),
    email: z.string().email("Invalid email address."),
    phone: z.string().min(10, "Phone number must be at least 10 digits."),
    gender: z.string().optional(),
    dateOfBirth: z.string().optional(),

    panNumber: z
      .string()
      .regex(/^\d{9}$/, "PAN number must be 9 digits")
      .optional(),
    addresses: z
      .array(
        z.object({
          type: z.enum(["home", "office", "billing"]).default("home"),
          postalCode: z.string().optional(),
          street: z.string().optional(),
          city: z.string().optional(),
          state: z.string().optional(),
          country: z.string().optional(),
        })
      )
      .optional(),
    ...(isCreating
      ? {
          password: z
            .string()
            .min(6, "Password must be at least 6 characters."),
        }
      : {}),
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
      ...(isCreating ? { password: "" } : {}),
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

  const { data: userData, isLoading } = useQuery({
    queryKey: ["user", userId],
    queryFn: () => userService.getUserById(userId),
    enabled: !!userId && userId !== "new",
  });

  const mutation = useMutation({
    mutationFn: (values) =>
      isCreating
        ? userService.createVendorUser(values)
        : userService.updateUser(userId, values),
    onSuccess: () => {
      if (userId === "new") {
        toast.success("User created successfully");
        navigate({ to: "/master/users" });
      } else {
        toast.success("User updated successfully");
      }
      queryClient.invalidateQueries(["user", userId]);
    },
    onError: (error) => {
      console.error("User mutation error:", error);
      toast.error("Something went wrong while saving user.");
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
        addresses: userData.addresses || [],
      });
    }
  }, [userData, reset]);
  const onSubmit = (data) => {
    if (isCreating) {
      const formData = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        gender: data.gender,
        dateOfBirth: data.dateOfBirth,
        addresses: data.addresses,
        password: data.password,
      };
      if (data.addresses && data.addresses.length === 0) {
        delete formData.addresses;
      }
      mutation.mutate(formData);
    } else {
      mutation.mutate(data);
    }
  };

  if (isLoading) return <div className="p-8">Loading user data...</div>;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-gray-100 flex flex-col">
        <div className="flex-1 p-8 pb-24">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="outline" onClick={() => navigate({ to: ".." })}>
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
            <h1 className="text-xl font-semibold">User Details</h1>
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
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Email */}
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
                              />
                            </FormControl>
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
                            No address added!!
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
              onClick={() => {
                reset();
              }}
            >
              Cancel
            </Button>
            {userId !== "new" && (
              <Button
                variant="destructive"
                type="button"
                onClick={async () => {
                  if (
                    window.confirm("Are you sure you want to delete this user?")
                  ) {
                    try {
                      await userService.deleteUser(userId);
                      toast.success("User deleted successfully");
                      navigate({ to: "/master/users" });
                    } catch (error) {
                      console.error("Error deleting user:", error);
                      toast.error("Failed to delete user. Try again.");
                    }
                  }
                }}
              >
                Delete User
              </Button>
            )}
            <Button
              className="w-32 bg-blue-700 text-white hover:bg-blue-400"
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
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default UserDetail;
