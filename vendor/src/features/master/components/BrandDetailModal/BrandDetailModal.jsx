import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Image as ImageIcon, Mail, Phone } from "lucide-react";

const BrandDetailModal = ({ isOpen, onClose, brand }) => {
  if (!brand) return null;

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-full max-w-2xl max-h-[90vh] overflow-y-auto px-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Brand Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Brand Logo and Basic Info */}
          <div className="flex flex-col sm:flex-row gap-6">
            {/* Logo Section */}
            <div className="flex-shrink-0">
              {brand.logo?.url ? (
                <div className="relative">
                  <img
                    src={brand.logo.url}
                    alt={brand.logo.altText || "Brand Logo"}
                    className="w-32 h-32 rounded-lg object-cover border-2 border-gray-200"
                    onError={(e) => {
                      e.target.src = "/assets/default.png";
                    }}
                  />
                  {brand.logo.altText && (
                    <div className="mt-2 text-xs text-gray-500 text-center">
                      {brand.logo.altText}
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-32 h-32 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center border-2 border-gray-200">
                  <div className="text-center">
                    <ImageIcon className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <span className="text-xs text-blue-600 font-medium">
                      No Logo
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Basic Info */}
            <div className="flex-1 space-y-4">
              <div>
                <span className="text-sm font-medium text-gray-500">
                  Brand Name
                </span>
                <div className="text-lg font-semibold text-gray-900 mt-1">
                  {brand.name || "N/A"}
                </div>
              </div>

              <div>
                <span className="text-sm font-medium text-gray-500">
                  Status
                </span>
                <div className="mt-1">
                  <Badge
                    variant={
                      brand.status === "active" ? "default" : "secondary"
                    }
                    className={
                      brand.status === "active"
                        ? "bg-green-100 text-green-800 hover:bg-green-100"
                        : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                    }
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                        brand.status === "active"
                          ? "bg-green-400"
                          : "bg-gray-400"
                      }`}
                    ></span>
                    {brand.status === "active" ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>

              {brand.description && (
                <div>
                  <span className="text-sm font-medium text-gray-500">
                    Description
                  </span>
                  <div className="text-gray-900 mt-1">{brand.description}</div>
                </div>
              )}
            </div>
          </div>

          {/* Contact Information */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Contact Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Email */}
              {brand.email && (
                <div>
                  <span className="text-sm font-medium text-gray-500">
                    Email
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <a
                      href={`mailto:${brand.email}`}
                      className="text-sm text-blue-600 hover:text-blue-800 underline"
                    >
                      {brand.email}
                    </a>
                  </div>
                </div>
              )}

              {/* Phone */}
              {brand.phone && (
                <div>
                  <span className="text-sm font-medium text-gray-500">
                    Phone
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <a
                      href={`tel:${brand.phone}`}
                      className="text-sm text-blue-600 hover:text-blue-800 underline"
                    >
                      {brand.phone}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BrandDetailModal;
