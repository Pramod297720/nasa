"use client";
import React, { useState, useEffect, useMemo } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import cartService from "@/lib/services/cartService";
import orderService from "@/lib/services/orderService";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FaExclamationTriangle,
  FaArrowLeft,
  FaCheckCircle,
  FaClock,
  FaTruck,
  FaHome,
  FaBriefcase,
  FaFileInvoice,
  FaPlus,
  FaPen,
  FaBox,
  FaCreditCard,
  FaMapMarkerAlt,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/useAuth";
import {
  getAllProvinces,
  getDistrictsByProvince,
  getMunicipalitiesByDistrict,
} from "@/lib/services/addressService";
import ProductDetailHeader from "@/components/product/ProductDetailHeader";
import Footer from "@/components/layout/Footer";
import VendorWiseTable from "@/components/VendorWiseTable";
import SkeletonBlock from "@/components/ui/LoadingSkeleton";

const TYPE_ICON = {
  home: FaHome,
  office: FaBriefcase,
  billing: FaFileInvoice,
};

const EMPTY_ADDRESS = {
  type: "home",
  fullName: "",
  phone1: "",
  phone2: "",
  province: "",
  district: "",
  municipality: "",
  area: "",
  landmark: "",
  postalCode: "",
};

const typeLabel = (type) =>
  type ? type.charAt(0).toUpperCase() + type.slice(1) : "Address";

const locationName = (list, id) =>
  list.find((item) => (item?._id || item?.id) === id)?.name || "";

// A saved profile address and the in-progress shipping address are "the same"
// if their location + area line up, regardless of contact details on top.
const isSameAddress = (a, b) =>
  !!a &&
  !!b &&
  a.province === b.province &&
  a.district === b.district &&
  a.municipality === b.municipality &&
  a.area === b.area;

