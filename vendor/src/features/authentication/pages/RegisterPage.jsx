import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import authService from "@/auth/authService";
import { toast } from "react-toastify";

// Schema
const registerUserSchema = z.object({
  name: z
    .string()
    .min(3, "Name is required")
    .max(255, "Name must be at most 255 characters"),
  email: z
    .string()
    .email("Invalid email")
    .min(3, "Email is required")
    .max(255, "Email must be at most 255 characters"),
  phone: z
    .string()
    .min(1, "Phone is required")
    .min(10, "Phone number must be at least 10 digits")
    .max(15, "Phone number must be at most 15 digits"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const registerVendorSchema = z.object({
  vendorName: z
    .string()
    .min(3, "Vendor name is required")
    .max(255, "Vendor name must be at most 255 characters"),
  vendorEmail: z
    .string()
    .email("Invalid email")
    .min(3, "Vendor email is required")
    .max(255, "Vendor email must be at most 255 characters"),
  vendorPhone: z
    .string()
    .min(1, "Vendor phone is required")
    .min(10, "Vendor phone number must be at least 10 digits")
    .max(15, "Vendor phone number must be at most 15 digits"),
});

const registerSchema = registerUserSchema.merge(registerVendorSchema);

const RegisterPage = () => {
  const [step, setStep] = useState(1);

  const navigate = useNavigate();
  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      vendorName: "",
      vendorEmail: "",
      vendorPhone: "",
      agreeTerms: false,
    },
  });

  const { control, handleSubmit, trigger } = form;

  const onNext = async () => {
    const isValid = await trigger(["name", "email", "phone", "password"]);
    if (isValid) {
      setStep(2);
    }
  };

  const onPrevious = () => {
    setStep(1);
  };

  const registerMutation = useMutation({
    mutationFn: async (registrationData) => {
      const response = await authService.register(registrationData);
      return response;
    },
    onSuccess: (data) => {
      toast.success("Registration successful!");
      navigate({ to: "/login" });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message ||
        "An error occurred during registration.";
      toast.error(errorMessage);
    },
  });
  const onSubmit = (data) => {
    const registrationData = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      password: data.password,
      vendorName: data.vendorName,
      vendorEmail: data.vendorEmail,
      vendorPhone: data.vendorPhone,
    };
    registerMutation.mutate(registrationData);
  };

  return (
    <>
      <h1 className="text-2xl font-bold text-center mb-4">
        Join us now as a vendor!!
      </h1>
      <div className="flex items-center justify-center gap-2 mb-2">
        <div className="flex items-center gap-1">
          <div
            className={`rounded-full w-8 h-8 flex items-center justify-center text-sm font-semibold ${
              step === 1
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-600"
            }`}
          >
            1
          </div>
          <span
            className={`text-sm font-medium ${
              step === 1 ? "text-blue-600" : "text-gray-500"
            }`}
          >
            User Details
          </span>
        </div>

        {/* Connector */}
        <div className="w-8 h-px bg-gray-300" />

        {/* Step 2 */}
        <div className="flex items-center gap-1">
          <div
            className={`rounded-full w-8 h-8 flex items-center justify-center text-sm font-semibold ${
              step === 2
                ? "bg-blue-600 text-white"
                : "bg-gray-200 text-gray-600"
            }`}
          >
            2
          </div>
          <span
            className={`text-sm font-medium ${
              step === 2 ? "text-blue-600" : "text-gray-500"
            }`}
          >
            Vendor Details
          </span>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)} className="p-2 space-y-2">
          {step === 1 && (
            <div className="flex flex-col space-y-1">
              <FormField
                control={control}
                name="name"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Your name" {...field} />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="email"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="you@example.com" {...field} />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="phone"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="9812345678" {...field} />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="password"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="********"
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
          )}

          {step === 2 && (
            <div className="flex flex-col space-y-1">
              <FormField
                control={control}
                name="vendorName"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Vendor Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Vendor name" {...field} />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="vendorEmail"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Vendor Email</FormLabel>
                    <FormControl>
                      <Input placeholder="vendor@example.com" {...field} />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="vendorPhone"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Vendor Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="Vendor phone" {...field} />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <p>
                By logging in you accept to our&nbsp;
                <Link
                  to="/terms-and-conditions"
                  className="text-blue-600 hover:underline"
                >
                  Terms and Conditions
                </Link>{" "}
                and&nbsp;
                <Link
                  to="/privacy-policy"
                  className="text-blue-600 hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          )}

          <div className="flex justify-between pt-2">
            {step > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={onPrevious}
                disabled={registerMutation.isPending}
              >
                Previous
              </Button>
            )}
            {step === 1 && (
              <Button
                type="button"
                variant="outline"
                className="w-full border border-blue-400"
                onClick={onNext}
                disabled={registerMutation.isPending}
              >
                Next
              </Button>
            )}
            {step === 2 && (
              <Button type="submit" disabled={registerMutation.isPending}>
                {registerMutation.isPending ? "Registering..." : "Register"}
              </Button>
            )}
          </div>
        </form>
      </Form>

      <div className="text-center mt-2">
        <p className="text-sm text-gray-500">
          Already registered?{" "}
          <a href="/login" className="text-blue-600 hover:underline">
            Login now
          </a>
        </p>
        <p className="text-sm text-gray-500 mt-1">
          Need help?{" "}
          <a href="/contact" className="text-blue-600 hover:underline">
            Contact admin
          </a>
        </p>
      </div>
    </>
  );
};

export default RegisterPage;
