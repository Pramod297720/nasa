// import React, { useEffect, useRef, useState } from "react";
// import { toast } from "react-toastify";
// import authService from "@/auth/authService";
// import { setCookie, getCookie } from "@/utils/cookieUtils";

// const COOKIE_NAME = "vendorEmailVerificationResendCooldown";

// const ResendVerificationButton = ({ email }) => {
//   const [timeLeft, setTimeLeft] = useState(0);
//   const [loading, setLoading] = useState(false);
//   const countdownRef = useRef(null);

//   const startCountdown = (seconds = 300) => {
//     if (countdownRef.current) clearInterval(countdownRef.current);
//     setTimeLeft(seconds);

//     const expiryDate = new Date(Date.now() + seconds * 1000);
//     setCookie(COOKIE_NAME, expiryDate.toISOString(), seconds, "seconds");

//     countdownRef.current = setInterval(() => {
//       setTimeLeft((prev) => {
//         if (prev <= 1) {
//           clearInterval(countdownRef.current);
//           countdownRef.current = null;
//           setCookie(COOKIE_NAME, "", -1);
//           return 0;
//         }
//         return prev - 1;
//       });
//     }, 1000);
//   };

//   useEffect(() => {
//     const cookieValue = getCookie(COOKIE_NAME);
//     if (cookieValue) {
//       const expiryTime = new Date(cookieValue).getTime();
//       const now = Date.now();
//       const diffSeconds = Math.floor((expiryTime - now) / 1000);

//       if (diffSeconds > 0) {
//         startCountdown(diffSeconds);
//       }
//     }

//     return () => {
//       if (countdownRef.current) clearInterval(countdownRef.current);
//     };
//   }, []);

//   const handleClick = async () => {
//     if (timeLeft > 0 || loading) return;
//     setLoading(true);
//     try {
//       await authService.resendVendorVerificationEmail(email);
//       toast.success("Verification email sent! Please check your inbox.");
//       startCountdown(300); // restart cooldown
//     } catch (err) {
//       console.error("Error resending verification email:", err);
//       toast.error(
//         err?.response?.data?.message || "Failed to resend email. Try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <button
//       onClick={handleClick}
//       disabled={timeLeft > 0 || loading}
//       className={`w-full px-4 py-2 rounded ${
//         timeLeft === 0 && !loading
//           ? "bg-blue-600 hover:bg-blue-700 text-white"
//           : "bg-gray-400 text-gray-700 cursor-not-allowed"
//       } transition`}
//     >
//       {loading
//         ? "Sending..."
//         : timeLeft > 0
//           ? `Resend available in ${timeLeft}s`
//           : "Send Verification Email"}
//     </button>
//   );
// };

// export default ResendVerificationButton;

import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { setCookie, getCookie } from "@/utils/cookieUtils";
import { Modal } from "antd";

/**
 * Props:
 * - email: Email to send verification to
 * - resendFunction: Async function to call to resend verification
 * - cooldownSeconds: Optional cooldown duration (default: 300s)
 * - userId: (optional) Unique identifier for users
 * - vendorId: (optional) Unique identifier for vendors
 * - type: "user" | "vendor" (used in cookie name)
 */
const ResendVerificationButton = ({
  email,
  resendFunction,
  userId,
  vendorId,
  type = "user",
  cooldownSeconds = 300,
}) => {
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const countdownRef = useRef(null);

  const identifier = type === "vendor" ? vendorId : userId;
  const cookieName = `${type}EmailVerificationCooldown_${identifier}`;

  const startCountdown = (seconds = cooldownSeconds) => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setTimeLeft(seconds);

    const expiryDate = new Date(Date.now() + seconds * 1000);
    setCookie(cookieName, expiryDate.toISOString(), seconds, "seconds");

    countdownRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          countdownRef.current = null;
          setCookie(cookieName, "", -1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    const cookieValue = getCookie(cookieName);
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
  }, [cookieName]);

  const maskEmail = (email) => {
    const [localPart, domain] = email.split("@");
    const firstTwo = localPart.slice(0, 2);
    const lastTwo = localPart.slice(-2);
    const stars = "*".repeat(localPart.length - 4); // Dynamic number of stars
    return `${firstTwo}${stars}${lastTwo}@${domain}`;
  };
  const handleClick = async () => {
    if (timeLeft > 0 || loading) return;
    setLoading(true);
    try {
      await resendFunction(email);
      Modal.info({
        title: "Verification Email Sent",
        content: `A verification email has been sent to ${maskEmail(email)}. Please check your inbox and follow the instructions to verify your email address.`,
        onOk() {},
      });
      startCountdown(cooldownSeconds);
    } catch (err) {
      console.error("Error resending verification email:", err);
      toast.error(
        err?.response?.data?.message || "Failed to resend email. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={timeLeft > 0 || loading}
      className={`w-full px-4 py-2 rounded ${
        timeLeft === 0 && !loading
          ? "bg-blue-600 hover:bg-blue-700 text-white"
          : "bg-gray-400 text-gray-700 cursor-not-allowed"
      } transition`}
    >
      {loading
        ? "Sending..."
        : timeLeft > 0
          ? `Resend available in ${timeLeft}s`
          : "Send Verification Email"}
    </button>
  );
};

export default ResendVerificationButton;
