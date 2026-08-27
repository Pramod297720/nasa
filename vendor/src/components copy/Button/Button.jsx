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
