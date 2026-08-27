import React, { useRef, useEffect, useState } from "react";
import { Upload, X, Camera } from "lucide-react";
import axios from "axios";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const MediaUploader = ({
  value,
  onChange,
  uploadButtonText = "Choose File To Upload",
  fileCount = 1,
  width,
  maxFileSizeMB = null, // Default: no limit
  allowCamera = false,
  fileTypes = [
    "image/*",
    "video/*",
    ".doc",
    ".docx",
    ".xml",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
}) => {
  console.log("FILE VALUE:", value, allowCamera && "payment qr"); // []
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [tempFiles, setTempFiles] = useState([]);

  const [uploadedFiles, setUploadedFiles] = useState(
    value ? (Array.isArray(value) ? value : [value]) : []
  );

  // Check if device is mobile
  const isMobileDevice = () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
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

    await processAndUploadFiles(files);
  };

  const handleCameraCapture = async (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    await processAndUploadFiles(files);

    // Reset camera input
    if (cameraInputRef.current) {
      cameraInputRef.current.value = "";
    }
  };

  const processAndUploadFiles = async (files) => {
    const newTempFiles = files.map((file) => ({
      name: file.name,
      type: file.type,
      size: file.size,
      preview: URL.createObjectURL(file),
      isTemp: true,
    }));

    setTempFiles(newTempFiles);
    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const endpoint =
        files.length > 1
          ? `${API_BASE_URL}/upload/multiple`
          : `${API_BASE_URL}/upload`;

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
          resourceType: fileData.resourceType,
          altText: fileData.altText || "",
          format: fileData.format,
          width: fileData.width,
          height: fileData.height,
          size: fileData.size,
          createdAt: fileData.createdAt,
          thumbnail: fileData.thumbnail,
          name: files[0].name,
        };
        setUploadedFiles((prevFiles) => [...prevFiles, uploadedFile]);
        onChange(
          fileCount === 1 ? [uploadedFile] : [...uploadedFiles, uploadedFile]
        );
      } else {
        const uploaded = response.data.data.map((file) => ({
          url: file.fileUrl,
          publicId: file.publicId,
          format: file.format,
          width: file.width,
          height: file.height,
          size: file.size,
          createdAt: file.createdAt,
          thumbnail: file.thumbnail,
          resourceType: file.type || "image",
          altText: "",
          name: file.name,
        }));
        setUploadedFiles((prevFiles) => [...prevFiles, ...uploaded]);
        onChange(
          fileCount === 1 ? uploaded[0] : [...uploadedFiles, ...uploaded]
        );
      }
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
      setTempFiles([]);
      newTempFiles.forEach((file) => URL.revokeObjectURL(file.preview));
    }
  };

  const handleRemoveFile = (file) => {
    const filtered = uploadedFiles.filter((f) => f.publicId !== file.publicId);
    setUploadedFiles(filtered);
    onChange(fileCount === 1 ? [] : filtered);

    // Reset file input so user can re-upload the same file
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (cameraInputRef?.current) {
      cameraInputRef.current.value = "";
    }
  };

  const handleAltTextChange = (index, newText) => {
    const updated = uploadedFiles.map((file, i) => {
      if (i === index) {
        return {
          ...file,
          altText: newText,
        };
      }
      return file;
    });
    setUploadedFiles(updated);
    onChange(fileCount === 1 ? updated[0] : updated);
  };

  const triggerCamera = () => {
    if (cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  };

  const renderPreview = (file, index) => {
    const isImage =
      file.url?.match(/.(jpeg|jpg|gif|png|webp)$/i) ||
      file.type?.startsWith("image/");
    const isVideo =
      file.url?.includes(".mp4") ||
      file.url?.includes(".webm") ||
      file.type?.startsWith("video/");
    const previewUrl = file.isTemp ? file.preview : file.url;
    return (
      <div className="min-w-[250px] max-w-[250px] border border-gray-200 rounded-lg p-3 flex flex-col space-y-3 relative group">
        <div className="flex justify-end items-center">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-red-500 hover:text-red-700"
            onClick={() => handleRemoveFile(file)}
            disabled={uploading && file.isTemp}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-md">
          {isImage ? (
            <img
              src={previewUrl}
              alt={file.altText || "Preview"}
              className={cn(
                "w-full h-full object-contain transition-opacity duration-300",
                uploading && file.isTemp && "opacity-50"
              )}
            />
          ) : isVideo ? (
            <video
              src={previewUrl}
              controls
              className={cn(
                "w-full h-full object-contain transition-opacity duration-300",
                uploading && file.isTemp && "opacity-50"
              )}
            />
          ) : (
            <div
              className={cn(
                "w-full h-full flex items-center justify-center bg-gray-100 transition-opacity duration-300",
                uploading && file.isTemp && "opacity-50"
              )}
            >
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-blue-500 hover:text-blue-700"
              >
                View File
              </a>
            </div>
          )}
          {uploading && file.isTemp && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800 bg-opacity-75 text-white p-4 rounded-md">
              <Progress value={uploadProgress} className="w-full" />
              <span className="mt-2 text-sm">
                Uploading... {uploadProgress}%
              </span>
            </div>
          )}
        </div>

        <input
          className="text-sm px-3 py-2 rounded border border-gray-300 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter alt text"
          value={file.altText || ""}
          onChange={(e) => handleAltTextChange(index, e.target.value)}
          disabled={uploading && file.isTemp}
        />
        {file.size && (
          <p className="text-xs text-gray-500 text-center">
            {formatFileSize(file.size)}
          </p>
        )}
      </div>
    );
  };

  return (
    <div
      className={`${
        width ? `max-w-[${width}px]` : "w-full max-w-full"
      } w-full min-w-0 min-h-[300px] max-h-[400px] flex flex-col items-center justify-start border border-dashed border-gray-300 p-4 rounded-lg`}
    >
      <div className="w-full max-w-full min-w-0 flex flex-col items-center gap-4 h-full">
        <div className="flex flex-col  gap-2 w-full max-w-xs">
          <Button
            type="button"
            variant="outline"
            className="w-full flex-shrink-0"
            disabled={
              uploading ||
              (fileCount > 0 &&
                uploadedFiles.length + tempFiles.length >= fileCount)
            }
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="mr-2 h-4 w-4" />
            {uploadButtonText}
          </Button>

          {allowCamera && (
            <Button
              type="button"
              variant="outline"
              className="w-full flex-shrink-0"
              disabled={
                uploading ||
                (fileCount > 0 &&
                  uploadedFiles.length + tempFiles.length >= fileCount)
              }
              onClick={triggerCamera}
            >
              <Camera className="mr-2 h-4 w-4" />
              Take Photo
            </Button>
          )}
        </div>

        {/* Regular file input */}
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

        {/* Camera-specific input - opens native camera on mobile */}
        {allowCamera && (
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment" // Prefer rear camera on mobile
            disabled={
              uploading ||
              (fileCount > 0 &&
                uploadedFiles.length + tempFiles.length >= fileCount)
            }
            className="hidden"
            onChange={handleCameraCapture}
          />
        )}

        {maxFileSizeMB && (
          <p className="text-xs text-gray-500 text-center -mt-2">
            Maximum file size: {maxFileSizeMB}MB
          </p>
        )}

        <div className="w-full h-full min-h-0 overflow-x-auto overflow-y-hidden pb-2 scrollbar-sm">
          <div className="flex gap-4 h-full w-max">
            {uploadedFiles.map((file, index) => renderPreview(file, index))}
            {tempFiles.map((file, index) => renderPreview(file, index))}
          </div>

          {uploadedFiles.length === 0 &&
            tempFiles.length === 0 &&
            !uploading && (
              <div className="text-center py-8 h-full flex flex-col items-center justify-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2 text-sm text-gray-500">
                  No files uploaded yet.{" "}
                  {allowCamera
                    ? "Click the buttons above to upload or take a photo."
                    : "Click the button above to upload."}
                </p>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default MediaUploader;
