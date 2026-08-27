import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import authService from "@/auth/authService";
import { toast } from "react-toastify";
import { useNavigate, Link } from "@tanstack/react-router";
import usePasswordResetCountdown from "@/hooks/usePasswordResetCountdown";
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
import EmailVerificationModal from "./EmailVerificationModal";

const formSchema = z.object({
  email: z
    .string()
    .nonempty({ message: "Email is required" })
    .email({ message: "Invalid email address." })
    .min(3, "Email must be at least 3 characters")
    .max(255, "Email must be at most 255 characters"),
});

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [openEmailVerificationModal, setOpenEmailVerificationModal] =
    useState(false);

  const { timeLeft, startCountdown, handleSuccess, handleError } =
    usePasswordResetCountdown();

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
    },
  });

  const {
    handleSubmit,
    control,
    formState: { errors },
  } = form;

  const mutation = useMutation({
    mutationFn: async (data) => {
      const response = await authService.requestPasswordReset(data.email);
      return response;
    },
    onSuccess: (data) => {
      handleSuccess(data);
      navigate({ to: "/email-sent" });
    },
    onError: (error) => {
      if (error?.response?.data?.error?.code === "EMAIL_NOT_VERIFIED") {
        setOpenEmailVerificationModal(true);
        return;
      }
      if (error?.response?.data?.error?.code === "RESET_TOO_SOON") {
        toast.error(
          "You can only request a password reset once every 5 minutes.",
        );
        return;
      }
      handleError(error);
    },
  });

  const onSubmit = (data) => {
    mutation.mutate(data);
  };

  return (
    <>
      <h1 className="text-2xl font-bold text-center mb-4">Forgot Password</h1>
      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)} className="p-2 space-y-2">
          <div className="flex flex-col space-y-1">
            <FormField
              control={control}
              name="email"
              render={({ field }) => (
                <FormItem className="min-w-[250px]">
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="john.doe@gmail.com" {...field} />
                  </FormControl>
                  <div className="min-h-[1.25rem]">
                    <FormMessage />
                  </div>
                </FormItem>
              )}
            />
          </div>
          <div>
            <Button
              type="submit"
              className="w-full mt-2"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Sending..." : "Send Reset Link"}
            </Button>
          </div>
        </form>
      </Form>
      <div className="text-center mt-2">
        <p className="text-sm text-gray-500">
          {timeLeft > 0
            ? `You can request a new email in ${timeLeft} seconds.`
            : `If you haven't received the email, you can request it again.`}
        </p>
        <p className="text-sm text-gray-500 mt-1">
          Remembered Password?{" "}
          <Link to="/login" className="text-blue-600 hover:underline">
            Login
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

export default ForgotPasswordPage;
