import React from "react";
import emailSentAnimationData from "@/assets/lottie/email-sent-animation.json";
import Lottie from "lottie-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "@tanstack/react-router";

const EmailSentPage = () => {
  const navigate = useNavigate();
  return (
    <div className="w-full min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white px-8 py-6 rounded-lg shadow-lg max-w-md w-full min-w-[350px] h-[450px] flex flex-col items-center gap-4 text-center">
        <Lottie
          animationData={emailSentAnimationData}
          loop
          className="w-56 h-56"
        />
        <h1 className="text-xl font-bold text-gray-700 ">Check your email</h1>
        <p className="text-gray-600">
          We have sent you instructions on how to reset your password.
        </p>
        <Button
          className="w-full bg-blue-700 text-white hover:bg-blue-800 "
          onClick={() => {
            navigate({ to: "/login", replace: true });
          }}
        >
          Go To Login
        </Button>
      </div>
    </div>
  );
};

export default EmailSentPage;
