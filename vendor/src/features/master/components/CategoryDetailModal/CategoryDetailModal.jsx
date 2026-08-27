import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Image as ImageIcon } from "lucide-react";

const CategoryDetailModal = ({ isOpen, onClose, category }) => {
  if (!category) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <div className="max-w-2xl max-h-[90vh]  overflow-y-auto px-6">
        <DialogContent className="">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-gray-900">
              Category Details
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Category Image and Basic Info */}
            <div className="flex flex-col sm:flex-row gap-6">
              {/* Image Section */}
              <div className="flex-shrink-0">
                {category.image?.url ? (
                  <div className="relative">
                    <img
                      src={category.image.url}
                      alt={category.image.altText || "Category"}
                      className="w-32 h-32 rounded-lg object-cover border-2 border-gray-200"
                      onError={(e) => {
                        e.target.src = "/assets/default.png";
                      }}
                    />
                    {category.image.altText && (
                      <div className="mt-2 text-xs text-gray-500 text-center">
                        {category.image.altText}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-32 h-32 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center border-2 border-gray-200">
                    <div className="text-center">
                      <ImageIcon className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                      <span className="text-xs text-blue-600 font-medium">
                        No Image
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Basic Info */}
              <div className="flex-1 space-y-4">
                <div>
                  <span className="text-sm font-medium text-gray-500">
                    Category Name
                  </span>
                  <div className="text-lg font-semibold text-gray-900 mt-1">
                    {category.name || "N/A"}
                  </div>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-500">
                    Status
                  </span>
                  <div className="mt-1">
                    <Badge
                      variant={
                        category.status === "active" ? "default" : "secondary"
                      }
                      className={
                        category.status === "active"
                          ? "bg-green-100 text-green-800 hover:bg-green-100"
                          : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                      }
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          category.status === "active"
                            ? "bg-green-400"
                            : "bg-gray-400"
                        }`}
                      ></span>
                      {category.status === "active" ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>

                {category.description && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">
                      Description
                    </span>
                    <div className="text-gray-900 mt-1">
                      {category.description}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </div>
    </Dialog>
  );
};

export default CategoryDetailModal;
