// const { v2: cloudinary } = require('cloudinary');

// const dotenv = require('dotenv');

// const {
//     validFilePaths,
//     validImageFileTypes,
//     validVideoFileTypes,
//     validDocumentFileTypes,
//     MAX_IMAGE_SIZE,
//     MAX_VIDEO_SIZE,
//     MAX_DOCUMENT_SIZE
// } = require('../utils/constants.js');

// dotenv.config();

// // Cloudinary config
// cloudinary.config({
//     cloud_name: process.env.CLOUD_NAME,
//     api_key: process.env.API_KEY,
//     api_secret: process.env.API_SECRET
// });

// const generateSignedUrl = async (file, resourceType = 'raw') => {
//     const resourceInfo = await cloudinary.api.resource(file, {
//         resource_type: resourceType || 'image',  // e.g. 'raw', 'image', 'video'
//         type: 'authenticated', // usually 'upload'
//     });
//     console.log(resourceInfo);

//     const url = cloudinary.url(file, {
//         resource_type: resourceType,
//         type: 'authenticated',
//         sign_url: true,
//         secure: true,
//         version: resourceInfo.version
//     });
//     console.log("Generated signed URL:", url);

//     // Generated signed URL: https://res.cloudinary.com/dgwz7lybv/raw/authenticated/s--Dq5TL9nt--/v1752315779/temp/ftjmxrsr1d0z2zhon07p.pdf?_a=BAMAK+TE0
//     // says cannot access this resource
//     return url;
// };





// // Upload file to Cloudinary
// const uploadFileToCloudinary = async (file, uploadPath) => {
//     try {
//         console.log("file and uploadPath", file, uploadPath);
//         if (!file || !uploadPath) {
//             throw new Error("File and upload path are required");
//         }


//         const fileType = file.mimetype || file.type;
//         let resource_type = null;

//         if (fileType.startsWith('image/')) {
//             resource_type = 'image';
//         } else if (fileType.startsWith('video/')) {
//             resource_type = 'video';
//         } else if (fileType.startsWith('application/')) {
//             resource_type = 'raw';
//         } else {
//             throw new Error("Unsupported file type. Must be an image, video, or document.");
//         }

//         // Validate file type
//         const isValidFileType = validImageFileTypes.includes(fileType) ||
//             validVideoFileTypes.includes(fileType) ||
//             validDocumentFileTypes.includes(fileType);

//         if (!isValidFileType) {
//             throw new Error("Invalid file type. Supported types are: " +
//                 [...validImageFileTypes, ...validVideoFileTypes, ...validDocumentFileTypes].join(", "));
//         }

//         // Validate file size
//         if (resource_type === 'image' && file.size > MAX_IMAGE_SIZE) {
//             throw new Error(`Image size exceeds ${MAX_IMAGE_SIZE / (1024 * 1024)} MB`);
//         } else if (resource_type === 'video' && file.size > MAX_VIDEO_SIZE) {
//             throw new Error(`Video size exceeds ${MAX_VIDEO_SIZE / (1024 * 1024)} MB`);
//         } else if (resource_type === 'raw' && file.size > MAX_DOCUMENT_SIZE) {
//             throw new Error(`Document size exceeds ${MAX_DOCUMENT_SIZE / (1024 * 1024)} MB`);
//         }

//         // Validate upload path
//         if (!validFilePaths.some(path => uploadPath.startsWith(path))) {
//             throw new Error(`Invalid upload path. Supported paths are: ${validFilePaths.join(", ")}`);
//         }

//         // Convert file buffer to base64
//         const buffer = file.buffer;
//         const base64String = buffer.toString('base64');
//         const dataURI = `data:${fileType};base64,${base64String}`;
//         const originalFilename = file.originalname;
//         const fileExtension = originalFilename.split('.').pop().toLowerCase();
//         // Upload to Cloudinary
//         const result = await cloudinary.uploader.upload(dataURI, {
//             folder: uploadPath,
//             resource_type: resource_type,
//             type: resource_type === 'raw' ? 'authenticated' : 'upload', // 'authenticated' for raw files, 'upload' for images/videos
//             use_filename: true,
//             unique_filename: true,
//             overwrite: true,
//             format: fileExtension,
//             transformation: [
//                 { quality: "auto" },
//                 { fetch_format: "auto" }
//             ]
//         });
//         console.log("Cloudinary upload result:", result);
//         let videoThumbnail = null;

