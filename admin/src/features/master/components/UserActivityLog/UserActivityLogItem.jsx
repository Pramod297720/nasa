import React from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronRight, CheckCircle, XCircle } from "lucide-react";

const UserActivityLogItem = ({ log }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const getMethodColor = (method) => {
    const colors = {
      GET: "bg-blue-100 text-blue-800",
      POST: "bg-green-100 text-green-800",
      PUT: "bg-yellow-100 text-yellow-800",
      PATCH: "bg-orange-100 text-orange-800",
      DELETE: "bg-red-100 text-red-800",
    };
    return colors[method] || "bg-gray-100 text-gray-800";
  };

  return (
    <Card className="p-4 mb-3 hover:shadow-md transition-shadow">
      {/* Main Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className="font-semibold text-gray-900 truncate">
              {log.user?.name || "Unknown User"}
            </span>
            <Badge variant="outline" className={getMethodColor(log.method)}>
              {log.method}
            </Badge>
            {log.success ? (
              <Badge
                variant="outline"
                className="bg-green-50 text-green-700 border-green-200"
              >
                <CheckCircle className="w-3 h-3 mr-1" />
                Success
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="bg-red-50 text-red-700 border-red-200"
              >
                <XCircle className="w-3 h-3 mr-1" />
                Failed
              </Badge>
            )}
            <span className="text-sm text-gray-500">{log.statusCode}</span>
          </div>
          <p className="text-sm text-gray-600 truncate mb-1">
            <span className="font-medium">Endpoint:</span> {log.endpoint}
          </p>
          <p className="text-xs text-gray-500">{formatDate(log.timestamp)}</p>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1">
          {log.tags?.map((tag, index) => (
            <Badge key={index} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </div>

      {/* Collapsible Details */}
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800 font-medium">
          {isOpen ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
          View Details
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3 space-y-3">
          {/* User Info */}
          <div className="bg-gray-50 rounded p-3">
            <h4 className="text-sm font-semibold text-gray-700 mb-2">
              User Information
            </h4>
            <div className="text-xs space-y-1">
              <p>
                <span className="font-medium">User ID:</span>{" "}
                {log.user?._id || "N/A"}
              </p>
              <p>
                <span className="font-medium">Email:</span>{" "}
                {log.user?.email || "N/A"}
              </p>
              <p>
                <span className="font-medium">IP Address:</span>{" "}
                {log.ip || "N/A"}
              </p>
            </div>
          </div>

          {/* Request Data */}
          {log.requestData && (
            <div className="bg-blue-50 rounded p-3">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">
                Request Data
              </h4>
              <pre className="text-xs bg-white p-2 rounded border overflow-x-auto">
                {JSON.stringify(log.requestData, null, 2)}
              </pre>
            </div>
          )}

          {/* Old Data */}
          {log.oldData && (
            <div className="bg-yellow-50 rounded p-3">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">
                Old Data
              </h4>
              <pre className="text-xs bg-white p-2 rounded border overflow-x-auto max-h-60 overflow-y-auto">
                {JSON.stringify(log.oldData, null, 2)}
              </pre>
            </div>
          )}

          {/* New Data */}
          {log.newData && (
            <div className="bg-green-50 rounded p-3">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">
                New Data
              </h4>
              <pre className="text-xs bg-white p-2 rounded border overflow-x-auto max-h-60 overflow-y-auto">
                {JSON.stringify(log.newData, null, 2)}
              </pre>
            </div>
          )}

          {/* Error Data */}
          {!log.success && log.error && (
            <div className="bg-red-50 rounded p-3">
              <h4 className="text-sm font-semibold text-red-700 mb-2">
                Error Details
              </h4>
              <pre className="text-xs bg-white p-2 rounded border overflow-x-auto text-red-600">
                {JSON.stringify(log.error, null, 2)}
              </pre>
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
};

export default UserActivityLogItem;
