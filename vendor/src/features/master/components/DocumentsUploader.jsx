import React, { useRef, useEffect, useState } from "react";
import { Upload, X } from "lucide-react";
import axios from "axios";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function FileLink({ publicId }) {
  const [signedUrl, setSignedUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const generateLink = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/upload/get-signedurl`, {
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
      {signedUrl ? (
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

const DocumentsUploader = ({
  value,
  onChange,
  uploadButtonText = "Choose Document(s) To Upload",
  fileCount = 3,
  width,
  fileTypes = ["image/*", "application/pdf"],
  disableVerifiedToggle = false,
  documentTypes = [
    {
      value: "Other",
      name: "Other",
      disabled: false,
    },
  ],
}) => {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedDocs, setUploadedDocs] = useState(
    value ? (Array.isArray(value) ? value : [value]) : []
  );

  useEffect(() => {
    if (value) {
      const files = Array.isArray(value) ? value : [value];
      setUploadedDocs(files);
    } else {
      setUploadedDocs([]);
    }
  }, [value]);

  const handleFileChange = async (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("files", file));

      const endpoint =
        files.length > 1
          ? `${API_BASE_URL}/api/upload/multiple`
          : `${API_BASE_URL}/api/upload`;

      const response = await axios.post(endpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(progress);
        },
      });

      const newFiles = (
        Array.isArray(response.data.data)
          ? response.data.data
          : [response.data.data]
      ).map((file, idx) => ({
        url: file.fileUrl,
        publicId: file.publicId,
        resourceType: file.resourceType || "raw",
        name: file.name,
        type: "Other",
        verified: false,
        createdAt: new Date(),
      }));

      const allFiles = [...uploadedDocs, ...newFiles].slice(0, fileCount);
      setUploadedDocs(allFiles);
      onChange(allFiles);
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = (file) => {
    const filtered = uploadedDocs.filter((f) => f.publicId !== file.publicId);
    setUploadedDocs(filtered);
    onChange(fileCount === 1 ? null : filtered);
  };

  const handleUpdateField = (index, key, value) => {
    const updated = uploadedDocs.map((doc, i) =>
      i === index ? { ...doc, [key]: value } : doc
    );
    setUploadedDocs(updated);
    onChange(updated);
  };

  return (
    <div
      className={`$${width ? `max-w-[${width}px]` : "w-full max-w-full"} w-full min-w-0 overflow-hidden min-h-[360px] max-h-[360px] flex flex-col items-center justify-start border border-dashed border-gray-300 p-4 rounded-lg`}
    >
      <div className="w-full flex flex-col items-center gap-4">
        <Button
          type="button"
          variant="outline"
          className="w-full max-w-xs"
          disabled={uploading || uploadedDocs.length >= fileCount}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="mr-2 h-4 w-4" />
          {uploadButtonText}
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          multiple={fileCount > 1}
          accept={fileTypes.join(",")}
          disabled={uploading || uploadedDocs.length >= fileCount}
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="flex gap-4 flex-wrap w-full justify-start">
          {uploadedDocs.map((file, index) => (
            <div
              key={file.publicId || index}
              className="border rounded p-3 w-[240px] space-y-2 relative group"
            >
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-red-500 hover:text-red-700"
                  onClick={() => handleRemoveFile(file)}
                  disabled={uploading}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="aspect-video w-full bg-gray-100 rounded overflow-hidden">
                {file.resourceType === "image" ? (
                  <img
                    src={file.url}
                    alt="preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <FileLink publicId={file.publicId} />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm mb-1">Type</label>
                <Select
                  value={file.type}
                  onValueChange={(val) => handleUpdateField(index, "type", val)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {documentTypes.map((type) => (
                      <SelectItem
                        key={type.value}
                        value={type.value}
                        disabled={type.disabled}
                      >
                        {type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm">Verified</label>
                {disableVerifiedToggle ? (
                  <span
                    className={`text-sm font-medium ${
                      file.verified ? "text-green-600" : "text-red-500"
                    }`}
                  >
                    {file.verified ? "Verified" : "Not Verified"}
                  </span>
                ) : (
                  <Switch
                    checked={file.verified}
                    onCheckedChange={(val) =>
                      handleUpdateField(index, "verified", val)
                    }
                    disabled={disableVerifiedToggle}
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        {uploadedDocs.length === 0 && !uploading && (
          <div className="text-center py-8">
            <Upload className="mx-auto h-12 w-12 text-gray-400" />
            <p className="mt-2 text-sm text-gray-500">
              No documents uploaded yet. Click the button above.
            </p>
          </div>
        )}

        {uploading && (
          <div className="w-full">
            <Progress value={uploadProgress} />
            <p className="text-sm mt-2 text-center">
              Uploading... {uploadProgress}%
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentsUploader;
