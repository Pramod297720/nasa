// import React, { useRef, useEffect, useState } from "react";
// import { Upload, X } from "lucide-react";
// import axios from "axios";
// import { Progress } from "@/components/ui/progress";
// import { Button } from "@/components/ui/button";
// import { cn } from "@/lib/utils";

// const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// const MediaUploader = ({
//   value,
//   onChange,
//   uploadButtonText = "Choose File To Upload",
//   fileCount = 1,
//   width,
//   fileTypes = [
//     "image/*",
//     "video/*",
//     ".doc",
//     ".docx",
//     ".xml",
//     "application/msword",
//     "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
//   ],
// }) => {
//   const fileInputRef = useRef(null);
//   const [uploading, setUploading] = useState(false);
//   const [uploadProgress, setUploadProgress] = useState(0);
//   const [tempFiles, setTempFiles] = useState([]);

//   const [uploadedFiles, setUploadedFiles] = useState(
//     value ? (Array.isArray(value) ? value : [value]) : []
//   );

//   useEffect(() => {
//     if (value) {
//       const files = Array.isArray(value) ? value : [value];
//       setUploadedFiles(files);
//     } else {
//       setUploadedFiles([]);
//     }
//   }, [value]);

//   const handleFileChange = async (event) => {
//     const files = Array.from(event.target.files);
//     if (files.length === 0) return;

//     const newTempFiles = files.map((file) => ({
//       name: file.name,
//       type: file.type,
//       size: file.size,
//       preview: URL.createObjectURL(file),
//       isTemp: true,
//     }));

//     setTempFiles(newTempFiles);
//     setUploading(true);
//     setUploadProgress(0);

//     try {
//       const formData = new FormData();
//       files.forEach((file) => formData.append("files", file));

//       const endpoint =
//         files.length > 1
//           ? `${API_BASE_URL}/upload/multiple`
//           : `${API_BASE_URL}/upload`;

//       const response = await axios.post(endpoint, formData, {
//         headers: { "Content-Type": "multipart/form-data" },
//         onUploadProgress: (progressEvent) => {
//           const progress = Math.round(
//             (progressEvent.loaded * 100) / progressEvent.total
//           );
//           setUploadProgress(progress);
//         },
//       });

//       if (files.length === 1) {
//         const fileData = response.data.data;
//         const uploadedFile = {
//           url: fileData.fileUrl,
//           publicId: fileData.publicId,
//           resourceType: fileData.resourceType,
//           altText: fileData.altText || "",
//           format: fileData.format,
//           width: fileData.width,
//           height: fileData.height,
//           size: fileData.size,
//           createdAt: fileData.createdAt,
//           thumbnail: fileData.thumbnail,
//           name: files[0].name,
//         };
//         setUploadedFiles((prevFiles) => [...prevFiles, uploadedFile]);
//         onChange([...uploadedFiles, uploadedFile]);
//       } else {
//         const uploaded = response.data.data.map((file) => ({
//           url: file.fileUrl,
//           publicId: file.publicId,
//           format: file.format,
//           width: file.width,
//           height: file.height,
//           size: file.size,
//           createdAt: file.createdAt,
//           thumbnail: file.thumbnail,
//           resourceType: file.type || "image",
//           altText: "",
//           name: file.name,
//         }));
//         setUploadedFiles((prevFiles) => [...prevFiles, ...uploaded]);
//         onChange([...uploadedFiles, ...uploaded]);
//       }
//     } catch (error) {
//     } finally {
//       setUploading(false);
//       setTempFiles([]);
//       newTempFiles.forEach((file) => URL.revokeObjectURL(file.preview));
//     }
//   };

//   const handleRemoveFile = (file) => {
//     const filtered = uploadedFiles.filter((f) => f.publicId !== file.publicId);
//     setUploadedFiles(filtered);
//     onChange(fileCount === 1 ? null : filtered);
//   };

//   const handleAltTextChange = (index, newText) => {
//     const updated = uploadedFiles.map((file, i) => {
//       if (i === index) {
//         return {
//           ...file,
//           altText: newText,
//         };
//       }
//       return file;
//     });
//     setUploadedFiles(updated);

//     onChange(updated);
//   };

