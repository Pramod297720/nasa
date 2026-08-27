"use client";

import React from "react";
import { Form } from "antd";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Input from "@/components/ui/Input";
import FormItem from "@/components/ui/FormItem";
import Button from "@/components/ui/AntButton";
import authService from "@/lib/services/authService";
import { toast } from "react-toastify";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useAuth } from "../useAuth";

const registerFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  email: z
    .string()
    .email("Invalid email")
    .min(3, "Email must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// 2. Define form value type
const RegisterFormContent = ({ onSwitchToLogin, onClose }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      password: "",
    },
  });

  const { handleGoogleLogin } = useAuth();

  const registrationMutation = useMutation({
    mutationFn: (data) => authService.register(data),
    onSuccess: (data) => {
      toast.success("Registration successful!");
      onSwitchToLogin?.();
    },
    onError: (error) => {
      const errorMessage =
        error.response?.data?.error?.message || "Registration failed!";
      console.log(error);
      toast.error(errorMessage);
    },
  });

  const onSubmit = (data) => {
    registrationMutation.mutate(data);
  };

  return (
    <>
      <Form
        onFinish={handleSubmit(onSubmit)}
        layout="vertical"
        className="grid grid-cols-1  py-4 gap-x-8"
      >
        <FormItem label="Name" name="name" control={control}>
          <Input aType="text" placeholder="Enter your name" />
        </FormItem>
        <FormItem label="Phone" name="phone" control={control}>
          <Input aType="text" placeholder="Enter your phone number" />
        </FormItem>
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
          className="w-full"
          size="sm"
        >
          {isSubmitting ? "Registering..." : "Register"}
        </Button>
      </Form>
      <div className="flex justify-center items-center gap-2 my-4">
        <span className="text-sm text-gray-500">
          Already have an account?
          <button
            type="button"
            className="text-[#E48C12] font-medium cursor-pointer"
            onClick={onSwitchToLogin}
          >
            {" "}
            Login
          </button>
        </span>
      </div>
      <div className="flex flex-col justify-center items-center gap-2 my-4">
        <span className="text-sm text-gray-500 ">Or, sign up with</span>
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

export default RegisterFormContent;
