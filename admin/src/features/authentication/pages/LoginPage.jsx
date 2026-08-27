import React, { useEffect, useState } from "react";
import { Button, Form, Input, message } from "antd";
import { useAuth } from "@/auth/useAuth";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  EyeInvisibleOutlined,
  EyeTwoTone,
  UserOutlined,
  LockOutlined,
} from "@ant-design/icons";
import EmailVerificationModal from "./EmailVerificationModal";
import { toast } from "react-toastify";
import { useAuthUI } from "@/context/AuthUIContext";

const LoginPage = () => {
  const [form] = Form.useForm();
  const { loggedInUser, login, authReady } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  // const [openEmailVerificationModal, setOpenEmailVerificationModal] =
  //   useState(false);

  const { setOpenEmailVerificationModal, setPendingEmail } = useAuthUI();

  // Debug logging
  useEffect(() => {
    console.log("=== LoginPage Debug ===");
    console.log("Auth ready:", authReady);
    console.log("Logged in user:", loggedInUser);
  }, [authReady, loggedInUser]);

  // Redirect if already logged in
  useEffect(() => {
    if (authReady && loggedInUser) {
      console.log("User already logged in, redirecting to dashboard");
      navigate({ to: "/dashboard", replace: true });
    }
  }, [loggedInUser, authReady, navigate]);

  const onFinish = async (values) => {
    try {
      const response = await login({
        email: values.email,
        password: values.password,
      });

      if (response && response.user) {
        toast.success("Login successful!");

        setTimeout(() => {
          navigate({ to: "/dashboard", replace: true });
        }, 100);
      } else {
        const errorMessage =
          error?.response?.data?.error?.message ||
          "Login failed. Please check your credentials.";
        toast.error(errorMessage);
      }
    } catch (error) {
      if (error?.response?.data?.error?.code === "EMAIL_NOT_VERIFIED") {
        setPendingEmail(values.email);
        setOpenEmailVerificationModal(true);
        return;
      }
      toast.error("Login failed. Please try again.");
    }
  };
  // const onFinish = async (values) => {
  //   console.log("=== Login Attempt ===");
  //   console.log("Attempting login with:", values);
  //   setIsLoading(true);

  //   try {
  //     const response = await login({
  //       email: values.email,
  //       password: values.password,
  //     });

  //     console.log("Login response received:", response);

  //     if (response && response.user) {
  //       console.log("User logged in successfully:", response.user);
  //       message.success("Welcome back! Login successful.");

  //       // Add a small delay to ensure state is updated
  //       setTimeout(() => {
  //         console.log("Navigating to dashboard...");
  //         navigate({ to: "/dashboard", replace: true });
  //       }, 100);
  //     } else {
  //       message.error("Something went wrong. Please try again.");
  //     }
  //   } catch (error) {
  //     const errorMessage =
  //       error?.response?.data?.error?.message ||
  //       "Login failed. Please check your credentials.";
  //     message.error(errorMessage);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // };

  const onFinishFailed = (errorInfo) => {
    console.log("Form validation failed:", errorInfo);
    message.error("Please fill in all required fields.");
  };

  // Don't render the form if user is already logged in
  if (authReady && loggedInUser) {
    console.log("User already logged in, not rendering form");
    return (
      <div className="flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="w-full max-w-md mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome Back
          </h1>
          <p className="text-gray-600">Sign in to your admin account</p>
        </div>

        {/* Login Form */}
        <Form
          form={form}
          onFinish={onFinish}
          onFinishFailed={onFinishFailed}
          layout="vertical"
          className="space-y-6"
          size="large"
        >
          <Form.Item
            label={
              <span className="text-sm font-medium text-gray-700">
                Email Address
              </span>
            }
            name="email"
            rules={[
              { required: true, message: "Please enter your email address" },
              { type: "email", message: "Please enter a valid email address" },
            ]}
          >
            <Input
              placeholder="Enter your email"
              className="h-12 rounded-lg border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              prefix={<UserOutlined className="text-gray-400" />}
            />
          </Form.Item>

          <Form.Item
            label={
              <span className="text-sm font-medium text-gray-700">
                Password
              </span>
            }
            name="password"
            rules={[{ required: true, message: "Please enter your password" }]}
          >
            <Input.Password
              placeholder="Enter your password"
              className="h-12 rounded-lg border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              prefix={<LockOutlined className="text-gray-400" />}
              iconRender={(visible) =>
                visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
              }
            />
          </Form.Item>

          <Form.Item className="mb-0">
            <Button
              type="primary"
              htmlType="submit"
              loading={isLoading}
              disabled={!authReady}
              className="w-full h-12 text-base font-medium bg-blue-600 hover:bg-blue-700 border-blue-600 hover:border-blue-700 rounded-lg shadow-sm"
            >
              {isLoading ? "Signing In..." : "Sign In"}
            </Button>
          </Form.Item>
        </Form>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-600">
            Forgot Password?
            <Link
              to={"/forgot-password"}
              className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
            >
              Reset Now
            </Link>
          </p>
          <p className="text-sm text-gray-600">
            Need access?{" "}
            <a
              href="https://mail.google.com/mail/?view=cm&to=Nasa nepaldevteam@gmail.com&su=Admin Access Request&body=Hello,%0D%0A%0D%0AI would like to request admin access to the Nasa E-Commerse admin portal.%0D%0A%0D%0AThank you."
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
            >
              Contact Administrator
            </a>
          </p>
        </div>
      </div>{" "}
    </>
  );
};

export default LoginPage;