//         // === VIDEO THUMBNAIL LOGIC ===
//         if (resource_type === 'video') {
//             const thumbnailResult = await cloudinary.uploader.explicit(result.public_id, {
//                 resource_type: 'video',
//                 type: 'upload',
//                 eager: [
//                     {
//                         format: 'jpg',
//                         transformation: [
//                             { width: 300, height: 300, crop: 'fill' },
//                             { flags: 'animated', page: 1 },
//                         ]
//                     }
//                 ]
//             });

//             const eagerThumb = thumbnailResult.eager?.[0];
//             if (eagerThumb) {
//                 console.log("Eager thumbnail created:", eagerThumb);
//                 videoThumbnail = {
//                     imageUrl: eagerThumb.secure_url,
//                     publicId: eagerThumb.public_id,
//                     altText: file.originalname
//                 };
//             }
//         }

//         return {
//             fileUrl: result.secure_url,
//             publicId: result.public_id,
//             format: result.format,
//             width: result.width,
//             height: result.height,
//             size: result.bytes,
//             // resourceType: result.resource_type,
//             originalFilename: result.original_filename,
//             createdAt: result.created_at,
//             thumbnail: videoThumbnail
//         };
//     } catch (error) {
//         console.error("Error uploading file:", error);
//         throw error;
//     }
// };

// // Delete file from Cloudinary
// const deleteFileFromCloudinary = async (publicId, resourceType) => {
//     try {
//         if (!publicId || !resourceType) {
//             throw new Error("Public ID and resource type are required in deleteFileFromCloudinary");
//         };
//         const response = await cloudinary.uploader.destroy(publicId,
//             {
//                 resource_type: resourceType,
//                 invalidate: true, //this will clear the cache for the deleted file and the thumbnail 
//             }
//         );
//         return response;
//     } catch (error) {
//         console.error("Error deleting file from Cloudinary:", error);
//         throw error;
//     }
// };

// // const copyFileInCloudinary = async ({ sourcePublicId, resourceType, targetFolderPath }) => {
// //     try {
// //         console.log("Copying file in Cloudinary:", sourcePublicId, resourceType, targetFolderPath);

// //         if (!sourcePublicId || !targetFolderPath || !resourceType) {
// //             throw new Error("Source public ID, resourceType, and target folder path are required");
// //         }

// //         // Extract filename from sourcePublicId
// //         const parts = sourcePublicId.split('/');
// //         const filename = parts[parts.length - 1];

// //         // Construct target public ID with folder path + filename
// //         const targetPublicId = `${targetFolderPath}/${filename}`;
// //         console.log("Target Public ID:", targetPublicId);
// //         console.log("Source Public ID:", sourcePublicId);
// //         console.log("Resource Type:", resourceType);

// //         try {
// //             const result = await cloudinary.uploader.rename(sourcePublicId, targetPublicId, {
// //                 resource_type: resourceType,
// //                 overwrite: false,
// //                 type: resourceType === 'raw' ? 'authenticated' : 'upload', // 'authenticated' for raw files, 'upload' for images/videos
// //             });
// //         } catch (error) {
// //             console.error("Error renaming file in Cloudinary:", error);
// //             throw new Error("Failed to copy file in Cloudinary. Please check the source public ID and target folder path.");
// //         }
// //         return {
// //             fileUrl: result.secure_url,
// //             publicId: result.public_id,
// //             resourceType: result.resource_type,
// //             createdAt: result.created_at
// //         };

// //     } catch (error) {
// //         console.error("Error copying file in Cloudinary:", error);
// //         throw error;
// //     }
// // };
// const copyFileInCloudinary = async ({ fileUrl, publicId, resourceType = 'image', targetFolderPath, }) => {
//     try {
//         console.log("Copying file in Cloudinary:", fileUrl, publicId, resourceType, targetFolderPath);
//         if (!fileUrl || !targetFolderPath) {
//             throw new Error("fileUrl and targetFolderPath are required");
//         }
//         try {
//             const signedUrl = await generateSignedUrl(fileUrl, resourceType);
//             console.log("Generated signed URL:", signedUrl);
//         } catch (error) {
//             console.error("Error generating signed URL:", error);
//         }


//         const parts = fileUrl.split('/');
//         const filenameWithExt = parts[parts.length - 1];
//         const finalPublicId = `${targetFolderPath}/${publicId || filenameWithExt.replace(/\.[^/.]+$/, '')}`;

//         const result = await cloudinary.uploader.upload(fileUrl, {
//             public_id: finalPublicId,
//             resource_type: resourceType,
//             overwrite: false,
//         });

