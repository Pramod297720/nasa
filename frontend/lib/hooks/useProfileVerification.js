import { useAuth } from "@/components/auth/useAuth";
import { useMemo } from "react";

export function useProfileVerification(loggedInUser) {
  const auth = useAuth();
  const user = loggedInUser || auth?.loggedInUser;

  // Check if address is completed
  const hasAddress = useMemo(() => {
    return user?.addresses && user.addresses.length > 0;
  }, [user]);

  // Check if phone number is provided
  const hasPhone = useMemo(() => {
    return !!user?.phone;
  }, [user]);

  // Check if profile is complete
  const isProfileComplete = useMemo(() => {
    return hasAddress && hasPhone;
  }, [hasAddress, hasPhone]);

  // Get missing fields for profile completion
  const missingFields = useMemo(() => {
    const fields = [];
    if (!hasPhone) fields.push("phone number");
    if (!hasAddress) fields.push("shipping address");
    return fields;
  }, [hasPhone, hasAddress]);

  return {
    hasAddress,
    hasPhone,
    isProfileComplete,
    missingFields,
  };
}
