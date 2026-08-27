"use client";

import React from "react";
import { Checkbox, Form, Modal } from "antd";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Input from "@/components/ui/Input";
import FormItem from "@/components/ui/FormItem";
import Button from "@/components/ui/AntButton";
import { toast } from "react-toastify";
import { useAuth } from "../useAuth";
import { useMutation } from "@tanstack/react-query";
import authService from "@/lib/services/authService";

const resendVerificationFormSchema = z.object({
  email: z
    .string()
    .email("Invalid email")
    .min(3, "Email must be at least 3 characters"),
});

// 2. Define form value type
const ResendVerificationFormContent = ({
  email = "",
  onSwitchToLogin,
  onClose,
}) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resendVerificationFormSchema),
    defaultValues: {
      email: email,
    },
  });

  const resendVerificationMutation = useMutation({
    mutationFn: (data) => authService.resendVerificationEmail(data.email),
    onSuccess: () => {
      toast.success("Verification email sent successfully!");
      onClose?.();
    },
    onError: (error) => {
      const errorMessage =
        error.response?.data?.error?.message ||
        "Failed to resend verification email!";
      const code = error?.response?.data?.error?.code;

      if (code === "USER_ALREADY_VERIFIED") {
        toast.success("User already verified! Proceed to login.");
        onSwitchToLogin?.();
      } else {
        toast.error(errorMessage);
      }
    },
  });

  const onSubmit = (data) => {
    console.log("Form Data:", data);
    resendVerificationMutation.mutate(data);
  };

  return (
    <>
      <Form
        onFinish={handleSubmit(onSubmit)}
        layout="vertical"
        className="grid grid-cols-1  py-4 gap-x-8"
      >
        <FormItem label="Email" name="email" control={control}>
          <Input atype="email" placeholder="Enter your email" />
        </FormItem>

        <p className="mb-4 text-sm text-gray-600">
          Enter your email address to receive a new verification link.
        </p>
        <Button
          onClick={handleSubmit(onSubmit)}
          type="primary"
          className="w-full mt-1"
          size="sm"
          loading={resendVerificationMutation.isPending}
        >
          Resend Verification Email
        </Button>
      </Form>
      <div className="flex justify-center items-center gap-2 my-4">
        <span className="text-sm text-gray-500">
          Already verified?{" "}
          <span
            className="text-[#E48C12] font-medium cursor-pointer"
            type="button"
            onClick={onSwitchToLogin}
          >
            Login{" "}
          </span>
        </span>
      </div>
      <div className="flex justify-center items-center my-2">
        <span className="text-sm text-gray-500">
          Don't have an account?{" "}
          <span
            className="text-[#E48C12] font-medium cursor-pointer"
            type="button"
            onClick={() => openModal("register")}
          >
            Sign up{" "}
          </span>
        </span>
      </div>
    </>
  );
};

export default ResendVerificationFormContent;