//         return {
//             fileUrl: result.secure_url,
//             publicId: result.public_id,
//             resourceType: result.resource_type,
//             createdAt: result.created_at
//         };
//     } catch (error) {
//         console.error("Error copying file in Cloudinary:", error);
//         throw new Error(`Failed to copy file from URL: ${fileUrl} → ${targetFolderPath}`);
//     }
// };



// module.exports = {
//     uploadFileToCloudinary,
//     deleteFileFromCloudinary,
//     copyFileInCloudinary,
//     generateSignedUrl
// };

import { v2 as cloudinary } from "cloudinary";
import axios from "axios";
import mime from "mime-types";
import dotenv from "dotenv";

import {
    validFilePaths,
    validImageFileTypes,
    validVideoFileTypes,
    validDocumentFileTypes,
    MAX_IMAGE_SIZE,
    MAX_VIDEO_SIZE,
    MAX_DOCUMENT_SIZE
} from '../utils/constants.js';

dotenv.config();

// Cloudinary config
cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.API_KEY,
    api_secret: process.env.API_SECRET
});

export const generateSignedUrl = async (file, resourceType = 'raw') => {
    const resourceInfo = await cloudinary.api.resource(file, {
        resource_type: resourceType || 'image',  // e.g. 'raw', 'image', 'video'
        type: 'authenticated', // usually 'upload'
    });
    console.log(resourceInfo);

    const url = cloudinary.url(file, {
        resource_type: resourceType,
        type: 'authenticated',
        sign_url: true,
        secure: true,
        version: resourceInfo.version
    });
    console.log("Generated signed URL:", url);
    return url;
};



// Upload file to Cloudinary
export const uploadFileToCloudinary = async (file, uploadPath) => {
    try {
        console.log("file and uploadPath", file, uploadPath);
        if (!file || !uploadPath) {
            throw new Error("File and upload path are required");
        }


        const fileType = file.mimetype || file.type;
        let resource_type = null;

        if (fileType.startsWith('image/')) {
            resource_type = 'image';
        } else if (fileType.startsWith('video/')) {
            resource_type = 'video';
        } else if (fileType.startsWith('application/')) {
            resource_type = 'raw';
        } else {
            throw new Error("Unsupported file type. Must be an image, video, or document.");
        }

        // Validate file type
        const isValidFileType = validImageFileTypes.includes(fileType) ||
            validVideoFileTypes.includes(fileType) ||
            validDocumentFileTypes.includes(fileType);

        if (!isValidFileType) {
            throw new Error("Invalid file type. Supported types are: " +
                [...validImageFileTypes, ...validVideoFileTypes, ...validDocumentFileTypes].join(", "));
        }

        // Validate file size
        if (resource_type === 'image' && file.size > MAX_IMAGE_SIZE) {
            throw new Error(`Image size exceeds ${MAX_IMAGE_SIZE / (1024 * 1024)} MB`);
        } else if (resource_type === 'video' && file.size > MAX_VIDEO_SIZE) {
            throw new Error(`Video size exceeds ${MAX_VIDEO_SIZE / (1024 * 1024)} MB`);
        } else if (resource_type === 'raw' && file.size > MAX_DOCUMENT_SIZE) {
            throw new Error(`Document size exceeds ${MAX_DOCUMENT_SIZE / (1024 * 1024)} MB`);
        }

        // Validate upload path
        if (!validFilePaths.some(path => uploadPath.startsWith(path))) {
            throw new Error(`Invalid upload path. Supported paths are: ${validFilePaths.join(", ")}`);
        }

        // Convert file buffer to base64
        const buffer = file.buffer;
        const base64String = buffer.toString('base64');
        const dataURI = `data:${fileType};base64,${base64String}`;
        const originalFilename = file.originalname;
        const fileExtension = originalFilename.split('.').pop().toLowerCase();
        // Upload to Cloudinary
        const result = await cloudinary.uploader.upload(dataURI, {
            folder: uploadPath,
            resource_type: resource_type,
            type: resource_type === 'raw' ? 'authenticated' : 'upload', // 'authenticated' for raw files, 'upload' for images/videos
            use_filename: true,
            unique_filename: true,
            overwrite: true,
            format: fileExtension,
            transformation: [
                { quality: "auto" },
                { fetch_format: "auto" }
            ]
        });
        console.log("Cloudinary upload result:", result);
        let videoThumbnail = null;

        // === VIDEO THUMBNAIL LOGIC ===
        if (resource_type === 'video') {
            const thumbnailResult = await cloudinary.uploader.explicit(result.public_id, {
                resource_type: 'video',
                type: 'upload',
                eager: [
                    {
                        format: 'jpg',
                        transformation: [
                            { width: 300, height: 300, crop: 'fill' },
                            { flags: 'animated', page: 1 },
                        ]
                    }
                ]
            });

            const eagerThumb = thumbnailResult.eager?.[0];
            if (eagerThumb) {
                console.log("Eager thumbnail created:", eagerThumb);
                videoThumbnail = {
                    imageUrl: eagerThumb.secure_url,
                    publicId: eagerThumb.public_id,
                    altText: file.originalname
                };
            }
        }

        return {
            fileUrl: result.secure_url,
            publicId: result.public_id,
            format: result.format,
            width: result.width,
            height: result.height,
            size: result.bytes,
            // resourceType: result.resource_type,
            originalFilename: result.original_filename,
            createdAt: result.created_at,
            thumbnail: videoThumbnail
        };
    } catch (error) {
        console.error("Error uploading file:", error);
        throw error;
    }
};

