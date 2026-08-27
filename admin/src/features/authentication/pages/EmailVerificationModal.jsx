import React, { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import authService from "@/auth/authService";
import { setCookie, getCookie } from "@/utils/cookieUtils";

const COOKIE_NAME = "emailVerificationCooldown";

const EmailVerificationModal = ({ isOpen, onClose, email }) => {
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const countdownRef = useRef(null);

  // Start countdown and store expiry in cookie
  const startCountdown = (seconds = 300) => {
    // 300 seconds = 5 minutes
    if (countdownRef.current) clearInterval(countdownRef.current);
    setTimeLeft(seconds);

    // Set cookie with expiry timestamp
    const expiryDate = new Date(Date.now() + seconds * 1000);
    setCookie(COOKIE_NAME, expiryDate.toISOString(), seconds, "seconds");

    countdownRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          countdownRef.current = null;
          setCookie(COOKIE_NAME, "", -1); // Delete cookie on finish
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // On mount, check if cookie exists and resume countdown if necessary
  useEffect(() => {
    const cookieValue = getCookie(COOKIE_NAME);
    if (cookieValue) {
      const expiryTime = new Date(cookieValue).getTime();
      const now = Date.now();
      const diffSeconds = Math.floor((expiryTime - now) / 1000);

      if (diffSeconds > 0) {
        startCountdown(diffSeconds);
      }
    }

    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  const handleResendClick = async () => {
    if (timeLeft > 0 || loading) return; // prevent if waiting or already loading
    setLoading(true);
    try {
      await authService.resendVerificationEmail(email);
      toast.success("Verification email sent! Please check your inbox.");
      startCountdown(300); // 5 minutes cooldown
    } catch (error) {
      console.error("Error resending verification email:", error);
      toast.error(
        "Failed to resend verification email. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/85  flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-[#fefefe] rounded-lg p-6 max-w-md w-full shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-xl font-semibold mb-4">Email Not Verified</h2>
        <p className="mb-4">
          Your email is not verified yet. Please verify your email to continue.
        </p>

        <p className="text-sm mb-4">
          By continuing, you agree to our{" "}
          <a
            href="/terms-and-conditions"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline hover:text-blue-800"
          >
            Terms and Conditions
          </a>
          .
        </p>

        <button
          className={`w-full px-4 py-2 rounded ${
            timeLeft === 0 && !loading
              ? "bg-blue-600 hover:bg-blue-700 text-white"
              : "bg-gray-400 text-gray-700 cursor-not-allowed"
          } transition`}
          onClick={handleResendClick}
          disabled={timeLeft !== 0 || loading}
        >
          {loading
            ? "Sending..."
            : timeLeft === 0
              ? "Resend Verification Email"
              : `Resend available in ${timeLeft}s`}
        </button>

        <button
          className="mt-3 w-full text-gray-600 cursor-pointer hover:text-gray-900 underline"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default EmailVerificationModal;
