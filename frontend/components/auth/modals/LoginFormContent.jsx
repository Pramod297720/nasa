"use client";

import React from "react";
import { Checkbox, Form, Modal } from "antd";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Input from "@/components/ui/Input";
import FormItem from "@/components/ui/FormItem";
import Button from "@/components/ui/AntButton";
import Link from "next/link";
import { toast } from "react-toastify";
import { useAuth } from "../useAuth";
import { useMutation } from "@tanstack/react-query";

const loginFormSchema = z.object({
  email: z
    .string()
    .email("Invalid email")
    .min(3, "Email must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// 2. Define form value type
const LoginFormContent = ({
  onSwitchToRegister,
  onSwitchToForgotPassword,
  onSwitchToResendVerification,
  onClose,
}) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const { login, handleGoogleLogin } = useAuth();

  const loginMutation = useMutation({
    mutationFn: (data) => login(data),
    onSuccess: () => {
      toast.success("Login successful!");
      onClose?.();
    },
    onError: (error, variables) => {
      const errorMessage =
        error.response?.data?.error?.message || "Login failed!";
      const code = error?.response?.data?.error?.code;
      if (code === "EMAIL_NOT_VERIFIED" || code === "email_notverified") {
        onSwitchToResendVerification?.(variables.email);
      }
      toast.error(errorMessage);
    },
  });

  const onSubmit = (data) => {
    loginMutation.mutate(data);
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

        <FormItem label="Password" name="password" control={control}>
          <Input aType="password" placeholder="Enter your password" />
        </FormItem>
        <div className="flex justify-end items-center mb-2">
          {/* <div>
              <Checkbox className="text-sm text-[#E48C12] font-medium">
                Remember Me
              </Checkbox>
            </div> */}
          <button type="button" onClick={onSwitchToForgotPassword}>
            <span className="text-sm text-[#E48C12] font-medium ">
              Forgot Password?
            </span>
          </button>
        </div>
        <p className="mb-4 text-sm text-gray-600">
          By logging in you accept to our&nbsp;
          <Link
            href="/terms"
            className="text-blue-600 hover:underline"
          >
            Terms and Conditions
          </Link>{" "}
          and&nbsp;
          <Link
            href="/privacy-policy"
            className="text-blue-600 hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </p>
        <Button
          htmlType="submit"
          type="primary"
          className="w-full mt-1"
          size="sm"
        >
          Login
        </Button>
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
      <div className="flex justify-center items-center my-2">
        <a
          href="https://vendor.Nasa nepal.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-blue-600 hover:underline font-medium"
        >
          Login as Vendor
        </a>
      </div>
      <div className="flex flex-col justify-center items-center gap-2 my-4">
        <span className="text-sm text-gray-500 ">Or, login with</span>
        <div className="flex gap-4">
          <button
            className="w-8 h-8 bg-transparent border-transparent cursor-pointer"
            onClick={handleGoogleLogin}
            type="button"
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
      </div>
    </>
  );
};

export default LoginFormContent;
