import authService from "@/auth/authService";
import { useNavigate } from "@tanstack/react-router";
import { Route } from "@/routes/(non-app)/verify-email";
import Lottie from "lottie-react";
import React, { useEffect, useState, useRef } from "react";
import verifyingAnimationData from "@/../public/assets/lottie/verifying-animation.json";
import errorAnimationData from "@/../public/assets/lottie/error-animation.json";
import successAnimationData from "@/../public/assets/lottie/success-animation.json";
import { toast } from "react-toastify";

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

const resendCooldownCookieName = "emailVerificationResendCooldown";

const emailSchema = z.object({
  email: z.string().email("Invalid email address").nonempty("Email required"),
});

const EmailVerifyPage = () => {
  // const { token } = useSearch({ from: "/(non-app)/verify-email" });
  const { token } = Route.useSearch();
  const [verificationStatus, setVerificationStatus] = useState("verifying"); // verifying, success, error
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const countdownRef = useRef(null);
  const navigate = useNavigate();

  const form = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: {
      email: "",
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = form;

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        const response = await authService.verifyEmailToken(token);
        if (response.success) {
          setVerificationStatus("success");
          setTimeout(() => navigate({ to: "/login", replace: true }), 3000);
        } else {
          setVerificationStatus("error");
        }
      } catch (error) {
        console.error("Email verification error:", error);
        if (error.response?.data?.error?.code === "USER_ALREADY_VERIFIED") {
          setVerificationStatus("success");
          setTimeout(() => navigate({ to: "/login", replace: true }), 3000);
        }
      }
    };

    if (!token || token.length < 10) {
      setVerificationStatus("error");
      return;
    }

    const timeout = setTimeout(() => {
      verifyEmail();
    }, 2500);

    return () => clearTimeout(timeout);
  }, [token, navigate]);

  // Initialize cooldown from cookie on mount
  useEffect(() => {
    const cookieVal = document.cookie
      .split("; ")
      .find((row) => row.startsWith(resendCooldownCookieName + "="));
    if (cookieVal) {
      const expiry = new Date(cookieVal.split("=")[1]);
      const secondsLeft = Math.floor((expiry.getTime() - Date.now()) / 1000);
      if (secondsLeft > 0) setCooldown(secondsLeft);
    }
  }, []);

  // Countdown timer logic
  useEffect(() => {
    if (cooldown <= 0) {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
      return;
    }

    if (!countdownRef.current) {
      countdownRef.current = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownRef.current);
            countdownRef.current = null;
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
    };
  }, [cooldown]);

  // Resend verification email handler
  const onResendSubmit = async (data) => {
    if (cooldown > 0 || loading) return;
    setLoading(true);
    try {
      await authService.resendVerificationEmail(data.email);
      toast.success("Verification email sent! Please check your inbox.");
      // Set cookie for 5 min cooldown
      const expiryDate = new Date(Date.now() + 5 * 60 * 1000);
      document.cookie = `${resendCooldownCookieName}=${expiryDate.toISOString()}; path=/;`;
      setCooldown(300);
    } catch {
      toast.error(
        "Failed to resend verification email. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white px-8 py-6 rounded-lg shadow-lg max-w-md w-full min-w-[350px] h-[450px] flex flex-col items-center text-center">
        {verificationStatus === "verifying" && (
          <>
            <Lottie
              animationData={verifyingAnimationData}
              loop
              className="w-40 h-40"
            />
            <h1 className="text-2xl font-semibold text-gray-700 mt-4 mb-2">
              Verifying Email...
            </h1>
            <p className="text-gray-600">
              Please wait while we verify your email.
            </p>
          </>
        )}

        {verificationStatus === "success" && (
          <>
            <Lottie
              animationData={successAnimationData}
              loop={false}
              className="w-40 h-40 mx-auto"
            />
            <h1 className="text-2xl font-semibold text-green-600 mt-4 mb-2">
              Email Verified!
            </h1>
            <p className="text-green-600 mb-4">
              You can now log in to your account.
            </p>
            <p className="text-gray-500">Redirecting to login page...</p>
          </>
        )}

        {verificationStatus === "error" && (
          <>
            <Lottie
              animationData={errorAnimationData}
              loop={false}
              className="w-40 h-40 mb-4"
            />
            <h1 className="text-2xl font-semibold text-red-600 mb-2">
              Invalid or Expired Token
            </h1>
            <p className="text-red-600 mb-6">
              There was an error verifying your email.
            </p>

            <Form {...form}>
              <form
                onSubmit={handleSubmit(onResendSubmit)}
                className="w-full space-y-4"
              >
                <FormField
                  control={control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="john.doe@example.com"
                          {...field}
                          disabled={loading || cooldown > 0}
                          className={errors.email ? "border-red-500" : ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  disabled={cooldown > 0 || loading}
                  className={`w-full px-4 py-2 rounded text-white text-lg font-medium transition ${
                    cooldown === 0 && !loading
                      ? "bg-blue-600 hover:bg-blue-700"
                      : "bg-gray-400 cursor-not-allowed"
                  }`}
                >
                  {loading
                    ? "Sending..."
                    : cooldown === 0
                      ? "Resend Verification Email"
                      : `Resend available in ${cooldown}s`}
                </Button>
              </form>
            </Form>

            <p className="text-sm text-gray-500 mt-6">
              If you continue to have issues, please contact support.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default EmailVerifyPage;
