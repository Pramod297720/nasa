import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Tag } from "lucide-react";

const ServiceCategoryDetailModal = ({ isOpen, onClose, serviceCategory }) => {
  if (!serviceCategory) return null;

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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Service Category Details
          </DialogTitle>
        </DialogHeader>

        <div className="overflow-y-auto max-h-[75vh] space-y-6 pr-2">
          {/* Service Category Basic Info */}
          <div className="flex flex-col sm:flex-row gap-6">
            {/* Image Section */}
            <div className="flex-shrink-0">
              <div className="w-32 h-32 rounded-lg overflow-hidden border-2 border-gray-200">
                {serviceCategory.image?.url ? (
                  <img
                    src={serviceCategory.image.url}
                    alt={serviceCategory.image.altText || "Service Category"}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = "none";
                      e.target.nextSibling.style.display = "flex";
                    }}
                  />
                ) : null}
                <div
                  className={`w-full h-full bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center ${serviceCategory.image?.url ? "hidden" : "flex"}`}
                >
                  <div className="text-center">
                    <Tag className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <span className="text-xs text-blue-600 font-medium">
                      {serviceCategory.name?.charAt(0)?.toUpperCase() || "S"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Basic Info */}
            <div className="flex-1 space-y-4">
              <div>
                <span className="text-sm font-medium text-gray-500">
                  Service Category Name
                </span>
                <div className="text-lg font-semibold text-gray-900 mt-1">
                  {serviceCategory.name || "N/A"}
                </div>
              </div>

              <div>
                <span className="text-sm font-medium text-gray-500">
                  Status
                </span>
                <div className="mt-1">
                  <Badge
                    variant={
                      serviceCategory.status === "active"
                        ? "default"
                        : "secondary"
                    }
                    className={
                      serviceCategory.status === "active"
                        ? "bg-green-100 text-green-800 hover:bg-green-100"
                        : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                    }
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                        serviceCategory.status === "active"
                          ? "bg-green-400"
                          : "bg-gray-400"
                      }`}
                    ></span>
                    {serviceCategory.status === "active"
                      ? "Active"
                      : "Inactive"}
                  </Badge>
                </div>
              </div>

              {serviceCategory.description && (
                <div>
                  <span className="text-sm font-medium text-gray-500">
                    Description
                  </span>
                  <div className="text-gray-900 mt-1">
                    {serviceCategory.description}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Additional Information */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Additional Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Created Date */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-500">
                    Created Date
                  </span>
                </div>
                <div className="text-sm text-gray-900">
                  {formatDate(serviceCategory.createdAt)}
                </div>
              </div>

              {/* Updated Date */}
              {serviceCategory.updatedAt && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <span className="text-sm font-medium text-gray-500">
                      Last Updated
                    </span>
                  </div>
                  <div className="text-sm text-gray-900">
                    {formatDate(serviceCategory.updatedAt)}
                  </div>
                </div>
              )}

              {/* Services Count (if available) */}
              {serviceCategory.servicesCount !== undefined && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <Tag className="w-4 h-4 text-gray-500" />
                    <span className="text-sm font-medium text-gray-500">
                      Total Services
                    </span>
                  </div>
                  <div className="text-sm text-gray-900">
                    {serviceCategory.servicesCount} services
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

export default ServiceCategoryDetailModal;
