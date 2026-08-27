import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { useAuth } from "@/auth/useAuth";
import { useNavigate } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import EmailVerificationModal from "./EmailVerificationModal";

const LoginPage = () => {
  const { loggedInUser, login, authReady } = useAuth();
  const navigate = useNavigate();
  const [openEmailVerificationModal, setOpenEmailVerificationModal] =
    useState(false);

  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (authReady && loggedInUser) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [loggedInUser, authReady, navigate]);

  const onSubmit = async (values) => {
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
        setOpenEmailVerificationModal(true);
        return;
      }

      toast.error("Login failed. Please try again.");
    }
  };

  if (authReady && loggedInUser) {
    return <div>Redirecting to dashboard...</div>;
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-center mb-4">Login</h1>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="p-2 space-y-2">
          <FormField
            control={form.control}
            name="email"
            rules={{
              required: "Please input your email!",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Please enter a valid email!",
              },
            }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="email"
                    className="min-w-[250px]"
                    placeholder="you@example.com"
                  />
                </FormControl>
                <div className="min-h-[1.25rem]">
                  <FormMessage />
                </div>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            rules={{
              required: "Please input your password!",
            }}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="password"
                    className="min-w-[250px]"
                    placeholder="********"
                  />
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
          <Button
            type="submit"
            disabled={!authReady}
            className="w-full mt-2 bg-blue-500 hover:bg-blue-300"
          >
            {authReady ? "Login" : "Loading..."}
          </Button>
        </form>
      </Form>

      <div className="text-center mt-2">
        <p className="text-sm text-gray-500">
          <Link to="/forgot-password" className="text-blue-600 hover:underline">
            Forgot password?
          </Link>
        </p>
        <p className="text-sm text-gray-500 mt-1">
          Don't have an account?{" "}
          <Link to="/register" className="text-blue-600 hover:underline">
            Register here
          </Link>
        </p>
      </div>
      <EmailVerificationModal
        isOpen={openEmailVerificationModal}
        onClose={() => setOpenEmailVerificationModal(false)}
        email={form.getValues("email")}
      />
    </>
  );
};

export default LoginPage;