//   const renderPreview = (file, index) => {
//     const isImage =
//       file.url?.match(/.(jpeg|jpg|gif|png|webp)$/i) ||
//       file.type?.startsWith("image/");
//     const isVideo =
//       file.url?.includes(".mp4") ||
//       file.url?.includes(".webm") ||
//       file.type?.startsWith("video/");
//     const previewUrl = file.isTemp ? file.preview : file.url;
//     return (
//       <div className="min-w-[250px] max-w-[250px] border border-gray-200 rounded-lg p-3 flex flex-col space-y-3 relative group">
//         <div className="flex justify-end items-center">
//           <Button
//             variant="ghost"
//             size="icon"
//             className="h-8 w-8 text-red-500 hover:text-red-700"
//             onClick={(e) => {
//               e.preventDefault();
//               handleRemoveFile(file);
//             }}
//             disabled={uploading && file.isTemp}
//           >
//             <X className="h-4 w-4" />
//           </Button>
//         </div>

//         <div className="relative aspect-video w-full overflow-hidden rounded-md">
//           {isImage ? (
//             <img
//               src={previewUrl}
//               alt={file.altText || "Preview"}
//               className={cn(
//                 "w-full h-full object-cover transition-opacity duration-300",
//                 uploading && file.isTemp && "opacity-50"
//               )}
//             />
//           ) : isVideo ? (
//             <video
//               src={previewUrl}
//               controls
//               className={cn(
//                 "w-full h-full object-cover transition-opacity duration-300",
//                 uploading && file.isTemp && "opacity-50"
//               )}
//             />
//           ) : (
//             <div
//               className={cn(
//                 "w-full h-full flex items-center justify-center bg-gray-100 transition-opacity duration-300",
//                 uploading && file.isTemp && "opacity-50"
//               )}
//             >
//               <a
//                 href={previewUrl}
//                 target="_blank"
//                 rel="noreferrer"
//                 className="text-sm text-blue-500 hover:text-blue-700"
//               >
//                 View File
//               </a>
//             </div>
//           )}
//           {uploading && file.isTemp && (
//             <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-800 bg-opacity-75 text-white p-4 rounded-md">
//               <Progress value={uploadProgress} className="w-full" />
//               <span className="mt-2 text-sm">
//                 Uploading... {uploadProgress}%
//               </span>
//             </div>
//           )}
//         </div>

//         <input
//           className="text-sm px-3 py-2 rounded border border-gray-300 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
//           placeholder="Enter alt text"
//           value={file.altText || ""}
//           onChange={(e) => handleAltTextChange(index, e.target.value)}
//           disabled={uploading && file.isTemp}
//         />
//       </div>
//     );
//   };

//   return (
//     <div
//       className={`${
//         width ? `max-w-[${width}px]` : "w-full max-w-full"
//       } w-full min-w-0 min-h-[300px] max-h-[400px] flex flex-col items-center justify-start border border-dashed border-gray-300 p-4 rounded-lg`}
//     >
//       <div className="w-full max-w-full min-w-0 flex flex-col items-center gap-4 h-full">
//         <Button
//           type="button"
//           variant="outline"
//           className="w-full max-w-xs flex-shrink-0"
//           disabled={
//             uploading ||
//             (fileCount > 0 &&
//               uploadedFiles.length + tempFiles.length >= fileCount)
//           }
//           onClick={() => fileInputRef.current?.click()}
//         >
//           <Upload className="mr-2 h-4 w-4" />
//           {uploadButtonText}
//         </Button>

//         <input
//           ref={fileInputRef}
//           type="file"
//           multiple={fileCount > 1}
//           accept={fileTypes.join(",")}
//           disabled={
//             uploading ||
//             (fileCount > 0 &&
//               uploadedFiles.length + tempFiles.length >= fileCount)
//           }
//           className="hidden"
//           onChange={handleFileChange}
//         />

//         <div className="w-full h-full min-h-0 overflow-x-auto overflow-y-hidden pb-2 scrollbar-sm">
//           <div className="flex gap-4 h-full w-max">
//             {uploadedFiles.map((file, index) => renderPreview(file, index))}
//             {tempFiles.map((file, index) => renderPreview(file, index))}
//           </div>

//           {uploadedFiles.length === 0 &&
//             tempFiles.length === 0 &&
//             !uploading && (
//               <div className="text-center py-8 h-full flex flex-col items-center justify-center">
//                 <Upload className="mx-auto h-12 w-12 text-gray-400" />
//                 <p className="mt-2 text-sm text-gray-500">
//                   No files uploaded yet. Click the button above to upload.
//                 </p>
//               </div>
//             )}
//         </div>
//       </div>
//     </div>
//   );
// };

