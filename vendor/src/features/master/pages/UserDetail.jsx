import React, { useEffect, useMemo } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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

import userService from "@/services/userService";

import { z } from "zod";
import { isBefore, subYears } from "date-fns";

const MINIMUM_AGE = 16;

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
import { useAuth } from "@/auth/useAuth";

const UserDetail = () => {
  const { userId } = Route.useLoaderData();
  const { loggedInUser } = useAuth();
  const isAccountManagerLoggedIn = useMemo(() => {
    return (
      loggedInUser.role === "vendor_user" &&
      loggedInUser.vendor.accountManager === loggedInUser.id
    );
  }, [loggedInUser]);
  const isViewingUserAccountManager = useMemo(() => {
    return (
      loggedInUser.role === "vendor_user" &&
      loggedInUser.vendor.accountManager === userId
    );
  }, [loggedInUser, userId]);

  const isCreating = userId === "new";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAddressOpen, setIsAddressOpen] = React.useState(true);
  const [userStatus, setUserStatus] = React.useState("inactive");

  const formSchema = (isCreating) =>
    z.object({
      name: z
        .string()
        .min(3, "Name must be at least 3 characters.")
        .regex(/^[A-Za-z ]+$/, "Name must contain only letters and spaces."),

      email: z.string().email("Invalid email address."),

      phone: z
        .string()
        .regex(/^\d{10}$/, "Phone number must be exactly 10 digits."),

      gender: z
        .enum(["male", "female", "other"], {
          errorMap: () => ({
            message: "Gender must be male, female, or other.",
          }),
        })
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
      panNumber: z
        .string()
        .regex(/^\d{9}$/, "PAN number must be exactly 9 digits."),

      ...(isCreating && {
        password: z
          .string()
          .min(8, "Password must be at least 8 characters.")
          .regex(
            /[A-Z]/,
            "Password must include at least one uppercase letter."
          )
          .regex(
            /[a-z]/,
            "Password must include at least one lowercase letter."
          )
          .regex(/\d/, "Password must include at least one number."),
      }),
    });

  const form = useForm({
    resolver: zodResolver(formSchema(isCreating)),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      addresses: [],
      gender: "",
      dateOfBirth: "",
      panNumber: "",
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
    queryFn: async () => {
      const response = await userService.getUserById(userId);
      return response.data;
    },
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
      } else {
        toast.success("User updated successfully");
      }
      navigate({ to: "/master/users" });
      queryClient.invalidateQueries(["user", userId]);
    },
    onError: (error) => {
      console.log("error:", error);
      const errorMessage =
        error?.response?.data?.error?.message || "An error occurred";
      console.error("User mutation error:", error);
      toast.error(errorMessage);
    },
  });

  useEffect(() => {
    if (userData) {
      setUserStatus(userData.status || "inactive");
      reset({
        name: userData.name || "",
        email: userData.email || "",
        phone: userData.phone || "",
        gender: userData.gender || "",
        dateOfBirth: userData.dateOfBirth
          ? new Date(userData.dateOfBirth).toISOString().split("T")[0]
          : "",
        addresses: userData.addresses || [],
        panNumber: userData.panNumber || "",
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
      if (data.addresses?.length === 0) {
        delete formData.addresses;
      }
      if (data.panNumber) {
        formData.panNumber = data.panNumber;
      }
      mutation.mutate(formData);
    } else {
      mutation.mutate(data);
    }
  };
  const changeUserStatusMutation = useMutation({
    mutationFn: ({ status }) => {
      return userService.changeUserStatus({ id: userId, status });
    },
    onSuccess: () => {
      toast.success("User status updated successfully");
      queryClient.invalidateQueries(["user", userId]);
    },
    onError: (error) => {
      console.error("Change status error:", error);

      const errorMessage =
        error?.response?.data?.error?.message ||
        "Failed to update user status.";
      toast.error(errorMessage);
    },
  });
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
                    <CardTitle className="flex  items-center justify-between">
                      <div className="items-center space-x-2 flex">
                        <User className="text-blue-600" />
                        <span>Basic Information </span>
                      </div>
                      {/* {isCreating ? null : (
                        <div className="flex flex-col justify-center items-end">
                          <button
                            disabled={isViewingUserAccountManager}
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
                              isViewingUserAccountManager
                                ? userStatus === "active"
                                  ? "bg-green-400 cursor-not-allowed" // Lighter green when disabled + active
                                  : "bg-gray-300 cursor-not-allowed" // Lighter gray when disabled + inactive
                                : userStatus === "active"
                                  ? "bg-green-600 focus-visible:ring-green-600"
                                  : "bg-gray-400 focus-visible:ring-gray-400"
                            }`}
                          >
                            <span
                              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-transform duration-200 ${
                                isViewingUserAccountManager
                                  ? userStatus === "active"
                                    ? "translate-x-[4.25rem] opacity-70" // Right position, slightly faded
                                    : "translate-x-1 opacity-70" // Left position, slightly faded
                                  : userStatus === "active"
                                    ? "translate-x-[4.25rem]"
                                    : "translate-x-1"
                              }`}
                            />
                            <span
                              className={`absolute top-1/2 -translate-y-1/2 text-xs font-semibold text-white pointer-events-none transition-all duration-200 ${
                                userStatus === "active"
                                  ? "left-2 px-2"
                                  : "right-2 px-2"
                              } ${isViewingUserAccountManager ? "opacity-70" : ""}`}
                            >
                              {userStatus === "active" ? "Active" : "Inactive"}
                            </span>
                          </button>
                          <span className="text-xs text-gray-500 mt-1 text-center">
                            {isViewingUserAccountManager
                              ? "Status can't be changed for account managers."
                              : ""}
                          </span>
                        </div>
                      )} */}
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
                                disabled={!isCreating}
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
                              <div className="min-h-[1.25rem]">
                                <FormMessage />
                              </div>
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
              Reset Form
            </Button>
            {/* Only show delete button if user exists, is not inactive, and is not an account manager */}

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
