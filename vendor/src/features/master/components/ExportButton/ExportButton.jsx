import React, { useState } from "react";
import * as XLSX from "xlsx";
import { Download, ChevronDown } from "lucide-react";
import { FaFileExcel } from "react-icons/fa";

// Reusable Export Button Component
const ExportButton = ({
  data,
  filename = "export",
  excludeColumns = [],
  customFlatten = null,
  arrayHandling = "comma", // 'comma' or 'columns'
}) => {
  const [isOpen, setIsOpen] = useState(false);

  // Generic function to flatten any nested object
  const flattenObject = (obj, parentKey = "", result = {}) => {
    for (let key in obj) {
      if (!obj.hasOwnProperty(key)) continue;

      const newKey = parentKey ? `${parentKey}_${key}` : key;
      const value = obj[key];

      if (value === null || value === undefined) {
        result[newKey] = "";
      } else if (Array.isArray(value)) {
        // Handle arrays based on strategy
        if (arrayHandling === "comma") {
          // If array of objects, extract names or first property
          if (value.length > 0 && typeof value[0] === "object") {
            const names = value.map(
              (item) =>
                item.name || item.title || item.label || JSON.stringify(item)
            );
            result[newKey] = names.join(", ");
          } else {
            // Array of primitives
            result[newKey] = value.join(", ");
          }
        } else if (arrayHandling === "columns") {
          // Create separate columns for each array item
          value.forEach((item, index) => {
            if (typeof item === "object") {
              flattenObject(item, `${newKey}_${index + 1}`, result);
            } else {
              result[`${newKey}_${index + 1}`] = item;
            }
          });
        }
      } else if (typeof value === "object" && value.constructor === Object) {
        // Recursively flatten nested objects
        flattenObject(value, newKey, result);
      } else if (typeof value === "boolean") {
        result[newKey] = value ? "Yes" : "No";
      } else {
        result[newKey] = value;
      }
    }
    return result;
  };

  const processData = (rawData) => {
    // Use custom flatten function if provided
    if (customFlatten) {
      return customFlatten(rawData);
    }

    // Default: flatten all objects
    return rawData.map((item) => {
      const flattened = flattenObject(item);

      // Remove excluded columns
      excludeColumns.forEach((col) => {
        delete flattened[col];
      });

      return flattened;
    });
  };

  const handleExportExcel = () => {
    const processedData = processData(data);

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(processedData);

    // Auto-size columns
    const maxWidth = 50;
    const columns = Object.keys(processedData[0] || {});
    worksheet["!cols"] = columns.map((key) => ({
      wch: Math.min(
        Math.max(
          key.length,
          ...processedData.map((row) => String(row[key] || "").length)
        ),
        maxWidth
      ),
    }));

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data");

    // Generate Excel file and trigger download
    XLSX.writeFile(workbook, `${filename}.xlsx`);
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded-lg shadow transition-colors"
      >
        <Download size={18} />
        Export
        <ChevronDown
          size={16}
          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
            <button
              onClick={handleExportExcel}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center gap-2 rounded-lg"
            >
              <FaFileExcel className="w-5 h-5 text-green-600" />
              <span className="text-gray-700 font-medium">Export to Excel</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ExportButton;