// export default MediaUploader;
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
  maxFileSizeMB = null,
  allowCamera = false,
  cameraMode = "environment", // 'environment' (rear), 'user' (front), or null for default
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
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [tempFiles, setTempFiles] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState(
    value ? (Array.isArray(value) ? value : [value]) : []
  );

  // Check camera availability
  const [cameraAvailable, setCameraAvailable] = useState(false);

  useEffect(() => {
    // Check if camera is available
    if (
      allowCamera &&
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia
    ) {
      setCameraAvailable(true);
    }
  }, [allowCamera]);

  useEffect(() => {
    if (value) {
      const files = Array.isArray(value) ? value : [value];
      setUploadedFiles(files);
    } else {
      setUploadedFiles([]);
    }
  }, [value]);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const validateFiles = (files) => {
    if (maxFileSizeMB) {
      const maxSizeBytes = maxFileSizeMB * 1024 * 1024;
      const oversizedFiles = files.filter((file) => file.size > maxSizeBytes);

      if (oversizedFiles.length > 0) {
        const fileNames = oversizedFiles.map((f) => f.name).join(", ");
        throw new Error(
          `The following files exceed the ${maxFileSizeMB}MB size limit: ${fileNames}`
        );
      }
    }

    // Check file count limit
    const totalFilesAfterUpload =
      uploadedFiles.length + tempFiles.length + files.length;
    if (fileCount > 0 && totalFilesAfterUpload > fileCount) {
      throw new Error(
        `You can only upload ${fileCount} file${fileCount > 1 ? "s" : ""}. Please remove some files first.`
      );
    }
  };

  const handleFileChange = async (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    try {
      validateFiles(files);
      await processAndUploadFiles(files);
    } catch (error) {
      alert(error.message);
      event.target.value = "";
    }
  };

  const handleCameraCapture = async (event) => {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;

    try {
      validateFiles(files);
      await processAndUploadFiles(files);
    } catch (error) {
      alert(error.message);
    } finally {
      // Reset camera input
      if (cameraInputRef.current) {
        cameraInputRef.current.value = "";
      }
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

      const uploadedFilesData =
        files.length === 1
          ? [
              {
                url: response.data.data.fileUrl,
                publicId: response.data.data.publicId,
                resourceType: response.data.data.resourceType,
                altText: response.data.data.altText || "",
                format: response.data.data.format,
                width: response.data.data.width,
                height: response.data.data.height,
                size: response.data.data.size,
                createdAt: response.data.data.createdAt,
                thumbnail: response.data.data.thumbnail,
                name: files[0].name,
              },
            ]
          : response.data.data.map((file, index) => ({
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
              name: files[index].name,
            }));

      const newUploadedFiles = [...uploadedFiles, ...uploadedFilesData];
      setUploadedFiles(newUploadedFiles);

      // Handle onChange based on fileCount
      if (fileCount === 1) {
        onChange(uploadedFilesData[0]);
      } else {
        onChange(newUploadedFiles);
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      setTempFiles([]);
      // Clean up object URLs
      newTempFiles.forEach((file) => URL.revokeObjectURL(file.preview));

      // Reset file inputs
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveFile = (file) => {
    const filtered = uploadedFiles.filter((f) => f.publicId !== file.publicId);
    setUploadedFiles(filtered);

    if (fileCount === 1) {
      onChange(null);
    } else {
      onChange(filtered);
    }

    // Reset inputs
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef?.current) cameraInputRef.current.value = "";
  };

  const handleAltTextChange = (index, newText) => {
    const updated = uploadedFiles.map((file, i) =>
      i === index ? { ...file, altText: newText } : file
    );

    setUploadedFiles(updated);

    if (fileCount === 1) {
      onChange(updated[0] || null);
    } else {
      onChange(updated);
    }
  };

  const triggerCamera = () => {
    if (cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const renderPreview = (file, index) => {
    const isImage =
      file.url?.match(/\.(jpeg|jpg|gif|png|webp|avif)$/i) ||
      file.type?.startsWith("image/");
    const isVideo =
      file.url?.match(/\.(mp4|webm|ogg|mov)$/i) ||
      file.type?.startsWith("video/");
    const previewUrl = file.isTemp ? file.preview : file.url;

    return (
      <div className="min-w-[250px] max-w-[250px] border border-gray-200 rounded-lg p-3 flex flex-col space-y-3 relative group">
        <div className="flex justify-end items-center">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
            onClick={() => handleRemoveFile(file)}
            disabled={uploading && file.isTemp}
            type="button"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="relative aspect-video w-full overflow-hidden rounded-md bg-gray-100">
          {isImage ? (
            <img
              src={previewUrl}
              alt={file.altText || "Preview"}
              className={cn(
                "w-full h-full object-contain transition-opacity duration-300",
                uploading && file.isTemp && "opacity-50"
              )}
              onError={(e) => {
                // Fallback for broken images
                e.target.style.display = "none";
                e.target.nextSibling.style.display = "flex";
              }}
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
              <div className="text-center">
                <div className="text-2xl mb-2">📄</div>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-blue-500 hover:text-blue-700 underline"
                >
                  View File
                </a>
              </div>
            </div>
          )}

          {/* Fallback for broken images */}
          {isImage && (
            <div
              className="hidden w-full h-full flex items-center justify-center bg-gray-100"
              style={{ display: "none" }}
            >
              <div className="text-center text-gray-500">
                <div className="text-2xl mb-2">🖼️</div>
                <span className="text-sm">Image not available</span>
              </div>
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

        <div className="space-y-2">
          <input
            className="text-sm px-3 py-2 rounded border border-gray-300 w-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter alt text (for accessibility)"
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
      </div>
    );
  };

  const isUploadDisabled =
    uploading ||
    (fileCount > 0 && uploadedFiles.length + tempFiles.length >= fileCount);

  return (
    <div
      className={cn(
        "w-full min-w-0 min-h-[300px] max-h-[400px] flex flex-col items-center justify-start border border-dashed border-gray-300 p-4 rounded-lg bg-gray-50/50",
        width && `max-w-[${width}px]`
      )}
    >
      <div className="w-full max-w-full min-w-0 flex flex-col items-center gap-4 h-full">
        {/* Upload Buttons */}
        <div className="flex flex-col  gap-2 w-full max-w-xs">
          <Button
            type="button"
            variant="outline"
            className="w-full flex-shrink-0"
            disabled={isUploadDisabled}
            onClick={triggerFileInput}
          >
            <Upload className="mr-2 h-4 w-4" />
            {uploadButtonText}
          </Button>

          {allowCamera && cameraAvailable && (
            <Button
              type="button"
              variant="outline"
              className="w-full flex-shrink-0"
              disabled={isUploadDisabled}
              onClick={triggerCamera}
            >
              <Camera className="mr-2 h-4 w-4" />
              Take Photo
            </Button>
          )}
        </div>

        {/* File Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple={fileCount > 1 || fileCount === 0}
          accept={fileTypes.join(",")}
          disabled={isUploadDisabled}
          className="hidden"
          onChange={handleFileChange}
        />

        {allowCamera && (
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture={cameraMode}
            disabled={isUploadDisabled}
            className="hidden"
            onChange={handleCameraCapture}
          />
        )}

        {/* Info Text */}
        <div className="text-center space-y-1">
          {maxFileSizeMB && (
            <p className="text-xs text-gray-500">
              Max file size: {maxFileSizeMB}MB
            </p>
          )}
          {fileCount > 0 && (
            <p className="text-xs text-gray-500">
              {uploadedFiles.length + tempFiles.length} / {fileCount} files
              uploaded
            </p>
          )}
        </div>

        {/* File Previews */}
        <div className="w-full h-full min-h-0 overflow-x-auto overflow-y-hidden pb-2 scrollbar-sm">
          <div className="flex gap-4 h-full w-max">
            {uploadedFiles.map((file, index) => renderPreview(file, index))}
            {tempFiles.map((file, index) => renderPreview(file, index))}
          </div>

          {uploadedFiles.length === 0 &&
            tempFiles.length === 0 &&
            !uploading && (
              <div className="text-center py-8 h-full flex flex-col items-center justify-center text-gray-500">
                <Upload className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                <p className="text-sm">
                  {allowCamera && cameraAvailable
                    ? "Upload files or take photos to get started"
                    : "Upload files to get started"}
                </p>
                <p className="text-xs mt-1 text-gray-400">
                  Supported: Images, Videos, Documents
                </p>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default MediaUploader;
