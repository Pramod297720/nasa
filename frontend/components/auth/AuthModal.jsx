"use client";

import "@ant-design/v5-patch-for-react-19";
import React, { useState, useEffect } from "react";
import { Modal } from "antd";
import LoginFormContent from "./modals/LoginFormContent";
import RegisterFormContent from "./modals/RegisterFormContent";
import ForgotPasswordFormContent from "./modals/ForgotPasswordFormContent";
import ResendVerificationFormContent from "./modals/ResendVerificationFormContent";

const AuthModal = ({ isOpen, onClose, initialView = "login", email }) => {
  const [currentView, setCurrentView] = useState(initialView);
  const [userEmail, setUserEmail] = useState(email);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // This is intentional to prevent SSR hydration mismatch with Modal component
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  // The modal component stays mounted between openings. Reset its local view
  // from the caller's requested initial view every time it is opened.
  useEffect(() => {
    if (isOpen) {
      setCurrentView(initialView);
      setUserEmail(email);
    }
  }, [isOpen, initialView, email]);

  const handleSwitchToLogin = () => {
    setCurrentView("login");
  };

  const handleSwitchToRegister = () => {
    setCurrentView("register");
  };

  const handleSwitchToForgotPassword = () => {
    setCurrentView("forgotPassword");
  };

  const handleSwitchToResendVerification = (email) => {
    setUserEmail(email);
    setCurrentView("resendVerification");
  };

  const renderContent = () => {
    switch (currentView) {
      case "login":
        return (
          <LoginFormContent
            onSwitchToRegister={handleSwitchToRegister}
            onSwitchToForgotPassword={handleSwitchToForgotPassword}
            onSwitchToResendVerification={handleSwitchToResendVerification}
            onClose={onClose}
          />
        );
      case "register":
        return (
          <RegisterFormContent
            onSwitchToLogin={handleSwitchToLogin}
            onClose={onClose}
          />
        );
      case "forgotPassword":
        return (
          <ForgotPasswordFormContent
            onSwitchToLogin={handleSwitchToLogin}
            onSwitchToRegister={handleSwitchToRegister}
            onClose={onClose}
          />
        );
      case "resendVerification":
        return (
          <ResendVerificationFormContent
            email={userEmail}
            onSwitchToLogin={handleSwitchToLogin}
            onClose={onClose}
          />
        );
      default:
        return (
          <LoginFormContent
            onSwitchToRegister={handleSwitchToRegister}
            onSwitchToForgotPassword={handleSwitchToForgotPassword}
            onSwitchToResendVerification={handleSwitchToResendVerification}
            onClose={onClose}
          />
        );
    }
  };

  // Don't render on server to prevent hydration mismatch
  if (!mounted) {
    return null;
  }

  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      destroyOnHidden
      footer={null}
      width={444}
      centered
    >
      <div className="p-2 pt-4">{renderContent()}</div>
    </Modal>
  );
};

export default AuthModal;
