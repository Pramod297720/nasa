"use client";

import React, { useState } from "react";
import { Checkbox, Form, Modal } from "antd";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Input from "@/components/ui/Input";
import FormItem from "@/components/ui/FormItem";
import Button from "@/components/ui/AntButton";
import { toast } from "react-toastify";
import { useAuth } from "../useAuth";

const forgotPasswordFormSchema = z.object({
  email: z
    .string()
    .email("Invalid email")
    .min(3, "Email must be at least 3 characters"),
});

// 2. Define form value type
const ForgotPasswordFormContent = ({
  onSwitchToLogin,
  onSwitchToRegister,
}) => {
  const [confirmation, setConfirmation] = useState("");
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: {
      email: "",
    },
  });

  const { requestPasswordReset } = useAuth();

  const onSubmit = async (values) => {
    const response = await requestPasswordReset(values.email);
    if (response) {
      const message = "If an account matches this email, we will send a password reset link shortly.";
      setConfirmation(message);
      toast.success(message);
    } else {
      toast.error("Failed to send password reset email");
      console.log("Error: ", response);
    }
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

        <div className="flex justify-end items-center mb-2">
          {/* <Link to="/forgot-password">
            <span className="text-sm text-[#E48C12] font-medium ">
              Forgot Password?
            </span>
          </Link> */}
        </div>
        <Button
          htmlType="submit"
          intent="primary"
          className="w-full"
          size="sm"
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          Request Password Reset
        </Button>
        {confirmation && (
          <p role="status" className="mt-3 text-sm text-green-700">
            {confirmation}
          </p>
        )}
      </Form>
      <div className="flex justify-center items-center gap-2 my-4">
        <span className="text-sm text-gray-500">
          Don&apos;t have an account?{" "}
          <button
            type="button"
            className="text-[#E48C12] font-medium cursor-pointer"
            onClick={onSwitchToRegister}
          >
            Sign up{" "}
          </button>
        </span>
      </div>
      <div className="flex justify-center items-center my-4">
        <button
          type="button"
          className="text-sm text-[#E48C12] font-medium hover:underline"
          onClick={onSwitchToLogin}
        >
          Back to login
        </button>
      </div>
      {/* <div className="flex flex-col justify-center items-center gap-2 my-4">
        <span className="text-sm text-gray-500 ">Or, login with</span>
        <div className="flex gap-4">
          <button
            className="w-8 h-8 bg-transparent border-transparent cursor-pointer"
            onClick={handleGoogleLogin}
          >
            <img
              src="/assets/google.png"
              alt="Google"
              className="w-8 h-8 p-1 cursor-pointer"
            />
          </button>
          <img
            src="/assets/facebook.png"
            alt="Facebook"
            className="w-8 h-8 p-1 cursor-pointer"
          />
        </div>
      </div> */}
    </>
  );
};

export default ForgotPasswordFormContent;
