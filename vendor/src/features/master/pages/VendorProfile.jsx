import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/auth/useAuth";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormLabel,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import vendorService from "@/services/vendorService";
import masterContentService from "@/services/masterContentService";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import MediaUploader from "../components/MediaUploader";
import { toast } from "react-toastify";
import ResendVerificationButton from "../components/ResendVerificationButton";
import { useVendorVerificationStatus } from "@/hooks/useVendorVerificationStatus";
import authService from "@/auth/authService";
import {
  FaExclamationTriangle,
  FaCheckCircle,
  FaFileDownload,
} from "react-icons/fa";
import {
  COMPANYTYPEENUMSELECTOPTION,
  BUSINESSTYPEENUMSELECTOPTION,
} from "@/utils/constants";
import VendorDocumentUploader from "../components/VendorDocumentUploader";
import {
  updateVendorSchema,
  getProfileCompletionStatus,
} from "../components/VendorProfile/vendorSchema";
import { Checkbox } from "@/components/ui/checkbox";
import { exportVendorProfileToPDF } from "./VendorProfilePDFExport";
import AddressSelector from "@/components/AddressSelector/AddressSelector";

const VendorProfile = () => {
  const { loggedInUser, refreshUser } = useAuth();
  const { isVendorEmailVerified, isVendorDocumentVerified } =
    useVendorVerificationStatus(loggedInUser);

  const vendorId = useMemo(() => loggedInUser?.vendor?.id, [loggedInUser]);
  const queryClient = useQueryClient();

  const { data: vendor, isLoading: isVendorLoading } = useQuery({
    queryKey: ["vendor", vendorId],
    queryFn: async () => {
      const result = await vendorService.getVendorById(vendorId);
      return result.data;
    },
    enabled: !!vendorId,
  });

  // Profile completion status

  // Query to fetch authorization letter template from master content
  const {
    data: authorizationLetterContent,
    isLoading: isAuthorizationLetterLoading,
  } = useQuery({
    queryKey: ["masterContent", "authorization_letter"],
    queryFn: async () => {
      const result = await masterContentService.getMasterContentByKey(
        "authorization_letter",
      );
      return result.data;
    },
    retry: false,
    staleTime: 10 * 60 * 1000,
    cacheTime: 15 * 60 * 1000,
  });

  const isAccountManager = useMemo(() => {
    if (loggedInUser && vendor) {
      const isVendorUser = loggedInUser?.role === "vendor_user";
      const accountManagerId = vendor?.accountManager?.id;
      const isAccountManager = accountManagerId === loggedInUser?.id;
      return isVendorUser && isAccountManager;
    }
    return false;
  }, [loggedInUser, vendor]);

  const form = useForm({
    resolver: zodResolver(updateVendorSchema),
    defaultValues: {
      vendorName: "",
      vendorEmail: "",
      vendorPhone: "",
      proprietorName: "",
      proprietorEmail: "",
      proprietorPhone: "",
      documents: [],
      accountManager: "",
      companyType: null,
      businessType: null,
      registrationDate: "",
      panVatNo: "",
      bankName: "",
      accountNumber: "",
      accountHolderName: "",
      paymentQR: null,
      vendorLogo: null,
      proprietorSignature: null,
      shopCompanyImage: null,
      registeredAddress: {
        province: "",
        district: "",
        municipality: "",
        area: "",
        landmark: "",
        postalCode: "",
      },
      physicalAddress: {
        province: "",
        district: "",
        municipality: "",
        area: "",
        landmark: "",
        postalCode: "",
      },
      status: "inactive",
      deliveryOptions: "",
      accountManagerName: "",
      termsAndConditionsAccepted: false,
    },
  });

  const { control, handleSubmit, formState, reset, setValue, watch } = form;
  const { errors } = formState;

  const criticalFields = watch([
    "vendorName",
    "vendorEmail",
    "proprietorName",
    "proprietorEmail",
    "proprietorPhone",
    "companyType",
    "businessType",
    "panVatNo",
    "termsAndConditionsAccepted",
    "vendorLogo",
    "proprietorSignature",
  ]);

  // Memoize the profile status calculation to prevent unnecessary recalculations
  const profileStatus = useMemo(() => {
    if (!vendor) return null;

    const [
      vendorName,
      vendorEmail,
      proprietorName,
      proprietorEmail,
      proprietorPhone,
      companyType,
      businessType,
      panVatNo,
      termsAndConditionsAccepted,
      vendorLogo,
      proprietorSignature,
    ] = criticalFields;

    return getProfileCompletionStatus({
      vendorName,
      vendorEmail,
      proprietorName,
      proprietorEmail,
      proprietorPhone,
      companyType,
      businessType,
      panVatNo,
      termsAndConditionsAccepted,
      vendorLogo,
      proprietorSignature,
      verifiedDate: vendor.verifiedDate,
      documents: vendor.documents || [],
    });
  }, [criticalFields, vendor]);

  const paymentQRValue = watch("paymentQR");
  useEffect(() => {
    if (
      paymentQRValue &&
      typeof paymentQRValue === "object" &&
      paymentQRValue.resourceType === "raw"
    ) {
      setValue("paymentQR", null);
    }
  }, [paymentQRValue, setValue]);

  useEffect(() => {
    if (vendor) {
      reset({
        vendorName: vendor.vendorName || "",
        vendorEmail: vendor.vendorEmail || "",
        vendorPhone: vendor.vendorPhone || "",
        proprietorName: vendor.proprietorName || "",
        proprietorEmail: vendor.proprietorEmail || "",
        proprietorPhone: vendor.proprietorPhone || "",
        documents:
          vendor.documents?.map((doc) => ({
            ...doc,
            createdAt: new Date(doc.createdAt || Date.now()),
          })) || [],
        accountManager: vendor.accountManager?.id || "",
        companyType: vendor.companyType || null,
        businessType: vendor.businessType || null,
        registrationDate: vendor.registrationDate
          ? new Date(vendor.registrationDate).toISOString().split("T")[0]
          : "",
        panVatNo: vendor.panVatNo || "",
        bankName: vendor.bankName || "",
        accountNumber: vendor.accountNumber || "",
        accountHolderName: vendor.accountHolderName || "",
        paymentQR: isValidImageObj(vendor.paymentQR) ? vendor.paymentQR : null,
        proprietorSignature: isValidImageObj(vendor.proprietorSignature)
          ? vendor.proprietorSignature
          : null,
        vendorLogo: isValidImageObj(vendor.vendorLogo)
          ? vendor.vendorLogo
          : null,
        shopCompanyImage: isValidImageObj(vendor.shopCompanyImage)
          ? vendor.shopCompanyImage
          : null,
        registeredAddress: vendor.registeredAddress || {
          province: "",
          district: "",
          municipality: "",
          area: "",
          landmark: "",
          postalCode: "",
        },
        physicalAddress: vendor.physicalAddress || {
          province: "",
          district: "",
          municipality: "",
          area: "",
          landmark: "",
          postalCode: "",
        },
        accountManagerName:
          vendor.accountManagerName ||
          vendor?.vendorUsers?.find(
            (user) => user.id === vendor.accountManager?.id,
          )?.name ||
          "",
        status: vendor.status || "inactive",
        deliveryOptions: vendor.deliveryOptions || "",
        termsAndConditionsAccepted: vendor.termsAndConditionsAccepted || false,
      });
    }
  }, [vendor, reset]);

  const copyRegisteredToPhysical = () => {
    const registeredAddress = watch("registeredAddress");
    setValue("physicalAddress.postalCode", registeredAddress?.postalCode || "");
    setValue("physicalAddress.street", registeredAddress?.street || "");
    setValue("physicalAddress.city", registeredAddress?.city || "");
    setValue("physicalAddress.state", registeredAddress?.state || "");
    setValue("physicalAddress.country", registeredAddress?.country || "");
    setValue("physicalAddress.landmark", registeredAddress?.landmark || "");
    toast.success("Registered address copied to physical address");
  };

  const updateVendorMutation = useMutation({
    mutationFn: async (vendorData) => {
      const response = await vendorService.updateVendor(
        vendorData.vendorId,
        vendorData.vendorData,
      );
      return response.data;
    },
    onSuccess: (data) => {
      toast.success("Vendor profile updated successfully!");

      // Show profile completion notification if applicable
      if (data?.profileCompletion?.isComplete) {
        toast.success("🎉 Congratulations! Your profile is now complete!");
      } else if (data?.profileCompletion?.missingFields?.length > 0) {
        toast.info(
          `Still need: ${data.profileCompletion.missingFields.join(", ")}`,
        );
      }

      queryClient.invalidateQueries(["vendor", vendorId]);
      refreshUser();
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message || "Something went wrong";
      console.error("Error updating vendor:", errorMessage);
      toast.error(errorMessage);
    },
  });

  const formatDateMMDDYYYY = (date) => {
    if (!date) return undefined;
    if (typeof date === "string") date = new Date(date);
    if (!(date instanceof Date) || isNaN(date)) return undefined;
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    const yyyy = date.getFullYear();
    return `${mm}-${dd}-${yyyy}`;
  };

  const hasValue = (value) => value != null && value !== "";
  const isValidImageObj = (img) =>
    img && typeof img === "object" && img.url?.trim() && img.publicId;

  const prepareVendorData = (data) => ({
    paymentQR: isValidImageObj(data.paymentQR) ? data.paymentQR : null,
    vendorLogo: isValidImageObj(data.vendorLogo) ? data.vendorLogo : null,
    shopCompanyImage: isValidImageObj(data.shopCompanyImage)
      ? data.shopCompanyImage
      : null,
    proprietorSignature: isValidImageObj(data.proprietorSignature)
      ? data.proprietorSignature
      : null,
  });
  const onSubmit = (data) => {
    console.log("PRE FORM DATA SUBMIT:", data);
    const vendorData = {
      id: vendorId,
      vendorName: data.vendorName,
      vendorEmail: data.vendorEmail,
      vendorPhone: data.vendorPhone || undefined,
      documents: data.documents,
      accountManager: data.accountManager,
      status: data.status,
      deliveryOptions: data.deliveryOptions || "vendor",
      termsAndConditionsAccepted: data.termsAndConditionsAccepted || false,
    };

    Object.assign(vendorData, prepareVendorData(data));
    // Proprietor details
    if (data.proprietorName?.trim()) {
      vendorData.proprietorName = data.proprietorName.trim();
    }
    if (data.proprietorEmail?.trim()) {
      vendorData.proprietorEmail = data.proprietorEmail.trim();
    }
    if (data.proprietorPhone?.trim()) {
      vendorData.proprietorPhone = data.proprietorPhone.trim();
    }
    if (data.accountManagerName?.trim()) {
      vendorData.accountManagerName = data.accountManagerName.trim();
    }

    // Optional fields with trimming
    if (data.companyType && data.companyType !== "") {
      vendorData.companyType = data.companyType;
    }
    if (data.businessType && data.businessType !== "") {
      vendorData.businessType = data.businessType;
    }
    if (data.registrationDate) {
      vendorData.registrationDate = formatDateMMDDYYYY(data.registrationDate);
    }
    if (data.panVatNo?.trim()) {
      vendorData.panVatNo = data.panVatNo.trim();
    }

    // Bank Details
    if (data.bankName?.trim()) {
      vendorData.bankName = data.bankName.trim();
    }
    if (data.accountNumber?.trim()) {
      vendorData.accountNumber = data.accountNumber.trim();
    }
    if (data.accountHolderName?.trim()) {
      vendorData.accountHolderName = data.accountHolderName.trim();
    }

    // if

    // Registered Address
    if (data.registeredAddress) {
      const address = {};
      let hasAddressValue = false;
      Object.keys(data.registeredAddress).forEach((key) => {
        const value = data.registeredAddress[key];
        if (
          typeof value === "boolean" ||
          (typeof value === "string" && value.trim() !== "")
        ) {
          address[key] = typeof value === "string" ? value.trim() : value;
          hasAddressValue = true;
        }
      });
      if (hasAddressValue) {
        vendorData.registeredAddress = address;
      }
    }
    // Physical Address
    if (data.physicalAddress) {
      const address = {};
      let hasAddressValue = false;
      Object.keys(data.physicalAddress).forEach((key) => {
        const value = data.physicalAddress[key];
        if (
          typeof value === "boolean" ||
          (typeof value === "string" && value.trim() !== "")
        ) {
          address[key] = typeof value === "string" ? value.trim() : value;
          hasAddressValue = true;
        }
      });
      if (hasAddressValue) {
        vendorData.physicalAddress = address;
      }
    }
    console.log("PRE POST DATA:", vendorData);

    updateVendorMutation.mutate({ vendorId, vendorData });
  };

  const handleExportPDF = async () => {
    try {
      // Show loading toast
      toast.info("Generating PDF... Please wait.");

      // Get current form values
      const currentData = form.getValues();

      // Prepare vendor data for export
      const exportData = {
        vendorName: currentData.vendorName,
        vendorEmail: currentData.vendorEmail,
        vendorPhone: currentData.vendorPhone,
        proprietorName: currentData.proprietorName,
        proprietorEmail: currentData.proprietorEmail,
        proprietorPhone: currentData.proprietorPhone,
        accountManagerName: currentData.accountManagerName,
        companyType: currentData.companyType,
        businessType: currentData.businessType,
        registrationDate: currentData.registrationDate,
        panVatNo: currentData.panVatNo,
        bankName: currentData.bankName,
        accountNumber: currentData.accountNumber,
        accountHolderName: currentData.accountHolderName,
        paymentQR: currentData.paymentQR,
        proprietorSignature: currentData.proprietorSignature,
        vendorLogo: currentData.vendorLogo,
        shopCompanyImage: currentData.shopCompanyImage,
        registeredAddress: currentData.registeredAddress,
        physicalAddress: currentData.physicalAddress,
        documents: currentData.documents || [],
        termsAndConditionsAccepted: currentData.termsAndConditionsAccepted,
        deliveryOptions: currentData.deliveryOptions,
        status: currentData.status,
      };

      // Export to PDF
      const result = await exportVendorProfileToPDF(exportData);

      if (result.success) {
        toast.success(`PDF exported successfully: ${result.fileName}`);
      }
    } catch (error) {
      console.error("Error exporting PDF:", error);
      toast.error("Failed to export PDF. Please try again.");
    }
  };

  if (isVendorLoading) {
    return <div>Loading vendor profile...</div>;
  }

  if (!vendor) {
    return <div>Error: Vendor data not found.</div>;
  }

  return (
    <div className="p-8 bg-gray-100">
      {/* Profile Completion Banner */}

      {profileStatus && (
        <div className="mb-6 bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Vendor Profile
              </h2>
              <p className="text-gray-600 mt-1">
                {profileStatus.isComplete
                  ? "Your profile is complete!"
                  : "Complete your profile to start receiving orders"}
              </p>
            </div>
            {profileStatus.isComplete && (
              <div className="flex items-center text-green-600 font-semibold">
                <FaCheckCircle className="mr-2" size={24} />
                Profile Complete!
              </div>
            )}
          </div>

          {/* Progress Bar */}
          <div className="relative">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">
                Profile Completion
              </span>
              <span className="text-sm font-bold text-blue-600">
                {profileStatus.completionPercentage}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${profileStatus.completionPercentage}%` }}
              />
            </div>
          </div>

          {/* Missing Fields Alert */}
          {!profileStatus.isComplete &&
            profileStatus.missingFields.length > 0 && (
              <>
                <div className="mt-4 mb-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-start">
                    <FaExclamationTriangle
                      className="text-amber-600 mr-3 mt-0.5"
                      size={20}
                    />
                    <div>
                      <h4 className="font-semibold text-amber-900 mb-1">
                        Complete these to activate your profile:
                      </h4>
                      <ul className="text-sm text-amber-800 space-y-1">
                        {profileStatus.missingFields.map((field, idx) => (
                          <li key={idx}>• {field}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
                {!isVendorEmailVerified && (
                  <div className="border border-amber-200 bg-amber-50 text-amber-800 p-4 rounded-md mb-2 flex items-center gap-4">
                    <div className="flex-1">
                      <FaExclamationTriangle className="inline text-amber-600 mr-2" />
                      <span>
                        Your email is not verified. Please verify your email to
                        access all features of the vendor portal.
                      </span>
                    </div>
                    <div className="flex-shrink-0">
                      <ResendVerificationButton
                        email={form.getValues("vendorEmail")}
                        resendFunction={
                          authService.resendVendorVerificationEmail
                        }
                        vendorId={vendorId}
                        type="vendor"
                        cooldownSeconds={300}
                      />
                    </div>
                  </div>
                )}
              </>
            )}
        </div>
      )}

      {/* Warning Messages */}
      <div className="mb-4">
        {!isVendorDocumentVerified && (
          <div className="bg-yellow-100 text-yellow-800 p-4 rounded-md">
            <FaExclamationTriangle className="inline text-yellow-500 mr-2" />
            <span>
              Your documents are not fully verified. Please ensure all required
              documents are uploaded so admin can verify them.
            </span>
          </div>
        )}
      </div>

      {/* Rest of the form remains the same... */}
      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ">
            {/* letter head */}
            <div className="col-span-full bg-white rounded-lg p-8 shadow-sm border border-gray-200">
              {/* Header Section */}
              <div className="flex items-center gap-2 mb-6">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-xs font-semibold text-gray-500 tracking-wide uppercase">
                  Vendor Application
                </span>

                <div className="ml-auto text-xs flex flex-col text-right ">
                  <span>
                    Created At: {new Date(vendor.createdAt).toLocaleString()}
                  </span>
                  <span>
                    Updated At: {new Date(vendor.updatedAt).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Recipient Info */}
              <div className="space-y-1 mb-6">
                <p className="text-xl font-semibold text-gray-900">
                  The Management
                </p>
                <p className="text-gray-600">Nasa Nepal.com</p>
                <p className="text-sm text-gray-500">Pokhara, Gandaki, Nepal</p>
              </div>

              {/* Subject */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 px-6 py-3 rounded-lg border border-blue-100 mb-8">
                <p className="text-xs font-medium text-gray-600 mb-1">
                  Subject
                </p>
                <p className="font-semibold text-gray-900">
                  Request For Participation as a Vendor
                </p>
              </div>

              {/* Application Body */}
              <div className="prose prose-sm max-w-none">
                <p className="text-gray-700 leading-relaxed">
                  We,{" "}
                  <span className="font-semibold text-gray-900 border-b-2 border-gray-300 px-1">
                    {watch("vendorName") || "[Company/Shop Name]"}
                  </span>
                  , having our registered office at{" "}
                  <span className="font-semibold text-gray-900 border-b-2 border-gray-300 px-1">
                    {(() => {
                      const addr = watch("registeredAddress");
                      // Helper to resolve name from id
                      const getName = (id, type) => {
                        if (!id) return "";
                        // You may need to replace these with actual lookup functions or objects
                        if (type === "province") return id;
                        if (type === "district") return id;
                        if (type === "municipality")
                          return id;
                        if (type === "area") return addr.areaName || id;
                        return id;
                      };
                      if (
                        addr &&
                        (addr.province ||
                          addr.district ||
                          addr.municipality ||
                          addr.area ||
                          addr.postalCode)
                      ) {
                        return [
                          getName(addr.province, "province"),
                          getName(addr.district, "district"),
                          getName(addr.municipality, "municipality"),
                          getName(addr.area, "area"),
                          addr.postalCode,
                        ]
                          .filter(Boolean)
                          .join(", ");
                      }
                      return "[Registered Address]";
                    })()}
                  </span>
                  , registration number{" "}
                  <span className="font-semibold text-gray-900 border-b-2 border-gray-300 px-1">
                    {watch("panVatNo") || "[PAN/VAT Number]"}
                  </span>
                  , hereby authorize Mr./Ms.{" "}
                  <span className="font-semibold text-gray-900 border-b-2 border-gray-300 px-1">
                    {watch("accountManagerName")
                      ? watch("accountManagerName")
                      : "[Full Name of Representative]"}
                  </span>{" "}
                  to act as our official representative for all matters related
                  to our participation in your e-commerce platform. The
                  authorized representative will be responsible for handling
                  account creation, product listings, correspondence, order
                  management, and all other communication with your marketplace
                  team.
                </p>
              </div>
            </div>
            <div className="col-span-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-white rounded-lg p-8 shadow-sm border border-gray-200">
              <div className="col-span-full">
                <h2 className="text-lg font-semibold mb-4">
                  Company/Shop Information
                </h2>
              </div>
              <FormField
                control={control}
                name="vendorName"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Company/Shop Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter vendor name"
                        {...field}
                        disabled={!isAccountManager}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="vendorEmail"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Company/Shop Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter vendor email"
                        type="email"
                        {...field}
                        disabled={isVendorEmailVerified || !isAccountManager}
                        className={`${
                          isVendorEmailVerified || !isAccountManager
                            ? "bg-gray-200 border border-gray-400 text-gray-800 cursor-not-allowed"
                            : ""
                        }`}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="vendorPhone"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Company/Shop Phone</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter vendor phone"
                        type="tel"
                        {...field}
                        disabled={!isAccountManager}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="accountManager"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Account Manager</FormLabel>
                    <FormControl>
                      <Select
                        key={field.value ?? "empty"}
                        value={field.value ?? ""}
                        onValueChange={(value) => {
                          field.onChange(value);
                          const accountManager = vendor?.vendorUsers?.find(
                            (user) => user.id === value,
                          );
                          setValue(
                            "accountManagerName",
                            accountManager?.name || "",
                          );
                        }}
                        disabled={!isAccountManager}
                      >
                        <SelectTrigger
                          className="w-full"
                          disabled={!isAccountManager}
                        >
                          <SelectValue placeholder="Select account manager" />
                        </SelectTrigger>
                        <SelectContent>
                          {vendor?.vendorUsers
                            ?.filter((user) => user.status === "active")
                            .map((user) => (
                              <SelectItem
                                key={user.id}
                                value={user.id}
                                disabled={!isAccountManager}
                              >
                                {user.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="proprietorName"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Owner/Proprietor Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter owner/proprietor name"
                        type="text"
                        {...field}
                        disabled={!isAccountManager}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="proprietorEmail"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Owner/Proprietor Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter owner/proprietor email"
                        type="text"
                        {...field}
                        disabled={!isAccountManager}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="proprietorPhone"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Owner/Proprietor Phone</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter owner/proprietor phone"
                        type="text"
                        {...field}
                        disabled={!isAccountManager}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="companyType"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Company Type</FormLabel>
                    <FormControl>
                      <Select
                        key={field.value ?? "empty"}
                        value={field.value ?? ""}
                        onValueChange={(value) => {
                          field.onChange(value);
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select company type" />
                        </SelectTrigger>
                        <SelectContent>
                          {COMPANYTYPEENUMSELECTOPTION?.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="businessType"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Business Type</FormLabel>
                    <FormControl>
                      <Select
                        key={field.value ?? "empty"}
                        value={field.value ?? ""}
                        onValueChange={(value) => {
                          field.onChange(value);
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select business type" />
                        </SelectTrigger>
                        <SelectContent>
                          {BUSINESSTYPEENUMSELECTOPTION?.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="deliveryOptions"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Delivery Options</FormLabel>
                    <FormControl>
                      <Select
                        key={field.value ?? "empty"}
                        value={field.value ?? ""}
                        onValueChange={(value) => {
                          field.onChange(value);
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select delivery option" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="vendor">
                            Vendor Delivery
                          </SelectItem>
                          <SelectItem value="platform">
                            Platform Delivery
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="registrationDate"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Registration Date</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        value={
                          field.value
                            ? typeof field.value === "string"
                              ? field.value
                              : field.value.toISOString().split("T")[0]
                            : ""
                        }
                        onChange={(e) =>
                          field.onChange(
                            e.target.value ? new Date(e.target.value) : "",
                          )
                        }
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="panVatNo"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>PAN/VAT Number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter PAN/VAT number"
                        type="text"
                        maxLength={9}
                        {...field}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
            </div>

            {/* Bank Information Section */}
            <div className="col-span-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-white rounded-lg p-8 shadow-sm border border-gray-200">
              <div className="col-span-full">
                <h2 className="text-lg font-semibold mb-4">Bank Information</h2>
              </div>

              <FormField
                control={control}
                name="bankName"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Bank Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter bank name"
                        type="text"
                        {...field}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name="accountNumber"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Account Number</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter account number"
                        type="text"
                        {...field}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name="accountHolderName"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel>Account Holder Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter account holder name"
                        type="text"
                        {...field}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name="paymentQR"
                render={({ field }) => (
                  <FormItem className="min-w-[250px] col-span-1">
                    <FormLabel>Payment QR Code</FormLabel>
                    <FormControl>
                      <MediaUploader
                        value={(() => {
                          console.log(
                            "MediaUploader value prop received: paymentqr",
                            field.value,
                          );
                          return field?.value?.url ? [field.value] : [];
                        })()}
                        allowCamera={true}
                        onChange={(files) => {
                          console.log(
                            "MediaUploader onChange called with: paymentqr",
                            files,
                          );

                          if (!files || files.length === 0) {
                            console.log("No files, setting to null");
                            field.onChange(null);
                            return;
                          }

                          const file = files[0];
                          console.log(file, "payment qr");
                          // Only set value if file has a valid URL
                          if (!file || !file.url) {
                            console.log("File has no URL, setting to null");
                            field.onChange(null);
                            return;
                          }

                          const paymentQRData = {
                            url: file.url,
                            publicId: file.publicId || "",
                            resourceType: "image",
                            altText: file.altText || "Payment QR Code",
                          };

                          console.log("Setting paymentQR to:", paymentQRData);
                          field.onChange(paymentQRData);
                        }}
                        fileTypes={[
                          "image/jpeg",
                          "image/png",
                          "image/gif",
                          "image/webp",
                        ]}
                        fileCount={1}
                        maxFileSizeMB={2}
                        uploadButtonText="Upload QR Code"
                        disabled={!isAccountManager}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
              <div className="col-span-full space-y-2 text-gray-700 text-sm leading-relaxed">
                <p className="text-gray-700 leading-relaxed">
                  We hereby authorize Nasa Nepal.com to use the above mentioned
                  bank account details for the purpose of settlement of sales
                  products, services, refunds, commissions, charges or any other
                  financial transactions related to our participation in your
                  platform.
                </p>
                <p>
                  We further confirm that the provided bank account details are
                  true and accurate, and will take full responsibility for any
                  discrepancy arising therefrom. Any payment made by you to the
                  mentioned account will be deemed as a valid discharge of your
                  financial obligations towards us.
                </p>
              </div>
            </div>

            {/* Location Section */}
            <div className="col-span-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-white rounded-lg p-8 shadow-sm border border-gray-200">
              <div className="col-span-full">
                <h2 className="text-lg font-semibold mb-4">
                  Location Information
                </h2>
              </div>

              {/* Registered Address Section */}
              <div className="col-span-full">
                <h2 className="text-lg font-semibold mb-4 dark:text-white">
                  Registered Address
                </h2>
              </div>

              <div className="col-span-full">
                <AddressSelector
                  control={control}
                  setValue={setValue}
                  watch={watch}
                  fieldPrefix="registeredAddress"
                  isSingleAddress={true}
                />
              </div>

              {/* Physical Address */}
              <div className="col-span-full">
                <h2 className="text-lg font-semibold dark:text-white">
                  Physical Address
                </h2>
              </div>
              <div className="col-span-full">
                <AddressSelector
                  control={control}
                  setValue={setValue}
                  watch={watch}
                  fieldPrefix="physicalAddress"
                  isSingleAddress={true}
                />
              </div>
              {/* Shop Company Photo Section */}
              <div className="col-span-full">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                  Company/Shop Photo With Signboard
                </h3>
              </div>

              <FormField
                control={control}
                name="shopCompanyImage"
                render={({ field }) => (
                  <FormItem className="min-w-[180px] ">
                    <FormLabel>
                      Should clearly show the company/shop signboard
                    </FormLabel>
                    <FormControl>
                      <div data-field="shopCompanyImage">
                        <MediaUploader
                          allowCamera={true}
                          value={field.value}
                          onChange={(files) => {
                            if (!files || files.length === 0) {
                              field.onChange(null);
                              return;
                            }
                            field.onChange({
                              url: files[0]?.url,
                              altText: files[0]?.altText || "",
                              publicId: files[0]?.publicId || "",
                              resourceType: files[0]?.resourceType || "image",
                            });
                          }}
                          fileCount={1}
                          fileTypes={["image/*"]}
                        />
                      </div>
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
            </div>
            {/* Document Section */}
            <div className="col-span-full  bg-white rounded-lg p-8 shadow-sm border border-gray-200">
              <div className="col-span-full">
                <h2 className="text-lg font-semibold mb-4">
                  Document Information
                </h2>
              </div>
              <FormField
                control={control}
                name="documents"
                render={({ field }) => (
                  <FormItem className="min-w-[250px] col-span-full">
                    {/* <FormLabel>Documents</FormLabel> */}
                    <FormControl>
                      <VendorDocumentUploader
                        value={field.value}
                        onChange={(files) => {
                          if (!files || files.length === 0) {
                            field.onChange(null);
                            return;
                          }
                          field.onChange(
                            files.map((file) => ({
                              url: file?.url,
                              type: file?.type || "Other",
                              publicId: file?.publicId || "",
                              resourceType: "raw",
                              verified: file?.verified || false,
                              createdAt: new Date(
                                file?.createdAt || Date.now(),
                              ),
                            })),
                          );
                        }}
                        fileTypes={[
                          "image/jpeg",
                          "image/jpg",
                          "image/png",
                          "application/pdf",
                        ]}
                        fileCount={7}
                        maxFileSizeMB={10}
                        documentTypes={[
                          "PAN/VAT",
                          "REGISTRATION_CERTIFICATE",
                          "PROPRIETOR_ID_OR_OWNERSHIP_PROOF",
                          "ACCOUNT_MANAGER_ID",
                          "Other",
                        ]}
                        uploadButtonText="Upload Documents"
                        disabled={!isAccountManager}
                        needsVerification={false}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />
            </div>

            {/* Shop Company Photo Section */}
            <div className="col-span-full  bg-white rounded-lg p-8 shadow-sm border border-gray-200">
              <div className="col-span-full">
                <h2 className="text-lg font-semibold mb-4">
                  Terms Acceptance and Confirmation
                </h2>
              </div>
              <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-6 ">
                <FormField
                  control={control}
                  name="accountManagerName"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>Account Manager Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter account manager name"
                          type="text"
                          {...field}
                          readOnly={true}
                        />
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="proprietorName"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel>Owner/Proprietor Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter owner/proprietor name"
                          type="text"
                          {...field}
                          readOnly={true}
                        />
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="proprietorSignature"
                  render={({ field }) => (
                    <FormItem className="min-w-[180px] ">
                      <FormLabel>Owner/Proprietor Signature</FormLabel>
                      <FormControl>
                        <div data-field="proprietorSignature">
                          <MediaUploader
                            allowCamera={true}
                            value={field.value}
                            onChange={(files) => {
                              if (!files || files.length === 0) {
                                field.onChange(null);
                                return;
                              }
                              field.onChange({
                                url: files[0]?.url,
                                altText: files[0]?.altText || "",
                                publicId: files[0]?.publicId || "",
                                resourceType: files[0]?.resourceType || "image",
                              });
                            }}
                            fileCount={1}
                            fileTypes={["image/*"]}
                          />
                        </div>
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
                <FormField
                  control={control}
                  name="vendorLogo"
                  render={({ field }) => (
                    <FormItem className="min-w-[180px]  ">
                      <FormLabel>Company/Shop Logo</FormLabel>
                      <FormControl>
                        <div data-field="vendorLogo">
                          <MediaUploader
                            allowCamera={true}
                            value={field.value}
                            onChange={(files) => {
                              if (!files || files.length === 0) {
                                field.onChange(null);
                                return;
                              }
                              field.onChange({
                                url: files[0]?.url,
                                altText: files[0]?.altText || "",
                                publicId: files[0]?.publicId || "",
                                resourceType: files[0]?.resourceType || "image",
                              });
                            }}
                            fileCount={1}
                            fileTypes={["image/*"]}
                          />
                        </div>
                      </FormControl>
                      <div className="min-h-[1.25rem]">
                        <FormMessage />
                      </div>
                    </FormItem>
                  )}
                />
              </div>
              <div className="col-span-full space-y-2 text-gray-700 text-sm leading-relaxed">
                <FormField
                  control={control}
                  name="termsAndConditionsAccepted"
                  render={({ field }) => (
                    <FormItem className="mt-4 flex items-start justify-start  ">
                      <FormControl>
                        <Checkbox
                          className="border-black w-4 h-4
                          hover:border-blue-500 focus:ring-2 focus:ring-blue-500
                          disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(checked)}
                          disabled={
                            !isAccountManager ||
                            vendor?.termsAndConditionsAccepted
                          }
                        />
                      </FormControl>
                      <label className="ml-2">
                        <div className="flex flex-col space-y-2 leading-6">
                          {field.value && (
                            <p className="text-green-600 font-semibold">
                              Terms and Conditions Accepted &#10003;
                            </p>
                          )}
                          <p className="text-gray-700 ">
                            We confirm that any action taken by the above-named
                            representative will be binding on our company.
                          </p>
                          <p className="">
                            We request you to kindly register our company as a
                            vendor on your esteemed platform, enabling us to
                            contribute to and benefit from the thriving
                            marketplace you have established By signing / saving
                            this form, we accept the{" "}
                            <a
                              href="/terms-and-conditions"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-blue-600 hover:text-blue-800"
                            >
                              Terms and Conditions
                            </a>
                            {", "}{" "}
                            <a
                              href="/privacy-policy"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-blue-600 hover:text-blue-800"
                            >
                              Privacy Policy
                            </a>
                            {", "}{" "}
                            <a
                              href="/terms/vendor-commission-payment-terms"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-blue-600 hover:text-blue-800"
                            >
                              Vendor Commission and Payment Terms
                            </a>
                            {","}{" "}
                            <a
                              href="/terms/service-provider-terms"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-blue-600 hover:text-blue-800"
                            >
                              Service Providers Terms
                            </a>{" "}
                            and other policies currently published on
                            Nasa Nepal.com and continued use of the platform
                            after updates means accceptance of updates that may
                            occur later.
                          </p>
                          <p>
                            Should you have any further queries, please{" "}
                            <a
                              href="/contact-admin"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-blue-600 hover:text-blue-800"
                            >
                              Contact Admin
                            </a>
                            .
                          </p>
                        </div>
                      </label>
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <Button
              type="button"
              variant="outline"
              onClick={handleExportPDF}
              className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
            >
              <FaFileDownload size={16} />
              Export to PDF
            </Button>

            <div className="flex items-center justify-end gap-4 mt-6">
              <Button
                variant="outline"
                onClick={() => reset()}
                disabled={!isAccountManager}
              >
                Cancel Changes
              </Button>
              <Button
                type="submit"
                className="bg-blue-500 hover:bg-blue-300 text-white"
                disabled={!isAccountManager || updateVendorMutation.isPending}
              >
                {updateVendorMutation.isPending
                  ? "Submitting..."
                  : "Submit Changes"}
              </Button>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default VendorProfile;
