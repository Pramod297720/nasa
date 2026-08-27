import React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useSearch } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { toast } from "react-toastify";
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
import authService from "@/auth/authService";

const formSchema = z
  .object({
    password: z
      .string()
      .min(8, { message: "Password must be at least 8 characters." }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const ResetPassword = () => {
  const { token } = useSearch({ from: "/(auth)/reset-password" });
  const navigate = useNavigate();

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const {
    handleSubmit,
    control,
    formState: { errors },
  } = form;

  const mutation = useMutation({
    mutationFn: async ({ token, newPassword }) => {
      return await authService.resetPassword(token, newPassword);
    },
    onSuccess: (data) => {
      toast.success(data?.message || "Password reset successful");
      navigate({ to: "/login", replace: true });
    },
    onError: (error) => {
      toast.error(
        error?.response?.data?.error?.message || "Reset password failed"
      );
    },
  });

  const onSubmit = (data) => {
    mutation.mutate({ token, newPassword: data.password });
  };

  return (
    <div className="px-4 min-w-[320px] max-w-[420px] w-full">
      <h1 className="text-2xl font-bold text-center mb-4">Reset Password</h1>
      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)} className="p-2 space-y-4">
          <FormField
            control={control}
            name="password"
            render={({ field }) => (
              <FormItem className="min-w-[250px]">
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input placeholder="Enter password" {...field} />
                </FormControl>
                <div className="min-h-[1.25rem]">
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem className="min-w-[250px]">
                <FormLabel>Confirm Password</FormLabel>
                <FormControl>
                  <Input placeholder="Confirm password" {...field} />
                </FormControl>
                <div className="min-h-[1.25rem]">
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />

          <Button
            type="submit"
            className="w-full"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Resetting..." : "Reset Password"}
          </Button>
        </form>
      </Form>

      <div className="mt-4 text-center">
        <p className="text-sm text-gray-600">
          Remembered your password?{" "}
          <Link
            to="/login"
            className="text-blue-600 underline hover:text-blue-800"
          >
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPassword;