// Delete file from Cloudinary
export const deleteFileFromCloudinary = async (publicId, resourceType) => {
    try {
        if (!publicId || !resourceType) {
            throw new Error("Public ID and resource type are required in deleteFileFromCloudinary");
        };
        const response = await cloudinary.uploader.destroy(publicId,
            {
                resource_type: resourceType,
                invalidate: true, //this will clear the cache for the deleted file and the thumbnail 
            }
        );
        return response;
    } catch (error) {
        console.error("Error deleting file from Cloudinary:", error);
        throw error;
    }
};

// const copyFileInCloudinary = async ({ sourcePublicId, resourceType, targetFolderPath }) => {
//     try {
//         console.log("Copying file in Cloudinary:", sourcePublicId, resourceType, targetFolderPath);

//         if (!sourcePublicId || !targetFolderPath || !resourceType) {
//             throw new Error("Source public ID, resourceType, and target folder path are required");
//         }

//         // Extract filename from sourcePublicId
//         const parts = sourcePublicId.split('/');
//         const filename = parts[parts.length - 1];

//         // Construct target public ID with folder path + filename
//         const targetPublicId = `${targetFolderPath}/${filename}`;
//         console.log("Target Public ID:", targetPublicId);
//         try {
//             const result = await cloudinary.uploader.rename(sourcePublicId, targetPublicId, {
//                 resource_type: resourceType,
//                 overwrite: false,
//                 type: resourceType === 'raw' ? 'authenticated' : 'upload', // 'authenticated' for raw files, 'upload' for images/videos
//             });
//         } catch (error) {
//             console.error("Error renaming file in Cloudinary:", error);
//             throw error;
//         }
//         return {
//             fileUrl: result.secure_url,
//             publicId: result.public_id,
//             resourceType: result.resource_type,
//             createdAt: result.created_at
//         };

//     } catch (error) {
//         console.error("Error copying file in Cloudinary:", error);
//         throw error;
//     }
// };

export const copyFileInCloudinary = async ({ fileUrl, publicId, resourceType = 'image', targetFolderPath }) => {
    try {
        const response = await axios.get(fileUrl, {
            responseType: 'arraybuffer'
        });
        const buffer = Buffer.from(response.data);

        // Step 2: Create a mock 'file' object like Multer would give
        const fileType = response.headers['content-type'] || mime.lookup(fileUrl);
        const extension = mime.extension(fileType) || 'bin';

        const file = {
            buffer,
            mimetype: fileType,
            size: buffer.length,
            originalname: `${publicId}.${extension}`,
            type: fileType, // fallback if mimetype isn't available
        };

        // Step 3: Use your existing upload function
        const uploadResult = await uploadFileToCloudinary(file, targetFolderPath);

        // return {
        //     success: true,
        //     newFileUrl: uploadResult.fileUrl,
        //     originalFileUrl: fileUrl,
        //     newPublicId: uploadResult.publicId,
        // };
        //  return {
        //             fileUrl: result.secure_url,
        //             publicId: result.public_id,
        //             format: result.format,
        //             width: result.width,
        //             height: result.height,
        //             size: result.bytes,
        //             // resourceType: result.resource_type,
        //             originalFilename: result.original_filename,
        //             createdAt: result.created_at,
        //             thumbnail: videoThumbnail
        //         };
        return {
            fileUrl: uploadResult.fileUrl,
            publicId: uploadResult.publicId,
            resourceType: resourceType,
            createdAt: uploadResult.createdAt
        };

    } catch (err) {
        console.error("Error copying file in Cloudinary:", err.message);
        return {
            success: false,
            error: err.message
        };
    }
};




