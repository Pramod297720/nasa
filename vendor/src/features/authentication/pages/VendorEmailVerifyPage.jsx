import authService from "@/auth/authService";
import { useNavigate, useSearch } from "@tanstack/react-router";
import Lottie from "lottie-react";
import React, { useEffect, useState, useRef } from "react";
import verifyingAnimationData from "@/assets/lottie/verifying-animation.json";
import errorAnimationData from "@/assets/lottie/error-animation.json";
import successAnimationData from "@/assets/lottie/success-animation.json";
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
import { Route } from "@/routes/(non-app)/verify-vendor-email";

const resendCooldownCookieName = "vendorEmailVerificationResendCooldown";

const emailSchema = z.object({
  email: z
    .string()
    .email("Invalid email address")
    .nonempty("Email required")
    .min(3, "Email must be at least 3 characters")
    .max(255, "Email must be at most 255 characters"),
});

const VendorEmailVerifyPage = () => {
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
        const response = await authService.verifyVendorEmailToken(token);
        if (response.success) {
          setVerificationStatus("success");
          setTimeout(() => navigate({ to: "/login", replace: true }), 3000);
        } else {
          setVerificationStatus("error");
        }
      } catch (error) {
        setVerificationStatus("error");
        if (error.response?.data?.error?.code === "VENDOR_ALREADY_VERIFIED") {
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

            <div className="w-full flex flex-col gap-4">
              <Button
                onClick={() => navigate({ to: "/dashboard", replace: true })}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                Go to Dashboard
              </Button>
            </div>

            <p className="text-sm text-gray-500 mt-6">
              If you're still facing issues, please reach out to support.
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default VendorEmailVerifyPage;
