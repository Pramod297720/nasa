import {
    copyFileInCloudinary,
    deleteFileFromCloudinary
} from "../services/cloudinary.js";

// Helper to process medias (move from temp to products folder in Cloudinary)
export const processMedias = async (medias = [], movedMedias = []) => {
    const processed = [];
    for (const media of medias) {
        if (media.url && media.publicId && media.publicId.startsWith('temp/')) {
            const moved = await copyFileInCloudinary({
                fileUrl: media.url,
                publicId: media.publicId,
                resourceType: media.resourceType || 'image',
                targetFolderPath: 'products',
            });
            const processedMedia = {
                url: moved.fileUrl,
                publicId: moved.publicId,
                altText: media.altText || '',
                resourceType: media.resourceType || 'image',
                isThumbnail: media.isThumbnail || false,
                thumbnail: media.thumbnail || undefined,
            };
            processed.push(processedMedia);
            movedMedias.push(processedMedia);
        } else {
            processed.push(media);
        }
    }
    return processed;
};

// Helper to process a thumbnail image
export const processThumbnail = async (thumbnail, movedMedias = []) => {
    if (!thumbnail?.publicId) return thumbnail;
    if (thumbnail.publicId.startsWith('temp/')) {
        const moved = await copyFileInCloudinary({
            fileUrl: thumbnail.url,
            publicId: thumbnail.publicId,
            resourceType: thumbnail.resourceType || 'image',
            targetFolderPath: 'products',
        });
        const processedThumb = {
            url: moved.fileUrl,
            publicId: moved.publicId,
            altText: thumbnail.altText || '',
            resourceType: thumbnail.resourceType || 'image',
        };
        movedMedias.push(processedThumb);
        return processedThumb;
    }
    return thumbnail;
};

// Helper to delete all moved medias from Cloudinary
export const cleanupMovedMedias = async (movedMedias) => {
    for (const media of movedMedias) {
        // 1. Delete from destination
        if (media.publicId) {
            try {
                await deleteFileFromCloudinary(media.publicId, media.resourceType || 'image');
                console.log(`Deleted media ${media.publicId}`);
            } catch (err) {
                console.error(`Failed to delete media ${media.publicId}:`, err);
            }
        }

        // 2. Restore original from backup (optional)
        if (media.originalPublicId && media.publicId) {
            try {
                // Restore by copying original back to temp
                await cloudinary.api.resource(media.originalPublicId); // confirm it exists
                await cloudinary.v2.uploader.rename(
                    media.originalPublicId,
                    media.publicId, // restore to original
                    { overwrite: true }
                );
                console.log(`Restored ${media.originalPublicId} back from ${media.publicId}`);
            } catch (err) {
                console.warn(`Failed to restore ${media.originalPublicId}:`, err.message);
            }
        }

        // 3. Do same for thumbnail
        if (media.thumbnail?.publicId) {
            try {
                await deleteFileFromCloudinary(media.thumbnail.publicId, media.thumbnail.resourceType || 'image');
            } catch (err) {
                console.error(`Failed to delete thumbnail ${media.thumbnail.publicId}:`, err);
            }

            if (media.thumbnail.originalPublicId) {
                try {
                    await cloudinary.v2.uploader.rename(
                        media.thumbnail.originalPublicId,
                        media.thumbnail.publicId,
                        { overwrite: true }
                    );
                } catch (err) {
                    console.warn(`Failed to restore thumbnail ${media.thumbnail.originalPublicId}:`, err.message);
                }
            }
        }
    }
};

