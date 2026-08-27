// hooks/useVendorVerificationStatus.ts
import { useAuth } from "@/auth/useAuth";
import { useMemo } from "react";

export function useVendorVerificationStatus(loggedInUser) {
  const auth = useAuth();
  const user = loggedInUser || auth?.loggedInUser;

  const isVendorEmailVerified = useMemo(
    () => !!user?.vendor?.verifiedDate,
    [user]
  );

  const isVendorDocumentVerified = useMemo(() => {
    return (
      Array.isArray(user?.vendor?.documents) &&
      user.vendor.documents.some((doc) => doc?.verified)
    );
  }, [user]);

  const isVendorProfileComplete = useMemo(() => {
    return user?.vendor?.vendorProfileCompleted;
  }, [user]);

  console.log(
    "XCV",
    isVendorDocumentVerified,
    isVendorEmailVerified,
    isVendorProfileComplete
  );

  return {
    isVendorEmailVerified,
    isVendorDocumentVerified,
    isVendorProfileComplete,
  };
}
