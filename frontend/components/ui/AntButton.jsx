import React from "react";
import { Button as AntdButton } from "antd";

const AntButton = ({
  children,
  type = "default",
  intent,
  size = "middle",
  className = "",
  loading = false,
  disabled = false,
  onClick,
  htmlType,
  ...props
}) => {
  // Map intent to Ant Design type
  const buttonType = intent === "primary" ? "primary" : type;

  return (
    <AntdButton
      type={buttonType}
      size={size}
      loading={loading}
      disabled={disabled}
      onClick={onClick}
      htmlType={htmlType}
      className={`${className}`}
      {...props}
    >
      {children}
    </AntdButton>
  );
};

export default AntButton;
