import React, { useEffect, useMemo, useState } from "react";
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
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaFileDownload,
  FaTrashRestore,
} from "react-icons/fa";
import ConfirmDeleteModal from "@/components/ConfirmDeleteModal";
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
import MediaUploader from "../MediaUploader";
import { toast } from "react-toastify";
import { Download } from "lucide-react";
import {
  COMPANYTYPEENUM,
  COMPANYTYPEENUMSELECTOPTION,
  BUSINESSTYPEENUM,
  BUSINESSTYPEENUMSELECTOPTION,
} from "@/utils/constants";
import { useNavigate } from "@tanstack/react-router";
import VendorDocumentUploader from "../VendorDocumentUploader";
import { exportVendorProfileToPDF } from "./VendorProfileExportPDF";
import { Dialog } from "@radix-ui/react-dialog";
import {
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  createVendorSchema,
  updateVendorSchema,
  getProfileCompletionStatus,
} from "./VendorSchema";
import ResendVerificationButton from "../ResendVerificationButton";
import AddressSelector from "@/components/AddressSelector/AddressSelector";

const VendorProfileForm = ({ vendorId }) => {
  const isNewVendor = vendorId === "new";
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: vendor, isLoading: isVendorLoading } = useQuery({
    queryKey: ["vendor", vendorId],
    queryFn: async () => {
      const result = await vendorService.getVendorById(vendorId);
      return result.data;
    },
    enabled: !!vendorId && !isNewVendor,
  });

  // Query to fetch authorization letter template from master content
  const {
    data: authorizationLetterContent,
    isLoading: isAuthorizationLetterLoading,
  } = useQuery({
    queryKey: ["masterContent", "authorization_letter"],
    queryFn: async () => {
      const response = await masterContentService.getAllMasterContent();
      const allContent = response.data;
      return allContent.find(
        (content) => content.key === "authorization_letter",
      );
    },
    retry: false,
    staleTime: 10 * 60 * 1000,
  });

  const form = useForm({
    resolver: zodResolver(
      isNewVendor ? createVendorSchema : updateVendorSchema,
    ),
    defaultValues: isNewVendor
      ? {
          vendorName: "",
          vendorEmail: "",
          vendorPhone: "",
          proprietorName: "",
          proprietorEmail: "",
          proprietorPhone: "",
          documents: [],
          accountManager: {
            name: "",
            email: "",
            phone: "",
            password: "",
          },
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
        }
      : {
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
        },
  });

  const { control, handleSubmit, formState, reset, setValue, watch } = form;

  const { errors } = formState;
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [vendorToDelete, setVendorToDelete] = useState(null);

  const paymentQRValue = watch("paymentQR");
  useEffect(() => {
    if (paymentQRValue && typeof paymentQRValue === "object") {
      if (!paymentQRValue.url) {
        setValue("paymentQR", null, { shouldValidate: false });
      }
    }
  }, [paymentQRValue, setValue]);

  const isValidImageObj = (img) =>
    img && typeof img === "object" && img.url?.trim() && img.publicId;

  useEffect(() => {
    if (vendor && !isNewVendor) {
      const regAddr = vendor.registeredAddress || {};
      const physAddr = vendor.physicalAddress || {};

      setVendorStatus(vendor.status || "inactive");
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
        companyType: vendor.companyType || "",
        businessType: vendor.businessType || "",
        registrationDate: vendor.registrationDate
          ? new Date(vendor.registrationDate).toISOString().split("T")[0]
          : "",
        panVatNo: vendor.panVatNo || "",
        status: vendor.status || "inactive",
        bankName: vendor.bankName || "",
        accountNumber: vendor.accountNumber || "",
        accountHolderName: vendor.accountHolderName || "",
        paymentQR: isValidImageObj(vendor.paymentQR) ? vendor.paymentQR : null,
        vendorLogo: isValidImageObj(vendor.vendorLogo)
          ? vendor.vendorLogo
          : null,
        proprietorSignature: isValidImageObj(vendor.proprietorSignature)
          ? vendor.proprietorSignature
          : null,
        shopCompanyImage: isValidImageObj(vendor.shopCompanyImage)
          ? vendor.shopCompanyImage
          : null,
        registeredAddress: {
          province: regAddr.province || null,
          district: regAddr.district || "",
          municipality: regAddr.municipality || "",
          area: regAddr.area || "",
          landmark: regAddr.landmark || "",
          postalCode: regAddr.postalCode || "",
        },
        physicalAddress: {
          province: physAddr.province || "",
          district: physAddr.district || "",
          municipality: physAddr.municipality || "",
          area: physAddr.area || "",
          landmark: physAddr.landmark || "",
          postalCode: physAddr.postalCode || "",
        },
        deliveryOptions: vendor.deliveryOptions || "",
        accountManagerName:
          vendor.accountManagerName ||
          vendor?.vendorUsers?.find(
            (user) => user.id === vendor.accountManager?.id,
          )?.name ||
          "",
      });
    }
  }, [vendor, isNewVendor, reset]);

  const vendorMutation = useMutation({
    mutationFn: async (vendorData) => {
      if (isNewVendor) {
        const response = await vendorService.createVendor(
          vendorData.vendorData,
        );
        return response.data;
      } else {
        const response = await vendorService.updateVendor(
          vendorData.vendorId,
          vendorData.vendorData,
        );
        return response.data;
      }
    },
    onSuccess: (data) => {
      toast.success(
        `Vendor ${isNewVendor ? "created" : "updated"} successfully!`,
      );
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
      if (!isNewVendor) {
        queryClient.invalidateQueries({ queryKey: ["vendor", vendorId] });
      }
      navigate({ to: `/master/vendors` });
    },
    onError: (error) => {
      const errorMessage =
        error?.response?.data?.error?.message || "Something went wrong";
      toast.error(errorMessage);
    },
  });

  const handleDeleteVendor = async (vendorId) => {
    setVendorToDelete(vendorId);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmHardDelete = async () => {
    if (!vendorToDelete) return;

    try {
      await vendorService.deleteVendor(vendorToDelete);
      toast.success("Vendor deleted permanently");
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
      queryClient.invalidateQueries({ queryKey: ["vendor", vendorToDelete] });
      setVendorToDelete(null);
      setIsDeleteModalOpen(false);
      navigate({ to: `/master/vendors` });
    } catch (error) {
      console.error("Error deleting vendor:", error);
      toast.error("Failed to delete vendor permanently. Please try again.");
    }
  };

  const handleRestoreVendor = async (vendorId) => {
    if (!window.confirm("Are you sure you want to restore this vendor?"))
      return;

    try {
      await vendorService.restoreVendor(vendorId);
      toast.success("Vendor restored successfully");
      queryClient.invalidateQueries({ queryKey: ["vendors"] });
      queryClient.invalidateQueries({ queryKey: ["vendor", vendorId] });
    } catch (error) {
      console.error("Error restoring vendor:", error);
      toast.error("Failed to restore vendor. Please try again.");
    }
  };

  const formatDateToMMDDYYYY = (date) => {
    if (!date) return undefined;
    const d = new Date(date);
    if (isNaN(d.getTime())) return undefined;
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${mm}-${dd}-${yyyy}`;
  };
  const test = form.getValues();
  console.log(test);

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

  const onError = (errors) => {
    toast.error("Please fix the highlighted errors before submitting.");
  };

  const onSubmit = (data) => {
    const vendorData = {
      vendorName: data.vendorName,
      vendorEmail: data.vendorEmail,
      vendorPhone: data.vendorPhone || undefined,
      documents: data.documents,
      companyType: data.companyType,
      businessType: data.businessType,
      bankName: data.bankName,
      accountNumber: data.accountNumber,
      accountHolderName: data.accountHolderName,
      panVatNo: data.panVatNo,
      registeredAddress: data.registeredAddress,
      physicalAddress: data.physicalAddress,
      status: data.status,
      deliveryOptions: data.deliveryOptions,
    };
    // Registered Address
    if (data.registeredAddress) {
      vendorData.registeredAddress = {
        type: "registered",
        fullName: data.registeredAddress.fullName,
        phone: data.registeredAddress.phone,
        province: data.registeredAddress.province,
        district: data.registeredAddress.district,
        municipality: data.registeredAddress.municipality,
        area: data.registeredAddress.area,
        landmark: data.registeredAddress.landmark,
        postalCode: data.registeredAddress.postalCode,
      };
    }

    // Physical Address
    if (data.physicalAddress) {
      vendorData.physicalAddress = {
        type: "physical",
        fullName: data.physicalAddress.fullName,
        phone: data.physicalAddress.phone,
        province: data.physicalAddress.province,
        district: data.physicalAddress.district,
        municipality: data.physicalAddress.municipality,
        area: data.physicalAddress.area,
        landmark: data.physicalAddress.landmark,
        postalCode: data.physicalAddress.postalCode,
      };
    }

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

    // Handle account manager
    if (isNewVendor) {
      vendorData.accountManager = data.accountManager;
    }

    if (data.registrationDate && data.registrationDate !== "") {
      vendorData.registrationDate = formatDateToMMDDYYYY(data.registrationDate);
    }

    if (!isNewVendor) {
      vendorData.id = vendorId;
    }

    // DO NOT include termsAndConditionsAccepted in the update
    // Admins cannot modify this field

    vendorMutation.mutate({
      vendorId: isNewVendor ? null : vendorId,
      vendorData,
    });
  };

  const isCreating = vendorId === "new";
  const [vendorStatus, setVendorStatus] = useState(
    isCreating ? "inactive" : vendor?.status || "inactive",
  );

  const [isChangeEmailModalOpen, setIsChangeEmailModalOpen] = useState(false);
  const [newVendorEmail, setNewVendorEmail] = useState("");

  const changeVendorEmailMutation = useMutation({
    mutationFn: ({ newEmail }) => {
      return vendorService.changeVendorEmail({
        id: vendorId,
        newEmail: newEmail,
      });
    },
    onSuccess: () => {
      toast.success("Vendor email changed successfully");
      queryClient.invalidateQueries(["vendor", vendorId]);
      setIsChangeEmailModalOpen(false);
      setNewVendorEmail("");
    },
    onError: (error) => {
      console.error("Change email error:", error);
      const errorMessage =
        error?.response?.data?.error?.message || "Failed to change email.";
      toast.error(errorMessage);
      setIsChangeEmailModalOpen(false);
    },
  });
  const handleExportPDF = async () => {
    try {
      // Show loading toast
      toast.info("Generating PDF... Please wait.");

      // Prepare vendor data for export
      const exportData = {
        vendorName: vendor.vendorName,
        vendorEmail: vendor.vendorEmail,
        vendorPhone: vendor.vendorPhone,
        proprietorName: vendor.proprietorName,
        proprietorEmail: vendor.proprietorEmail,
        proprietorPhone: vendor.proprietorPhone,
        accountManagerName: vendor.accountManagerName,
        companyType: vendor.companyType,
        businessType: vendor.businessType,
        registrationDate: vendor.registrationDate,
        panVatNo: vendor.panVatNo,
        bankName: vendor.bankName,
        accountNumber: vendor.accountNumber,
        accountHolderName: vendor.accountHolderName,
        paymentQR: vendor.paymentQR,
        proprietorSignature: vendor.proprietorSignature,
        vendorLogo: vendor.vendorLogo,
        shopCompanyImage: vendor.shopCompanyImage,
        registeredAddress: vendor.registeredAddress,
        physicalAddress: vendor.physicalAddress,
        documents: vendor.documents || [],
        termsAndConditionsAccepted: vendor.termsAndConditionsAccepted,
        deliveryOptions: vendor.deliveryOptions,
        status: vendor.status,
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
    "registeredAddress",
    "physicalAddress",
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
      registeredAddress,
      physicalAddress,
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
      termsAndConditionsAccepted: vendor.termsAndConditionsAccepted,
      vendorLogo,
      proprietorSignature,
      verifiedDate: vendor.verifiedDate,
      documents: vendor.documents || [],
      registeredAddress,
      physicalAddress,
    });
  }, [criticalFields, vendor]);

  const changeVendorStatusMutation = useMutation({
    mutationFn: ({ status }) => {
      return vendorService.changeVendorStatus({ id: vendorId, status });
    },
    onSuccess: () => {
      toast.success("Vendor status updated successfully");
      queryClient.invalidateQueries(["vendor", vendorId]);
    },
    onError: (error) => {
      console.error("Change status error:", error);
      toast.error("Failed to update vendor status.");
    },
  });

  if (isVendorLoading && !isNewVendor) {
    return <div>Loading vendor profile...</div>;
  }

  if (!vendor && !isNewVendor) {
    return <div>Error: Vendor data not found.</div>;
  }

  return (
    <>
      <div className="p-4 dark:bg-gray-900">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-xl font-bold mb-4 dark:text-white">
            {isNewVendor ? "Create New Vendor" : "Edit Vendor Profile"}
          </h1>
          {isCreating ? null : (
            <div className="flex gap-4 items-center justify-end">
              {/* change email button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsChangeEmailModalOpen(true)}
                className="mr-2 bg-amber-500 hover:bg-amber-600 text-white"
              >
                Change Vendor Email
              </Button>
              <button
                type="button"
                role="switch"
                aria-checked={vendorStatus === "active"}
                onClick={() => {
                  const newStatus =
                    vendorStatus === "active" ? "inactive" : "active";
                  setVendorStatus(newStatus);
                  changeVendorStatusMutation.mutate({
                    status: newStatus,
                  });
                }}
                className={`relative inline-flex h-8 w-24 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                  vendorStatus === "active"
                    ? "bg-green-600 focus-visible:ring-green-600"
                    : "bg-gray-400 focus-visible:ring-gray-400"
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-transform duration-200 ${
                    vendorStatus === "active"
                      ? "translate-x-[4.25rem]"
                      : "translate-x-1"
                  }`}
                />
                <span
                  className={`absolute top-1/2 -translate-y-1/2 text-xs font-semibold text-white pointer-events-none transition-all duration-200 ${
                    vendorStatus === "active" ? "left-2 px-2" : "right-2"
                  }`}
                >
                  {vendorStatus === "active" ? "Active" : "Inactive"}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
      {profileStatus && (
        <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6">
          {/* Progress Bar */}
          <div className="relative">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Profile Completion
              </span>
              <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                {profileStatus.completionPercentage}%
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
              <div
                className="bg-gradient-to-r from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 h-3 rounded-full transition-all duration-500"
                style={{ width: `${profileStatus.completionPercentage}%` }}
              />
            </div>
          </div>

          {/* Missing Fields Alert */}
          {!profileStatus.isComplete &&
            profileStatus.missingFields.length > 0 && (
              <>
                <div className="mt-4 mb-4 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <div className="flex items-start">
                    <FaExclamationTriangle
                      className="text-amber-600 dark:text-amber-400 mr-3 mt-0.5"
                      size={20}
                    />
                    <div>
                      <h4 className="font-semibold text-amber-900 dark:text-amber-200 mb-1">
                        Complete these to activate your profile:
                      </h4>
                      <ul className="text-sm text-amber-800 dark:text-amber-200 space-y-1">
                        {profileStatus.missingFields.map((field, idx) => (
                          <li key={idx}>• {field}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
                {!vendor?.verifiedDate && (
                  <div className="border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-200 p-4 rounded-md mb-2 flex items-center gap-4">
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
                          vendorService.resendVendorVerificationEmail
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
      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit, onError)}>
          <fieldset
            disabled={
              vendor?.markedForDeletion === true || !!vendor?.deletionDate
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-4">
              {/* Company/Shop Information Section */}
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
                      <Input placeholder="Enter vendor name" {...field} />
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
                    <FormLabel className="dark:text-gray-300">
                      Company Type
                    </FormLabel>
                    <FormControl>
                      <Select
                        key={field.value ?? "empty"}
                        value={field.value ?? ""}
                        onValueChange={(value) => {
                          field.onChange(value);
                        }}
                      >
                        <SelectTrigger className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                          <SelectValue placeholder="Select company type" />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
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
                    <FormLabel className="dark:text-gray-300">
                      Business Type
                    </FormLabel>
                    <FormControl>
                      <Select
                        key={field.value ?? "empty"}
                        value={field.value ?? ""}
                        onValueChange={(value) => {
                          field.onChange(value);
                        }}
                      >
                        <SelectTrigger className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                          <SelectValue placeholder="Select business type" />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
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
                    <FormLabel className="dark:text-gray-300">
                      Delivery Options
                    </FormLabel>
                    <FormControl>
                      <Select
                        key={field.value ?? "empty"}
                        value={field.value ?? ""}
                        onValueChange={(value) => {
                          field.onChange(value);
                        }}
                      >
                        <SelectTrigger className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                          <SelectValue placeholder="Select delivery option" />
                        </SelectTrigger>
                        <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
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
                    <FormLabel className="dark:text-gray-300">
                      Registration Date
                    </FormLabel>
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
                        className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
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
                    <FormLabel className="dark:text-gray-300">
                      PAN/VAT Number
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter PAN/VAT number"
                        type="text"
                        maxLength={9}
                        className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                        {...field}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              {/* Proprietor Information Section */}
              <div className="col-span-full">
                <h2 className="text-lg font-semibold mb-4">
                  Owner/Proprietor Information
                </h2>
              </div>

              <FormField
                control={control}
                name="proprietorName"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel className="dark:text-gray-300">
                      Owner/Proprietor Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter owner/proprietor name"
                        type="text"
                        className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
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
                name="proprietorEmail"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel className="dark:text-gray-300">
                      Owner/Proprietor Email
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter owner/proprietor email"
                        type="email"
                        className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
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
                name="proprietorPhone"
                render={({ field }) => (
                  <FormItem className="min-w-[250px]">
                    <FormLabel className="dark:text-gray-300">
                      Owner/Proprietor Phone
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter owner/proprietor phone"
                        type="tel"
                        className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                        {...field}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              {/* Account Manager Section */}
              <div className="col-span-full">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Account Manager
                </h3>
                <span className="text-sm text-gray-600">
                  Account manager is the point of contact for this vendor.
                </span>
              </div>

              {isCreating ? (
                <>
                  <FormField
                    control={control}
                    name="accountManager.name"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel className="dark:text-gray-300">
                          Name *
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Full name"
                            className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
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
                    name="accountManager.email"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel className="dark:text-gray-300">
                          Email *
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="example@email.com"
                            autoComplete="off"
                            className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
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
                    name="accountManager.phone"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel className="dark:text-gray-300">
                          Phone *
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="9876543210"
                            className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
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
                    name="accountManager.password"
                    render={({ field }) => (
                      <FormItem className="min-w-[180px]">
                        <FormLabel className="dark:text-gray-300">
                          Password *
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter password"
                            type="password"
                            autoComplete="new-password"
                            className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                            {...field}
                          />
                        </FormControl>
                        <div className="min-h-[1.25rem]">
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />
                </>
              ) : (
                <FormField
                  control={control}
                  name="accountManager"
                  render={({ field }) => (
                    <FormItem className="min-w-[250px]">
                      <FormLabel className="dark:text-gray-300">
                        Account Manager
                      </FormLabel>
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
                        >
                          <SelectTrigger className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                            <SelectValue placeholder="Select account manager" />
                          </SelectTrigger>
                          <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                            {(vendor?.vendorUsers || [])
                              .filter((user) => user.status === "active")
                              .map((user) => (
                                <SelectItem key={user.id} value={user.id}>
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
              )}

              {/* Bank Information Section */}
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

              {/* Shop/Company Images Section */}
              <div className="col-span-full">
                <h3 className="text-md font-semibold text-gray-900 mb-4 border-b pb-2">
                  Images & Signatures
                </h3>
              </div>

              <FormField
                control={control}
                name="shopCompanyImage"
                render={({ field }) => (
                  <FormItem className="min-w-[180px]">
                    <FormLabel>Company/Shop Photo With Signboard</FormLabel>
                    <FormControl>
                      <MediaUploader
                        value={
                          field.value && field.value.url ? [field.value] : []
                        }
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
                  <FormItem className="min-w-[180px]">
                    <FormLabel>Company/Shop Logo</FormLabel>
                    <FormControl>
                      <MediaUploader
                        value={
                          field.value && field.value.url ? [field.value] : []
                        }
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
                  <FormItem className="min-w-[180px]">
                    <FormLabel>Owner/Proprietor Signature</FormLabel>
                    <FormControl>
                      <MediaUploader
                        value={
                          field.value && field.value.url ? [field.value] : []
                        }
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
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              {/* Documents Section */}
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
                    <FormControl>
                      <VendorDocumentUploader
                        value={field.value}
                        onChange={(files) => {
                          if (!files || files.length === 0) {
                            field.onChange([]);
                            return;
                          }
                          field.onChange(
                            files.map((file) => ({
                              url: file?.url,
                              publicId: file?.publicId || "",
                              type: file?.type || "Other",
                              resourceType: file?.resourceType || "raw",
                              verified: file?.verified || false,
                              createdAt: new Date(
                                file?.createdAt || Date.now(),
                              ),
                              verifiedAt: file?.verifiedAt || null,
                              rejectedAt: file?.rejectedAt || null,
                              rejectionReason: file?.rejectionReason || null,
                              name: file?.name || "",
                              altText: file?.altText || "",
                            })),
                          );
                        }}
                        fileTypes={[
                          "image/jpeg",
                          "image/png",
                          "image/jpg",
                          "application/pdf",
                        ]}
                        maxFileSizeMB={10}
                        fileCount={7}
                        documentTypes={[
                          "PAN/VAT",
                          "REGISTRATION_CERTIFICATE",
                          "PROPRIETOR_ID_OR_OWNERSHIP_PROOF",
                          "ACCOUNT_MANAGER_ID",
                          "Other",
                        ]}
                        uploadButtonText="Upload Documents"
                        needsVerification={true}
                      />
                    </FormControl>
                    <div className="min-h-[1.25rem]">
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              {/* Terms and Conditions Display (Read-only for admin) */}
              {!isNewVendor && vendor?.termsAndConditionsAccepted && (
                <div className="col-span-full">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg
                          className="h-5 w-5 text-green-600"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-green-800">
                          Terms and Conditions Accepted by Vendor
                        </p>
                        <p className="text-xs text-green-700 mt-1">
                          The vendor has accepted all terms and conditions. This
                          cannot be modified by admin.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </fieldset>

          {/* Action Buttons */}
          <div className="flex items-center justify-between px-4 pb-4 border-t mt-6 pt-4">
            {vendor?.markedForDeletion === true ||
            !!vendor?.deletionDate ? null : (
              <div className="flex items-center space-x-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportPDF}
                  className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
                >
                  <FaFileDownload size={16} />
                  Export to PDF
                </Button>

                {!isNewVendor && (
                  <Button
                    variant="outline"
                    onClick={() => reset()}
                    type="button"
                  >
                    Cancel Changes
                  </Button>
                )}

                <Button type="submit" disabled={vendorMutation.isPending}>
                  {vendorMutation.isPending
                    ? isNewVendor
                      ? "Creating..."
                      : "Saving..."
                    : isNewVendor
                      ? "Create Vendor"
                      : "Save Changes"}
                </Button>
              </div>
            )}

            {/* Right side: Restore or Delete actions */}
            {!isNewVendor &&
            vendor &&
            (vendor.markedForDeletion ||
              vendor.deletionDate ||
              vendor.deletedAt) ? (
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.preventDefault();
                  handleRestoreVendor(vendor.id || vendor._id);
                }}
                className="flex items-center text-green-600 hover:text-green-700 hover:bg-green-50 border-green-300 transition-colors"
                title="Restore Vendor"
              >
                <FaTrashRestore className="h-4 w-4 mr-2" />
                Restore Vendor
              </Button>
            ) : !isNewVendor && vendor ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-gray-400 hover:text-red-600 transition-colors"
                disabled={vendorMutation.isPending}
                title="Delete Permanently"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteVendor(vendor.id || vendor._id);
                }}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Permanently
              </Button>
            ) : null}
          </div>

          {/* Confirm Delete Modal for permanent delete */}
          <ConfirmDeleteModal
            isOpen={isDeleteModalOpen}
            onClose={() => {
              setIsDeleteModalOpen(false);
              setVendorToDelete(null);
            }}
            onConfirm={handleConfirmHardDelete}
            itemName="vendor"
          />
        </form>
      </Form>
      {/* modal with new email */}
      {/* warning changing vendor email will require re-verification */}
      <Dialog
        open={isChangeEmailModalOpen}
        onOpenChange={setIsChangeEmailModalOpen}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              Change Vendor Email
            </DialogTitle>
            <DialogDescription className="text-gray-600 mt-2">
              Changing the vendor's email address will require re-verification
              of the new email. Please enter the new email address below:
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2 mt-4">
            <div className="grid flex-1 gap-2">
              <Label htmlFor="vendor-email">New Vendor Email</Label>
              <Input
                id="vendor-email"
                type="email"
                placeholder="example@domain.com"
                value={newVendorEmail}
                onChange={(e) => setNewVendorEmail(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="sm:justify-start mt-4">
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Close
              </Button>
            </DialogClose>

            <Button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                changeVendorEmailMutation.mutate({
                  vendorId: vendor.id || vendor._id,
                  newEmail: newVendorEmail,
                });
              }}
              disabled={
                !newVendorEmail ||
                changeVendorEmailMutation.isPending ||
                newVendorEmail === vendor.vendorEmail
              }
            >
              {changeVendorEmailMutation.isPending
                ? "Saving..."
                : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default VendorProfileForm;
