import React from "react";
import { twMerge } from "tailwind-merge";

const Button = ({
  intent = "primary",
  size = "default",
  children,
  className,
  loading = false,
  disabled = false,
  ...props
}) => {
  const baseClass = "btn inline-flex items-center justify-center";
  const intentClass = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    outline: "btn-outline",
    empty: " btn-empty",
  }[intent];
  const sizeClass = {
    xs: "btn-xs",
    sm: "btn-sm",
    default: "",
    lg: "btn-lg",
  }[size];
  const stateClass = loading ? "btn-loading" : "";

  return (
    <button
      className={twMerge(
        baseClass,
        intentClass,
        sizeClass,
        stateClass,
        className
      )}
      disabled={disabled || loading}
      aria-busy={loading}
      {...props}
    >
      {/* {loading && (
        <svg
          className="w-4 h-4 mr-2 text-white animate-spin"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"
          />
        </svg>
      )} */}
      <span
        className={twMerge(
          "inline-flex items-center gap-2",
          loading && "opacity-70"
        )}
      >
        {children}
      </span>
    </button>
  );
};

export default Button;
