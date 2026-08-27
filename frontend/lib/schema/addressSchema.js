import { z } from "zod";

const areaMax = 120;
const landmarkMax = 200;
const postalCodeMax = 20;

export const addressFormSchema = z.object({
  _id: z.string().optional(),
  type: z.string().trim().min(1, "Address type is required").max(40),
  fullName: z.string().trim().max(120).optional(),
  phone: z.string().regex(/^\d{10}$/, "Phone must be a valid 10-digit number").optional().or(z.literal("")),
  province: z.string().min(1, "Province is required"),
  district: z.string().min(1, "District is required"),
  municipality: z.string().min(1, "Municipality is required"),
  postalCode: z.string().max(postalCodeMax).optional(),
  area: z.string().trim().min(1, "Area is required").max(areaMax),
  landmark: z.string().trim().min(1, "Landmark is required").max(landmarkMax),
});

// Map frontend field names to backend field names
export const mapAddressToBackend = (frontendAddress) => {
  const getLocationId = (location) => {
    if (typeof location !== "object" || !location) return location;
    return location.id || location._id || location.value || "";
  };

  return {
    ...(frontendAddress._id ? { _id: frontendAddress._id } : {}),
    type: frontendAddress.type,
    ...(frontendAddress.fullName ? { fullName: frontendAddress.fullName } : {}),
    ...(frontendAddress.phone ? { phone: frontendAddress.phone } : {}),
    province: getLocationId(frontendAddress.province),
    district: getLocationId(frontendAddress.district),
    municipality: getLocationId(frontendAddress.municipality),
    postalCode: frontendAddress.postalCode,
    area: frontendAddress.area,
    landmark: frontendAddress.landmark,
  };
};

export const getEmptyAddress = (type = "home") => ({
  type,
  fullName: "",
  phone: "",
  province: "",
  district: "",
  municipality: "",
  postalCode: "",
  area: "",
  landmark: "",
});