function AddressSelector({
  addresses = [],
  value,
  onChange,
  onRequestAddNew,
  provinces = [],
  districts = [],
  municipalities = [],
  isLoadingDistricts = false,
  isLoadingMunicipalities = false,
  disabled = false,
}) {
  const { user: loggedInUser } = useAuth();
  const hasValue = !!value?.province;
  const [mode, setMode] = useState(
    hasValue ? "summary" : addresses.length ? "list" : "form",
  );
  const [touched, setTouched] = useState({});

  const selectedSavedAddress = useMemo(
    () => addresses.find((addr) => isSameAddress(addr, value)) || null,
    [addresses, value],
  );

  const update = (patch) => {
    onChange({ ...EMPTY_ADDRESS, ...value, ...patch });
  };

  const selectSavedAddress = (addr) => {
    update({
      type: addr.type || "home",
      fullName: addr.fullName || "",
      phone1: addr.phone1 || addr.phone || "",
      phone2: addr.phone2 || "",
      province: addr.province || "",
      district: addr.district || "",
      municipality: addr.municipality || "",
      area: addr.area || "",
      landmark: addr.landmark || "",
      postalCode: addr.postalCode || "",
    });
    setMode("summary");
  };
  const startNewAddress = () => {
    const newAddress = {
      ...EMPTY_ADDRESS,
      fullName: loggedInUser?.name ?? "",
      phone1: loggedInUser?.phone ?? "",
      phone2: "",
    };

    onChange(newAddress);
    setTouched({});
    setMode("form");
  };

  useEffect(() => {
    if (!loggedInUser) return;
    if (!value) return;

    if (!value.fullName || !value.phone1) {
      onChange({
        ...value,
        fullName: value.fullName || loggedInUser.name,
        phone1: value.phone1 || loggedInUser.phone,
      });
    }
  }, [loggedInUser, value, onChange]);
  const errors = useMemo(() => {
    const v = {
      ...EMPTY_ADDRESS,
      ...value,
    };

    if (!v.fullName) {
      v.fullName = loggedInUser?.name ?? "";
    }

    if (!v.phone1) {
      v.phone1 = loggedInUser?.phone ?? "";
    }
    const errs = {};
    if (!v.fullName?.trim()) errs.fullName = "Receiver name is required";
    if (!PHONE_REGEX.test(v.phone1 || ""))
      errs.phone1 = "Enter a valid 10-digit phone number";
    if (v.phone2 && !PHONE_REGEX.test(v.phone2))
      errs.phone2 = "Enter a valid 10-digit phone number";
    if (!v.province) errs.province = "Province is required";
    if (!v.district) errs.district = "District is required";
    if (!v.municipality) errs.municipality = "Municipality is required";
    if (!v.area?.trim()) errs.area = "Area is required";
    if (!v.landmark?.trim()) errs.landmark = "Landmark is required";
    return errs;
  }, [value]);

  const markTouched = (field) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  const isFormValid = Object.keys(errors).length === 0;

  const handleDone = () => {
    setTouched(
      Object.fromEntries(Object.keys(EMPTY_ADDRESS).map((k) => [k, true])),
    );
    if (!isFormValid) return;
    setMode("summary");
  };

  const inputClass = (field) =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 ${
      touched[field] && errors[field]
        ? "border-red-300 focus:border-red-400"
        : "border-gray-300 focus:border-blue-400"
    }`;

  const FieldError = ({ field }) =>
    touched[field] && errors[field] ? (
      <p className="mt-1 text-xs text-red-600">{errors[field]}</p>
    ) : null;

  // ---------- List of saved addresses ----------
  if (mode === "list") {
    return (
      <div className="space-y-3">
        {addresses.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {addresses.map((addr) => {
              const Icon = TYPE_ICON[addr.type] || FaMapMarkerAlt;
              const selected = isSameAddress(addr, value);
              return (
                <button
                  type="button"
                  key={addr.id || addr._id}
                  disabled={disabled}
                  onClick={() => selectSavedAddress(addr)}
                  className={`text-left p-3 border rounded-lg transition-all disabled:opacity-50 ${
                    selected
                      ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                      : "border-gray-300 bg-white hover:border-blue-400 hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="flex items-center gap-1.5 font-medium text-gray-900 text-sm">
                      <Icon size={12} className="text-gray-500" />
                      {typeLabel(addr.type)}
                    </span>
                    {addr.isDefault && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-800">{addr.fullName}</p>
                  <p className="text-xs text-gray-500">
                    {[addr.phone1 || addr.phone, addr.phone2]
                      .filter(Boolean)
                      .join(" / ")}
                  </p>
                  <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                    {[
                      addr.area,
                      locationName(municipalities, addr.municipality),
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-500">No saved addresses yet.</p>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            disabled={disabled}
            onClick={startNewAddress}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
          >
            <FaPen size={11} /> Use a different address
          </button>
          {onRequestAddNew && (
            <button
              type="button"
              disabled={disabled}
              onClick={onRequestAddNew}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
            >
              <FaPlus size={11} /> Save a new address to profile
            </button>
          )}
        </div>
      </div>
    );
  }

  // ---------- Summary of the currently selected address ----------
  if (mode === "summary" && hasValue) {
    const v = value;
    return (
      <div className="p-3 border border-gray-200 rounded-lg bg-gray-50">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500 uppercase tracking-wider">
              {typeLabel(v.type)}
              {selectedSavedAddress?.isDefault && (
                <span className="flex items-center gap-1 text-blue-700">
                  <FaCheckCircle size={10} /> Default
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-gray-900 mt-0.5">
              {v.fullName}
            </p>
            <p className="text-xs text-gray-600">
              {[v.phone1, v.phone2].filter(Boolean).join(" / ")}
            </p>
            <p className="text-sm text-gray-800 mt-1">
              {[
                v.area,
                locationName(municipalities, v.municipality),
                locationName(districts, v.district),
                locationName(provinces, v.province),
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            {v.landmark && (
              <p className="text-xs text-gray-500 mt-0.5">
                Landmark: {v.landmark}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setMode("form")}
            className="shrink-0 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
          >
            <FaPen size={11} /> Edit
          </button>
        </div>

        {addresses.length > 0 && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setMode("list")}
            className="mt-2 text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
          >
            CHANGE
          </button>
        )}
      </div>
    );
  }

  // ---------- Editable form ----------
  const v = { ...EMPTY_ADDRESS, ...value };
  return (
    <div className="space-y-4">
      {addresses.length > 0 && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setMode(hasValue ? "summary" : "list")}
          className="text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
        >
          ← Back to saved addresses
        </button>
      )}

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Address type
        </label>
        <select
          disabled={disabled}
          value={v.type}
          onChange={(e) => update({ type: e.target.value })}
          className={inputClass("type")}
        >
          <option value="home">Home</option>
          <option value="office">Office</option>
          <option value="billing">Billing</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Receiver full name
          </label>
          <input
            disabled={disabled}
            value={v.fullName}
            onChange={(e) => update({ fullName: e.target.value })}
            onBlur={() => markTouched("fullName")}
            placeholder="Full name"
            className={inputClass("fullName")}
          />
          <FieldError field="fullName" />
        </div>
        <div />
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Phone 1
          </label>
          <input
            disabled={disabled}
            value={v.phone1}
            onChange={(e) =>
              update({ phone1: e.target.value.replace(/\D/g, "").slice(0, 10) })
            }
            onBlur={() => markTouched("phone1")}
            placeholder="98XXXXXXXX"
            inputMode="numeric"
            className={inputClass("phone1")}
          />
          <FieldError field="phone1" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Phone 2 <span className="text-gray-400">(optional)</span>
          </label>
          <input
            disabled={disabled}
            value={v.phone2}
            onChange={(e) =>
              update({ phone2: e.target.value.replace(/\D/g, "").slice(0, 10) })
            }
            onBlur={() => markTouched("phone2")}
            placeholder="98XXXXXXXX"
            inputMode="numeric"
            className={inputClass("phone2")}
          />
          <FieldError field="phone2" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Province
          </label>
          <select
            disabled={disabled}
            value={v.province}
            onChange={(e) =>
              update({
                province: e.target.value,
                district: "",
                municipality: "",
              })
            }
            onBlur={() => markTouched("province")}
            className={inputClass("province")}
          >
            <option value="">Select province</option>
            {provinces.map((p) => (
              <option key={p._id || p.id} value={p._id || p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <FieldError field="province" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            District
          </label>
          <select
            disabled={disabled || !v.province || isLoadingDistricts}
            value={v.district}
            onChange={(e) =>
              update({ district: e.target.value, municipality: "" })
            }
            onBlur={() => markTouched("district")}
            className={inputClass("district")}
          >
            <option value="">
              {isLoadingDistricts ? "Loading..." : "Select district"}
            </option>
            {districts.map((d) => (
              <option key={d._id || d.id} value={d._id || d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <FieldError field="district" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Municipality
          </label>
          <select
            disabled={disabled || !v.district || isLoadingMunicipalities}
            value={v.municipality}
            onChange={(e) => update({ municipality: e.target.value })}
            onBlur={() => markTouched("municipality")}
            className={inputClass("municipality")}
          >
            <option value="">
              {isLoadingMunicipalities ? "Loading..." : "Select municipality"}
            </option>
            {municipalities.map((m) => (
              <option key={m._id || m.id} value={m._id || m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <FieldError field="municipality" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Area
          </label>
          <input
            disabled={disabled}
            value={v.area}
            onChange={(e) => update({ area: e.target.value })}
            onBlur={() => markTouched("area")}
            placeholder="Tole / street / area"
            className={inputClass("area")}
          />
          <FieldError field="area" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Landmark
          </label>
          <input
            disabled={disabled}
            value={v.landmark}
            onChange={(e) => update({ landmark: e.target.value })}
            onBlur={() => markTouched("landmark")}
            placeholder="Nearby landmark"
            className={inputClass("landmark")}
          />
          <FieldError field="landmark" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Postal code <span className="text-gray-400">(optional)</span>
          </label>
          <input
            disabled={disabled}
            value={v.postalCode}
            onChange={(e) => update({ postalCode: e.target.value })}
            className={inputClass("postalCode")}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        {hasValue && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setMode("summary")}
            className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={handleDone}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Use this address
        </button>
      </div>
    </div>
  );
}
// Profile addresses use the *Id field names in the current backend schema.
// Normalize them once so checkout can also handle older/populated responses.
const getLocationId = (location) =>
  typeof location === "object"
    ? location?._id || location?.id || ""
    : location || "";
const getAddressId = (address) => address?.id || address?._id || "";

const normalizeSavedAddress = (address) => {
  const province = address?.provinceId ?? address?.province;
  const district = address?.districtId ?? address?.district;
  const municipality =
    address?.municipalityId ?? address?.municipality ?? address?.municipality;

  return {
    ...address,
    province: getLocationId(province),
    district: getLocationId(district),
    municipality: getLocationId(municipality),
    // Older/profile records may only have a single `phone`. Treat it as
    // phone1 so AddressSelector and the rest of checkout have one shape.
    phone1: address?.phone1 || address?.phone || "",
    phone2: address?.phone2 || "",
  };
};

const PHONE_REGEX = /^\d{10}$/;

const getCartProductId = (item) => item?.product?.id || item?.product?._id || "";
const getCartVariantId = (item) => item?.variant?.id || item?.variant?._id || item?.variant || "";
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const submitPaymentRedirect = (data) => {
  if (typeof data === "string" && data.includes("<form")) {
    const container = document.createElement("div");
    container.innerHTML = data;
    container.style.display = "none";
    document.body.appendChild(container);
    const form = container.querySelector("form");
    if (form) {
      form.submit();
      return true;
    }
  }

  if (data?.redirectUrl) {
    window.location.href = data.redirectUrl;
    return true;
  }

  return false;
};

const getCreatedOrderId = (order) =>
  order?.orderId || order?.id || order?._id || order?.data?.orderId || "";

const CheckoutSkeleton = () => (
  <>
    <ProductDetailHeader />
    <div className="mx-auto max-w-full bg-white px-4 py-6 text-gray-800 sm:px-6">
      <div className="mb-6">
        <SkeletonBlock className="h-5 w-28" />
      </div>
      <SkeletonBlock className="mb-6 h-8 w-40" />
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="space-y-4 lg:w-[70%]">
          {[0, 1, 2].map((item) => (
            <div key={item} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex gap-4">
                <SkeletonBlock className="h-20 w-20 shrink-0" />
                <div className="min-w-0 flex-1 space-y-3">
                  <SkeletonBlock className="h-4 w-3/4" />
                  <SkeletonBlock className="h-3 w-1/2" />
                  <SkeletonBlock className="h-3 w-1/3" />
                </div>
                <SkeletonBlock className="hidden h-5 w-20 sm:block" />
              </div>
            </div>
          ))}
        </div>
        <div className="lg:w-[30%]">
          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <SkeletonBlock className="mb-5 h-6 w-36" />
            <div className="space-y-4">
              <SkeletonBlock className="h-20 w-full" />
              <SkeletonBlock className="h-24 w-full" />
              <SkeletonBlock className="h-32 w-full" />
              <SkeletonBlock className="h-12 w-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
    <Footer />
  </>
);

const resolveLocationId = (list = [], value = "") => {
  if (!value) return "";
  if (typeof value === "object") return value._id || value.id || "";
  if (OBJECT_ID_REGEX.test(String(value))) return value;

  const normalized = String(value).trim().toLowerCase();
  return (
    list.find((item) =>
      String(item.name || "").trim().toLowerCase() === normalized ||
      String(item.id || item._id || "") === String(value),
    )?._id ||
    list.find((item) =>
      String(item.name || "").trim().toLowerCase() === normalized ||
      String(item.id || item._id || "") === String(value),
    )?.id ||
    value
  );
};

const getBuyNowItem = () => {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem("buyNowItem") || "null");
    if (!parsed?.productId) return null;
    return {
      productId: parsed.productId,
      variantId: parsed.variantId || null,
      quantity: Number(parsed.quantity || 1),
    };
  } catch {
    return null;
  }
};

// Shipping form schema
const shippingFormSchema = z.object({
  shippingAddress: z.object({
    type: z.string().min(1, "Address type is required").max(40),
    fullName: z.string().min(1, "Receiver name is required"),
    phone1: z
      .string()
      .regex(PHONE_REGEX, "Enter a valid 10-digit phone number"),
    phone2: z
      .string()
      .optional()
      .refine((val) => !val || PHONE_REGEX.test(val), {
        message: "Enter a valid 10-digit phone number",
      }),
    province: z.string().min(1, "Province is required"),
    district: z.string().min(1, "District is required"),
    municipality: z.string().min(1, "Municipality is required"),
    area: z.string().min(1, "Area is required"),
    landmark: z.string().min(1, "Landmark is required"),
    postalCode: z.string().optional(),
  }),
});

const OrderPage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user: loggedInUser } = useAuth();
  const savedAddresses = useMemo(
    () => (loggedInUser?.addresses || []).map(normalizeSavedAddress),
    [loggedInUser?.addresses],
  );

  const [selectedPayment, setSelectedPayment] = useState(null);
  const [invalidItems, setInvalidItems] = useState([]);
  const [isValidating, setIsValidating] = useState(true);
  const [isRedirectingToPayment, setIsRedirectingToPayment] = useState(false);
  const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState("");
  const [buyNowItem] = useState(getBuyNowItem);

  useEffect(() => {
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + 3);
    setEstimatedDeliveryDate(
      deliveryDate.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
      }),
    );
  }, []);

  // Get default address from user profile
  const defaultAddress =
    savedAddresses.find((addr) => addr.isDefault) || savedAddresses[0];

  // Initialize form with react-hook-form
  const form = useForm({
    resolver: zodResolver(shippingFormSchema),
    defaultValues: {
      shippingAddress: defaultAddress
        ? {
            type: defaultAddress.type || "home",
            fullName: defaultAddress.fullName || "",
            phone1: defaultAddress.phone1 || "",
            phone2: defaultAddress.phone2 || "",
            province:
              typeof defaultAddress.province === "object"
                ? defaultAddress.province._id
                : defaultAddress.province || "",
            district:
              typeof defaultAddress.district === "object"
                ? defaultAddress.district._id
                : defaultAddress.district || "",
            municipality:
              typeof defaultAddress.municipality === "object"
                ? defaultAddress.municipality._id
                : defaultAddress.municipality || "",
            area: defaultAddress.area || "",
            landmark: defaultAddress.landmark || "",
            postalCode: defaultAddress.postalCode || "",
          }
        : {
            type: "home",
            fullName: "",
            phone1: "",
            phone2: "",
            province: "",
            district: "",
            municipality: "",
            area: "",
            landmark: "",
            postalCode: "",
          },
    },
  });

  const { handleSubmit, setValue, watch } = form;

  // Fetch cart items
  const {
    data: rawCartItems = [],
    isLoading,
    error: cartError,
  } = useQuery({
    queryKey: ["cart"],
    queryFn: cartService.getCart,
    select: (data) =>
      Array.isArray(data) ? data.filter((item) => getCartProductId(item)) : [],
  });

  const cartItems = useMemo(() => {
    if (!buyNowItem) return rawCartItems;
    return rawCartItems
      .filter((item) =>
        getCartProductId(item) === buyNowItem.productId &&
        (getCartVariantId(item) || "") === (buyNowItem.variantId || ""),
      )
      .map((item) => ({
        ...item,
        quantity: Math.min(Number(item.quantity || 1), buyNowItem.quantity),
      }));
  }, [buyNowItem, rawCartItems]);

  const scopedOrderItems = useMemo(
    () =>
      buyNowItem
        ? [{
            productId: buyNowItem.productId,
            variantId: buyNowItem.variantId,
            quantity: buyNowItem.quantity,
          }]
        : undefined,
    [buyNowItem],
  );

  // Validate cart on page load
  useEffect(() => {
    const validateCartItems = async () => {
      if (cartItems.length === 0) return;

      setIsValidating(true);
      try {
        const validationResult = await cartService.validateCart();
        if (validationResult?.invalidItems?.length > 0) {
          const visibleInvalidItems = validationResult.invalidItems.filter((invalid) =>
            cartItems.some((item) =>
              invalid.productId === getCartProductId(item) &&
              (invalid.variantId || "") === (getCartVariantId(item) || ""),
            ),
          );
          setInvalidItems(visibleInvalidItems);
          if (visibleInvalidItems.length > 0) {
            toast.error("Some items in your cart are no longer available");
          }
        } else {
          setInvalidItems([]);
        }
      } catch (error) {
        console.error("Cart validation failed:", error);
      } finally {
        setIsValidating(false);
      }
    };

    if (!isLoading && cartItems.length > 0) {
      validateCartItems();
    } else if (!isLoading) {
      setIsValidating(false);
    }
  }, [cartItems, isLoading]);

  const shippingAddress = watch("shippingAddress");

  const { data: provinces = [] } = useQuery({
    queryKey: ["address-provinces"],
    queryFn: getAllProvinces,
  });

  const resolvedProvinceId = resolveLocationId(provinces, shippingAddress?.province);

  const { data: districts = [], isLoading: isLoadingDistricts } = useQuery({
    queryKey: ["address-districts", resolvedProvinceId],
    queryFn: () => getDistrictsByProvince(resolvedProvinceId),
    enabled: !!resolvedProvinceId,
  });

  const resolvedDistrictId = resolveLocationId(districts, shippingAddress?.district);

  const { data: municipalities = [], isLoading: isLoadingMunicipalities } =
    useQuery({
      queryKey: [
        "address-municipalities",
        resolvedProvinceId,
        resolvedDistrictId,
      ],
      queryFn: () =>
        getMunicipalitiesByDistrict(
          resolvedProvinceId,
          resolvedDistrictId,
        ),
      enabled: !!resolvedProvinceId && !!resolvedDistrictId,
    });

  const resolvedMunicipalityId = resolveLocationId(municipalities, shippingAddress?.municipality);

  useEffect(() => {
    if (resolvedProvinceId && resolvedProvinceId !== shippingAddress?.province) {
      setValue("shippingAddress.province", resolvedProvinceId, { shouldValidate: true });
    }
    if (resolvedDistrictId && resolvedDistrictId !== shippingAddress?.district) {
      setValue("shippingAddress.district", resolvedDistrictId, { shouldValidate: true });
    }
    if (resolvedMunicipalityId && resolvedMunicipalityId !== shippingAddress?.municipality) {
      setValue("shippingAddress.municipality", resolvedMunicipalityId, { shouldValidate: true });
    }
  }, [
    resolvedProvinceId,
    resolvedDistrictId,
    resolvedMunicipalityId,
    shippingAddress?.province,
    shippingAddress?.district,
    shippingAddress?.municipality,
    setValue,
  ]);

  // Shipping calculation query
  const {
    data: { vendorWiseCharge, totalShippingCharge, destinationBranch } = {},
    isLoading: isCalculatingShipping,
    error: shippingError,
  } = useQuery({
    queryKey: [
      "shipping-calculation",
      resolvedProvinceId,
      resolvedDistrictId,
      resolvedMunicipalityId,
      shippingAddress?.area,
      shippingAddress?.landmark,
      cartItems.length,
      scopedOrderItems,
    ],
    queryFn: async () => {
      const addressForCalc = {
        ...shippingAddress,
        province: resolvedProvinceId,
        district: resolvedDistrictId,
        municipality: resolvedMunicipalityId,
        items: scopedOrderItems,
      };
      const response =
        await orderService.calculateShippingCharges(addressForCalc);
      return response.data;
    },
    enabled:
      !!resolvedProvinceId &&
      !!resolvedDistrictId &&
      !!resolvedMunicipalityId &&
      !!shippingAddress?.area &&
      !!shippingAddress?.landmark?.trim() &&
      cartItems.length > 0,
    staleTime: 1000 * 60 * 2, // Cache for 2 minutes
    retry: false,
    onSuccess: (data) => {
      return data;
    },
    onError: (error) => {
      console.error("Failed to calculate shipping:", error);
      toast.error(
        error?.response?.data?.message ||
          "Failed to calculate shipping charges. Please check your address details.",
      );
      return { vendorWiseCharge: {}, totalShippingCharge: 0 };
    },
  });

  const hasShippingQuote =
    typeof totalShippingCharge === "number" &&
    Number.isFinite(totalShippingCharge);
  const shippingErrorMessage =
    shippingError?.response?.data?.message ||
    shippingError?.message ||
    "NCM delivery price is currently unavailable";

  useEffect(() => {
    if (shippingError) {
      toast.error(shippingErrorMessage);
    }
  }, [shippingError, shippingErrorMessage]);

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async (orderData) => {
      const response = await orderService.createOrder(orderData);
      return response.data;
    },
    onSuccess: async (data) => {
      toast.success("Order placed successfully!");
      const createdOrderId = getCreatedOrderId(data);
      if (!createdOrderId) {
        toast.error("Order was created, but the payment link could not be prepared.");
        queryClient.invalidateQueries({ queryKey: ["cart"] });
        router.replace("/profile/orders");
        return;
      }
      if (buyNowItem && typeof window !== "undefined") {
        window.sessionStorage.removeItem("buyNowItem");
      }

      if (selectedPayment === "connect_ips") {
        setIsRedirectingToPayment(true);
        try {
          const paymentResponse = await orderService.createPayment(createdOrderId);
          const redirected = submitPaymentRedirect(paymentResponse);
          if (!redirected) {
            toast.error("Unable to redirect to ConnectIPS. Please try again from your order.");
            router.replace(`/order/${createdOrderId}`);
          }
        } catch (paymentError) {
          toast.error(
            paymentError?.response?.data?.message ||
              "Failed to initiate ConnectIPS payment",
          );
          router.replace(`/order/${createdOrderId}`);
        } finally {
          queryClient.invalidateQueries({ queryKey: ["cart"] });
        }
        return;
      }

      router.replace(`/order/${createdOrderId}`);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "Failed to place order");
    },
  });

  // Status badge component
  const StatusBadge = ({ status }) => {
    const statusConfig = {
      // Order status
      pending: { color: "bg-yellow-100 text-yellow-800", icon: FaClock },
      awaiting_payment: {
        color: "bg-orange-100 text-orange-800",
        icon: FaCreditCard,
      },
      confirmed: { color: "bg-blue-100 text-blue-800", icon: FaCheckCircle },
      processing: { color: "bg-purple-100 text-purple-800", icon: FaBox },
      shipped: { color: "bg-indigo-100 text-indigo-800", icon: FaTruck },
      delivered: { color: "bg-green-100 text-green-800", icon: FaCheckCircle },
      cancelled: {
        color: "bg-red-100 text-red-800",
        icon: FaExclamationTriangle,
      },
      // Payment status
      initiated: { color: "bg-gray-100 text-gray-800", icon: FaClock },
      paid: { color: "bg-green-100 text-green-800", icon: FaCheckCircle },
      failed: { color: "bg-red-100 text-red-800", icon: FaExclamationTriangle },
      refunded: { color: "bg-purple-100 text-purple-800", icon: FaCreditCard },
    };

    const config = statusConfig[status] || {
      color: "bg-gray-100 text-gray-800",
      icon: FaClock,
    };
    const Icon = config.icon;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.color}`}
      >
        <Icon size={12} />
        {status?.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
      </span>
    );
  };

  // Check if an item is invalid
  const isItemInvalid = (item) => {
    return invalidItems.some(
      (invalid) =>
        invalid.productId === item.product.id &&
        (item.variant?.id
          ? invalid.variantId === item.variant.id
          : !invalid.variantId),
    );
  };

  // Get invalid item reason
  const getInvalidReason = (item) => {
    const invalidItem = invalidItems.find(
      (invalid) =>
        invalid.productId === item.product.id &&
        (item.variant?.id
          ? invalid.variantId === item.variant.id
          : !invalid.variantId),
    );
    return invalidItem?.reason || "Item unavailable";
  };

  // Calculate total
  const totalAmount = cartItems.reduce((sum, item) => {
    const price = Number(item?.priceAtAddition) || 0;
    const quantity = Number(item?.quantity) || 0;
    return sum + price * quantity;
  }, 0);

  // Validate form
  const isFormValid = () => {
    const formValues = form.getValues();
    return (
      formValues.shippingAddress?.fullName &&
      PHONE_REGEX.test(formValues.shippingAddress?.phone1 || "") &&
      formValues.shippingAddress?.province &&
      formValues.shippingAddress?.district &&
      formValues.shippingAddress?.municipality &&
      hasShippingQuote &&
      selectedPayment
    );
  };

  // Handle order submission
  const handlePlaceOrder = async (data) => {
    if (!isFormValid()) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (invalidItems.length > 0) {
      toast.error("Please go back and remove invalid items from your cart");
      return;
    }

    if (!hasShippingQuote) {
      toast.error("A valid NCM delivery price is required before ordering");
      return;
    }

    // Make sure the province/district/municipality picked actually resolved
    // to real records before we submit (guards against a stale/mid-fetch id).
    const isLocationResolved =
      provinces.some(
        (p) => (p._id || p.id) === resolvedProvinceId,
      ) &&
      districts.some(
        (d) => (d._id || d.id) === resolvedDistrictId,
      ) &&
      municipalities.some(
        (m) => (m._id || m.id) === resolvedMunicipalityId,
      );

    if (!isLocationResolved) {
      toast.error("Please wait while the address details are loading");
      return;
    }

    const orderData = {
      shippingAddress: {
        provinceId: resolvedProvinceId,
        districtId: resolvedDistrictId,
        municipalityId: resolvedMunicipalityId,
        areaId: data.shippingAddress.area,
        landmark: data.shippingAddress.landmark,
        postalCode: data.shippingAddress.postalCode || "",
        type: data.shippingAddress.type,
        fullName: data.shippingAddress.fullName || "",
        phone1: data.shippingAddress.phone1 || "",
        phone2: data.shippingAddress.phone2 || "",
      },
      payment: {
        method: selectedPayment,
      },
      ...(scopedOrderItems ? { items: scopedOrderItems } : {}),
    };

    createOrderMutation.mutate(orderData);
  };

  // Redirect to profile to add new address
  const handleAddNewAddress = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(
        "returnAfterAddressAdd",
        window.location.pathname,
      );
    }
    router.push("/profile?tab=addresses&showAddForm=true");
  };

  // Sync address selection from Product Detail page
  useEffect(() => {
    if (savedAddresses.length > 0) {
      let addressToUse = null;

      // Try to get the address selected in Product Page from localStorage
      if (typeof window !== "undefined") {
        const savedAddressId = window.localStorage.getItem("selectedAddressId");
        if (savedAddressId) {
          addressToUse = savedAddresses.find(
            (addr) => getAddressId(addr) === savedAddressId,
          );
        }
      }

      // Fallback to default address or first address
      if (!addressToUse) {
        addressToUse =
          savedAddresses.find((addr) => addr.isDefault) || savedAddresses[0];
      }

      // Always set if we haven't selected anything yet, or we explicitly have a savedAddressId that hasn't been applied
      if (addressToUse) {
        const currentCity = watch("shippingAddress.municipality");
        if (
          !currentCity ||
          (typeof window !== "undefined" &&
            window.localStorage.getItem("selectedAddressId") ===
              getAddressId(addressToUse))
        ) {
          setValue("shippingAddress", {
            type: addressToUse.type || "home",
            fullName: addressToUse.fullName || "",
            phone1: addressToUse.phone1 || "",
            phone2: addressToUse.phone2 || "",
            province: addressToUse.province || "",
            district: addressToUse.district || "",
            municipality: addressToUse.municipality || "",
            area: addressToUse.area || "",
            landmark: addressToUse.landmark || "",
            postalCode: addressToUse.postalCode || "",
          });
          // Optional: clear it if you only want it to apply once
          // if (typeof window !== "undefined") window.localStorage.removeItem("selectedAddressId");
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedAddresses]);

  // Loading state for new order
  if (isLoading || isValidating || isRedirectingToPayment) {
    return <CheckoutSkeleton />;
  }

  // Error state
  if (cartError) {
    return (
      <div className="px-4 sm:px-6 py-6 max-w-7xl mx-auto">
        <div className="py-16 text-center bg-red-50 rounded-xl border-2 border-dashed border-red-200">
          <div className="max-w-xs mx-auto">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Error loading cart
            </h3>
            <button
              onClick={() => router.push("/profile/cart")}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Go back to Cart
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Empty cart
  if (cartItems.length === 0 && !createOrderMutation.isPending) {
    return (
      <div className="px-4 sm:px-6 py-6 max-w-7xl mx-auto">
        <div className="py-16 text-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
          <div className="max-w-xs mx-auto">
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              Your cart is empty
            </h3>
            <p className="text-gray-500 mb-6">
              Add items to your cart before checking out
            </p>
            <button
              onClick={() => router.push("/products")}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors"
            >
              Browse Products
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <ProductDetailHeader />
      <div className="px-4 sm:px-6 py-6 max-w-full mx-auto text-gray-800 bg-white">
        {/* Breadcrumb */}
        <div className="mb-6">
          <button
            onClick={() => router.push("/profile/cart")}
            className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors"
          >
            <FaArrowLeft size={14} />
            Back to Cart
          </button>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

        {/* Invalid Items Warning */}
        {invalidItems.length > 0 && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 text-red-700">
              <FaExclamationTriangle size={16} />
              <span className="font-medium">
                You have {invalidItems.length} invalid item(s). Please go back
                to cart and remove them.
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Cart Items - 70% */}
          <div className="lg:w-[70%]">
            <VendorWiseTable
              cartItems={cartItems}
              invalidItems={invalidItems}
              isItemInvalid={isItemInvalid}
              getInvalidReason={getInvalidReason}
              vendorWiseCharge={vendorWiseCharge}
            />
          </div>

          {/* Order Info - 30% */}
          <div className="lg:w-[30%]">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm sticky top-4">
              {/* Delivery Options */}
              <div className="p-4 sm:p-6 border-b border-gray-100">
                <h3 className="font-semibold text-gray-800 mb-3">
                  Delivery Options
                </h3>

                {!loggedInUser ? (
                  <div className="flex items-start gap-2">
                    <FaMapMarkerAlt className="h-5 w-5 text-gray-500 mt-0.5 shrink-0" />
                    <div className="flex flex-col">
                      <p className="text-sm text-gray-800">
                        Sign in to see your addresses
                      </p>
                      <button
                        onClick={() => router.push("/login")}
                        className="text-blue-600 text-sm font-medium mt-1 hover:text-blue-700 focus:outline-none text-left w-fit cursor-pointer"
                      >
                        Sign in
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mb-4">
                    <FormProvider {...form}>
                      <AddressSelector
                        addresses={savedAddresses}
                        value={shippingAddress}
                        onChange={(next) =>
                          setValue("shippingAddress", next, {
                            shouldValidate: true,
                          })
                        }
                        onRequestAddNew={handleAddNewAddress}
                        provinces={provinces}
                        districts={districts}
                        municipalities={municipalities}
                        isLoadingDistricts={isLoadingDistricts}
                        isLoadingMunicipalities={isLoadingMunicipalities}
                        disabled={createOrderMutation.isPending}
                      />
                    </FormProvider>
                  </div>
                )}

                {/* Delivery Information */}
                <div className="space-y-3">
                  <div className="flex items-start">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 mr-2"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        Standard Delivery
                      </p>
                      <p className="text-xs text-gray-500">
                        {isCalculatingShipping ? (
                          <span className="text-blue-500">Calculating...</span>
                        ) : shippingError ? (
                          <span className="text-red-600">
                            {shippingErrorMessage}
                          </span>
                        ) : totalShippingCharge === 0 ? (
                          <span className="text-green-600">Free</span>
                        ) : hasShippingQuote ? (
                          <span>
                            Rs. {totalShippingCharge.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-red-600">
                            NCM delivery price unavailable
                          </span>
                        )}{" "}
                        • Deliverby within 14 days
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Options */}
              <div className="p-4 sm:p-6 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Payment Method
                </h3>
                <div className="space-y-3">
                  {[
                    { id: "cod", label: "Cash on Delivery" },
                    { id: "connect_ips", label: "Connect IPS" },
                  ].map((method) => (
                    <label
                      key={method.id}
                      className="flex items-center space-x-3"
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={method.id}
                        checked={selectedPayment === method.id}
                        onChange={(e) => setSelectedPayment(e.target.value)}
                        className="text-blue-600"
                        disabled={invalidItems.length > 0}
                      />
                      <span>{method.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Order Summary */}
              <div className="p-4 sm:p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Order Summary
                </h3>
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <span>Rs. {totalAmount?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Shipping</span>
                    {isCalculatingShipping ? (
                      <SkeletonBlock className="h-4 w-24" />
                    ) : shippingError ? (
                      <span className="max-w-48 text-right text-xs text-red-600">
                        {shippingErrorMessage}
                      </span>
                    ) : totalShippingCharge === 0 ? (
                      <span className="text-green-600">Free</span>
                    ) : hasShippingQuote ? (
                      <span>Rs. {totalShippingCharge.toLocaleString()}</span>
                    ) : (
                      <span className="text-red-600">Unavailable</span>
                    )}
                  </div>
                  <div className="border-t pt-2 flex justify-between font-semibold text-lg">
                    <span>Total</span>
                    <span>
                      Rs.{" "}
                      {(
                        totalAmount + (totalShippingCharge || 0)
                      )?.toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleSubmit(handlePlaceOrder)}
                  className={`w-full font-medium py-3 px-6 rounded-lg transition-all ${
                    !isFormValid() ||
                    invalidItems.length > 0 ||
                    createOrderMutation.isPending
                      ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700 text-white hover:shadow-lg"
                  }`}
                  disabled={
                    !isFormValid() ||
                    invalidItems.length > 0 ||
                    createOrderMutation.isPending
                  }
                >
                  {createOrderMutation.isPending ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="h-4 w-28 animate-pulse rounded bg-white/60" />
                    </span>
                  ) : invalidItems.length > 0 ? (
                    "Remove invalid items first"
                  ) : !isFormValid() ? (
                    "Fill required fields"
                  ) : (
                    "Place Order"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default OrderPage;
