import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Hash, Tag, ExternalLink } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

const ServiceSubCategoryDetailModal = ({ isOpen, onClose, subCategory }) => {
  const navigate = useNavigate();

  if (!subCategory) return null;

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

  const handleViewServiceCategory = () => {
    navigate({ to: "/master/service-categories" });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <div className="max-w-2xl max-h-[90vh] overflow-y-auto px-6">
        <DialogContent className="">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-gray-900">
              Service Sub-Category Details
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Sub-Category Basic Info */}
            <div className="flex flex-col sm:flex-row gap-6">
              {/* Image Section */}
              <div className="flex-shrink-0">
                <div className="w-32 h-32 rounded-lg overflow-hidden border-2 border-gray-200">
                  {subCategory.image?.url ? (
                    <img
                      src={subCategory.image.url}
                      alt={subCategory.image.altText || "Sub-Category"}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = "none";
                        e.target.nextSibling.style.display = "flex";
                      }}
                    />
                  ) : null}
                  <div
                    className={`w-full h-full bg-gradient-to-br from-purple-50 to-pink-100 flex items-center justify-center ${subCategory.image?.url ? "hidden" : "flex"}`}
                  >
                    <div className="text-center">
                      <Tag className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                      <span className="text-xs text-purple-600 font-medium">
                        {subCategory.name?.charAt(0)?.toUpperCase() || "S"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Basic Info */}
              <div className="flex-1 space-y-4">
                <div>
                  <span className="text-sm font-medium text-gray-500">
                    Service Sub-Category Name
                  </span>
                  <div className="text-lg font-semibold text-gray-900 mt-1">
                    {subCategory.name || "N/A"}
                  </div>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-500">
                    Status
                  </span>
                  <div className="mt-1">
                    <Badge
                      variant={
                        subCategory.status === "active"
                          ? "default"
                          : "secondary"
                      }
                      className={
                        subCategory.status === "active"
                          ? "bg-green-100 text-green-800 hover:bg-green-100"
                          : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                      }
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          subCategory.status === "active"
                            ? "bg-green-400"
                            : "bg-gray-400"
                        }`}
                      ></span>
                      {subCategory.status === "active" ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>

                {subCategory.description && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">
                      Description
                    </span>
                    <div className="text-gray-900 mt-1">
                      {subCategory.description}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Parent Category Information */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Parent Service Category
              </h3>

              {subCategory.serviceCategory ? (
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0">
                        {subCategory.serviceCategory.image?.url ? (
                          <img
                            src={subCategory.serviceCategory.image.url}
                            alt={
                              subCategory.serviceCategory.image.altText ||
                              "Service Category"
                            }
                            className="w-12 h-12 rounded-lg object-cover"
                            onError={(e) => {
                              e.target.src = "/assets/default.png";
                            }}
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                            <span className="text-sm font-medium text-blue-600">
                              {subCategory.serviceCategory.name
                                ?.charAt(0)
                                ?.toUpperCase() || "C"}
                            </span>
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">
                          {subCategory.serviceCategory.name || "N/A"}
                        </div>
                        <div className="text-sm text-gray-500">
                          Parent Service Category
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleViewServiceCategory}
                      className="flex items-center space-x-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>View Service Categories</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-gray-500 text-sm">
                  No parent category assigned
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </div>
    </Dialog>
  );
};

export default ServiceSubCategoryDetailModal;
