import React, { useRef, useEffect, useState } from "react";
import axios from "axios";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Upload, X, CheckCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const VendorDocumentUploader = ({
  value,
  onChange,
  uploadButtonText = "Choose Document To Upload",
  fileCount = 1,
  width,
  documentTypes = ["Other"],
  needsVerification = false,
  fileTitle = "Document",
  maxFileSizeMB = null, // Default: no limit
  fileTypes = [
    ".jpeg",
    ".jpg",
    ".png",
    ".pdf",
    ".doc",
    ".docx",
    ".xls",
    ".xlsx",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  apiEndpoint = `${API_BASE_URL}/upload`,
}) => {
  console.log("DocumentUploader RENDER", { value, documentTypes });
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [tempFiles, setTempFiles] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState(
    value ? (Array.isArray(value) ? value : [value]) : []
  );
  const [selectedDocType, setSelectedDocType] = useState("");

  // Rejection modal state
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [fileToReject, setFileToReject] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Format document type for display (e.g., businessLicense → Business License)
  const formatDocType = (type) => {
    return type
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  };

  // Format file size for display
  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  useEffect(() => {
    if (value) {
      const files = Array.isArray(value) ? value : [value];
      setUploadedFiles(files);
    } else {
      setUploadedFiles([]);
    }
  }, [value]);

  const handleFileChange = async (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    // File size validation
    if (maxFileSizeMB) {
      const maxSizeBytes = maxFileSizeMB * 1024 * 1024; // Convert MB to bytes
      const oversizedFiles = files.filter((file) => file.size > maxSizeBytes);

      if (oversizedFiles.length > 0) {
        const fileNames = oversizedFiles.map((f) => f.name).join(", ");
        alert(
          `The following files exceed the ${maxFileSizeMB}MB size limit: ${fileNames}`
        );
        event.target.value = ""; // Clear the input
        return;
      }
    }

    console.log("UPLAODING FILE SEE DOC TYPE:", selectedDocType);
    const newTempFiles = files.map((file) => ({
      name: file.name,
      type: file.type,
      size: file.size,
      preview: URL.createObjectURL(file),
      isTemp: true,
      isUploading: true,
      docType:
        documentTypes && documentTypes.length > 0 ? selectedDocType : null,
    }));

    setTempFiles(newTempFiles);
    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const endpoint =
        files.length > 1 ? `${apiEndpoint}/multiple` : apiEndpoint;

      const response = await axios.post(endpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(progress);
        },
      });

      if (files.length === 1) {
        const fileData = response.data.data;
        const uploadedFile = {
          url: fileData.fileUrl,
          publicId: fileData.publicId,
          resourceType: "raw",
          format: fileData.format,
          size: fileData.size,
          createdAt: fileData.createdAt,
          name: files[0].name,
          ...(documentTypes &&
            documentTypes.length > 0 && { type: selectedDocType }),
        };
        setUploadedFiles((prevFiles) => [...prevFiles, uploadedFile]);
        onChange(
          fileCount === 1 ? uploadedFile : [...uploadedFiles, uploadedFile]
        );
        setSelectedDocType(""); // Clear selected doc type after upload
      } else {
        const uploaded = response.data.data.map((file, index) => ({
          url: file.fileUrl,
          publicId: file.publicId,
          resourceType: "raw",
          format: file.format,
          size: file.size,
          createdAt: file.createdAt,
          name: files[index].name,
          ...(documentTypes &&
            documentTypes.length > 0 && { type: selectedDocType }),
        }));
        setUploadedFiles((prevFiles) => [...prevFiles, ...uploaded]);
        onChange([...uploadedFiles, ...uploaded]);
        setSelectedDocType(""); // Clear selected doc type after upload
      }
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setUploading(false);
      setTempFiles([]);
      newTempFiles.forEach((file) => URL.revokeObjectURL(file.preview));
    }
  };

  const handleRemoveFile = (file) => {
    // add a confirmation dialog here
    if (!window.confirm("Are you sure you want to delete this file?")) {
      return;
    }
    setUploading(false);

    const filtered = uploadedFiles.filter((f) => f.publicId !== file.publicId);
    setUploadedFiles(filtered);
    onChange(fileCount === 1 ? null : filtered);
  };

  const handleDocTypeChange = (value) => {
    setSelectedDocType(value);
  };

  const handleRejectDocument = (file) => {
    console.log("Opening reject modal for file:", file);
    setFileToReject(file);
    setRejectionReason("");
    setIsRejectModalOpen(true);
  };

  const handleConfirmReject = () => {
    console.log("Confirming rejection with reason:", rejectionReason);

    if (!rejectionReason.trim()) {
      alert("Please provide a rejection reason");
      return;
    }

    const updatedFiles = uploadedFiles.map((f) =>
      f.publicId === fileToReject.publicId
        ? {
            ...f,
            verified: false,
            verifiedAt: null,
            rejectedAt: new Date().toISOString(),
            rejectionReason: rejectionReason.trim(),
          }
        : f
    );

    console.log("Updated files after rejection:", updatedFiles);

    setUploadedFiles(updatedFiles);
    onChange(fileCount === 1 ? updatedFiles[0] : updatedFiles);

    // Close modal and reset
    setIsRejectModalOpen(false);
    setFileToReject(null);
    setRejectionReason("");
  };

  console.log("Selected document type:", selectedDocType);

  const renderPreview = (file) => {
    return (
      <div className="min-w-[250px] bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all relative">
        {/* Uploading Overlay */}
        {file.isUploading && (
          <div className="absolute inset-0 bg-white dark:bg-gray-800 bg-opacity-90 dark:bg-opacity-90 rounded-lg flex items-center justify-center z-10">
            <div className="flex flex-col items-center gap-2">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="text-sm text-gray-600 dark:text-gray-300">Uploading...</span>
              {uploadProgress > 0 && (
                <div className="w-20 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Top: Icon and File Info */}
        <div className="flex items-center gap-3 mb-3">
          {/* File Icon */}
          <div className="h-10 w-10 flex items-center justify-center rounded bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 flex-shrink-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 text-gray-400 dark:text-gray-300"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
            </svg>
          </div>

          {/* File Name & Type */}
          <div className="min-w-0 flex-1">
            <p
              className="text-sm font-semibold text-gray-900 dark:text-white truncate"
              title={file.name}
            >
              {file.name}
            </p>
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              {documentTypes && documentTypes.length > 0 ? (
                (file.docType || file.type) && (
                  <span>{formatDocType(file.docType || file.type)}</span>
                )
              ) : (
                <span>{fileTitle}</span>
              )}
              {file.size && (
                <>
                  <span>•</span>
                  <span>{formatFileSize(file.size)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Verification Status - Only show if needsVerification is true */}
        {needsVerification && (
          <div className="mb-3">
            {(() => {
              console.log("File verification status:", {
                publicId: file.publicId,
                verified: file.verified,
                rejectedAt: file.rejectedAt,
                rejectionReason: file.rejectionReason,
                verifiedAt: file.verifiedAt,
              });
              return null;
            })()}
            {file.verified ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded-full flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" />
                    Approved
                  </span>
                  {file.verifiedAt && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(file.verifiedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            ) : file.rejectedAt ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-2 py-1 rounded-full flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    Rejected
                  </span>
                  {file.rejectedAt && (
                    <span className="text-xs text-gray-500">
                      {new Date(file.rejectedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                {file.rejectionReason && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded p-2">
                    <p className="text-xs font-medium text-red-800 dark:text-red-200 mb-1">
                      Rejection Reason:
                    </p>
                    <p className="text-xs text-red-700 dark:text-red-300">
                      {file.rejectionReason}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-yellow-600 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-900/30 px-2 py-1 rounded-full">
                    Pending Review
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 hover:bg-green-50 dark:hover:bg-green-900/30 border-green-300 dark:border-green-700"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log("Approving document:", file);
                      const updatedFiles = uploadedFiles.map((f) =>
                        f.publicId === file.publicId
                          ? {
                              ...f,
                              verified: true,
                              verifiedAt: new Date().toISOString(),
                              rejectedAt: null,
                              rejectionReason: null,
                            }
                          : f
                      );
                      console.log(
                        "Updated files after approval:",
                        updatedFiles
                      );
                      setUploadedFiles(updatedFiles);
                      onChange(
                        fileCount === 1 ? updatedFiles[0] : updatedFiles
                      );
                    }}
                  >
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Approve
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 border-red-300"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleRejectDocument(file);
                    }}
                  >
                    <XCircle className="h-3 w-3 mr-1" />
                    Reject
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between gap-2">
          <FileLink publicId={file.publicId} file={file} />

          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 cursor-pointer text-red-500 hover:text-white hover:bg-red-500 dark:text-red-400 dark:hover:text-white dark:hover:bg-red-600 rounded transition-colors"
            onClick={() => handleRemoveFile(file)}
            aria-label="Remove file"
          >
            <X className="h-4 w-4 mr-1" />
            Delete
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div
      className={cn(
        width ? `max-w-[${width}px]` : "w-full max-w-full",
        "min-w-0 overflow-hidden min-h-[360px] max-h-[500px] flex flex-col bg-gray-50/50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700"
      )}
    >
      <div className="w-full max-w-full min-w-0 flex flex-col gap-4 flex-1">
        <div className="w-full max-w-xs flex flex-col gap-2">
          {documentTypes && documentTypes.length > 0 && (
            <Select onValueChange={handleDocTypeChange} value={selectedDocType}>
              <SelectTrigger className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                <SelectValue placeholder="Select document type" />
              </SelectTrigger>
              <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                {documentTypes.map((type) => (
                  <SelectItem
                    key={type}
                    value={type}
                    className="dark:hover:bg-gray-700 dark:focus:bg-gray-700"
                    disabled={
                      fileCount > 1 &&
                      uploadedFiles.some((f) => f.type === type)
                    }
                  >
                    {formatDocType(type)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            type="button"
            variant="outline"
            className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:hover:bg-gray-600"
            disabled={
              uploading ||
              (fileCount > 0 &&
                uploadedFiles.length + tempFiles.length >= fileCount) ||
              (documentTypes &&
                documentTypes.length > 0 &&
                (!selectedDocType || selectedDocType === ""))
            }
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="mr-2 h-4 w-4" />
            {uploadButtonText}
          </Button>
          {maxFileSizeMB && (
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              Maximum file size: {maxFileSizeMB}MB
            </p>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple={fileCount > 1}
          accept={fileTypes.join(",")}
          disabled={
            uploading ||
            (fileCount > 0 &&
              uploadedFiles.length + tempFiles.length >= fileCount)
          }
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="w-full flex-1 overflow-y-auto">
          {uploadedFiles.length > 0 || tempFiles.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 p-1">
              {uploadedFiles.map((file, index) => (
                <div key={file.publicId || `uploaded-${index}`}>
                  {renderPreview(file)}
                </div>
              ))}
              {tempFiles.map((file, index) => (
                <div key={`temp-${index}`}>{renderPreview(file)}</div>
              ))}
            </div>
          ) : (
            !uploading && (
              <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 dark:text-gray-400">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                  <Upload className="h-8 w-8 text-gray-400 dark:text-gray-300" />
                </div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                  No documents uploaded
                </h3>
                <p className="mt-1 text-xs dark:text-gray-400">
                  Upload files by selecting a document type and clicking the
                  button.
                </p>
              </div>
            )
          )}
        </div>
      </div>

      {/* Rejection Modal */}
      <Dialog open={isRejectModalOpen} onOpenChange={setIsRejectModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Reject Document</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this document. This reason
              will be visible to the vendor.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="rejection-reason">Rejection Reason *</Label>
              <Textarea
                id="rejection-reason"
                placeholder="Enter the reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsRejectModalOpen(false);
                setFileToReject(null);
                setRejectionReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800"
              onClick={handleConfirmReject}
              disabled={!rejectionReason.trim()}
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

function FileLink({ publicId, file }) {
  const [signedUrl, setSignedUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const isPdf = file?.url?.endsWith(".pdf");
  const isImage = file?.url?.match(/\.(jpeg|jpg|png|webp)$/i);

  const generateLink = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/upload/get-signedurl`, {
        params: { file: publicId },
      });
      if (res.data?.signedUrl) {
        setSignedUrl(res.data.signedUrl);
      } else {
        alert("Failed to get signed URL");
      }
    } catch (error) {
      console.error("Error generating signed URL:", error);
      alert("Error generating signed URL");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {isImage ? (
        <a
          href={file.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium cursor-pointer text-blue-600 hover:text-blue-700"
        >
          View
        </a>
      ) : signedUrl ? (
        <a
          href={signedUrl}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          View
        </a>
      ) : (
        <button
          onClick={generateLink}
          disabled={loading}
          className="text-sm font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
        >
          {loading ? "Generating..." : "Generate Link"}
        </button>
      )}
    </div>
  );
}

export default VendorDocumentUploader;
