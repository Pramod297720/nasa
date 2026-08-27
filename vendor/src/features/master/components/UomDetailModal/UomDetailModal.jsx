import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Hash, Type, Tag } from "lucide-react";

const UomDetailModal = ({ isOpen, onClose, uom }) => {
  if (!uom) return null;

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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Unit of Measure Details
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* UOM Basic Info */}
          <div className="space-y-4">
            <div>
              <span className="text-sm font-medium text-gray-500">
                UOM Name
              </span>
              <div className="text-lg font-semibold text-gray-900 mt-1">
                {uom.name || "N/A"}
              </div>
            </div>

            <div>
              <span className="text-sm font-medium text-gray-500">Status</span>
              <div className="mt-1">
                <Badge
                  variant={uom.status === "active" ? "default" : "secondary"}
                  className={
                    uom.status === "active"
                      ? "bg-green-100 text-green-800 hover:bg-green-100"
                      : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                  }
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                      uom.status === "active" ? "bg-green-400" : "bg-gray-400"
                    }`}
                  ></span>
                  {uom.status === "active" ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>

            {uom.description && (
              <div>
                <span className="text-sm font-medium text-gray-500">
                  Description
                </span>
                <div className="text-gray-900 mt-1">{uom.description}</div>
              </div>
            )}
          </div>

          {/* UOM Specifications */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              UOM Specifications
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Code */}
              <div>
                <span className="text-sm font-medium text-gray-500">Code</span>
                <div className="flex items-center gap-2 mt-1">
                  <Hash className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-900 font-mono bg-gray-50 px-2 py-1 rounded">
                    {uom.code || "N/A"}
                  </span>
                </div>
              </div>

              {/* Symbol */}
              <div>
                <span className="text-sm font-medium text-gray-500">
                  Symbol
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <Tag className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-900 font-mono bg-gray-50 px-2 py-1 rounded">
                    {uom.symbol || "N/A"}
                  </span>
                </div>
              </div>

              {/* Type */}
              {uom.uomType && (
                <div>
                  <span className="text-sm font-medium text-gray-500">
                    UOM Type
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <Type className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-900">{uom.uomType}</span>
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

export default UomDetailModal;
