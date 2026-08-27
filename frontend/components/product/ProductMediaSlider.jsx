import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import Image from "next/image";
import { Play, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const ProductMediaSlider = ({ medias = [] }) => {
  const [selectedMediaIndex, setSelectedMediaIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);
  const thumbnailContainerRef = useRef(null);

  // Create a stable ID for the medias array to detect changes
  const mediasId = useMemo(
    () => medias.map((m) => m.publicId || m.url).join(","),
    [medias],
  );

  // Automatically clamp the selected index if it's out of bounds
  // This naturally resets to 0 when medias change and become shorter
  const safeSelectedIndex =
    selectedMediaIndex >= medias.length ? 0 : selectedMediaIndex;

  const updateScrollButtons = useCallback(() => {
    if (!thumbnailContainerRef.current) return;

    const { scrollLeft, scrollWidth, clientWidth } =
      thumbnailContainerRef.current;
    setCanScrollPrev(scrollLeft > 0);
    setCanScrollNext(scrollLeft < scrollWidth - clientWidth - 1);
  }, []);

  useEffect(() => {
    updateScrollButtons();
  }, [updateScrollButtons, mediasId]);

  const scrollTo = useCallback(
    (direction) => {
      if (!thumbnailContainerRef.current) return;

      const container = thumbnailContainerRef.current;
      const scrollAmount = direction === "left" ? -200 : 200;
      container.scrollBy({ left: scrollAmount, behavior: "smooth" });

      // Update button states after scroll
      setTimeout(updateScrollButtons, 300);
    },
    [updateScrollButtons],
  );

  const handleThumbnailClick = useCallback((index) => {
    setSelectedMediaIndex(index);
  }, []);

  const selectedMedia = medias[safeSelectedIndex];
  if (!selectedMedia) return null;

  return (
    <div className="space-y-4">
      {/* Main Media Display */}
      <div className="hidden md:block relative w-full aspect-square bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm group">
        {selectedMedia.type === "video" ? (
          <div className="relative w-full h-full">
            <video
              src={selectedMedia.url}
              controls
              className="w-full h-full object-contain"
              poster={selectedMedia.thumbnailUrl}
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="bg-black/20 rounded-full p-2 group-hover:scale-110 transition-transform">
                <Play className="w-6 h-6 text-white" fill="white" />
              </div>
            </div>
          </div>
        ) : (
          <Image
            src={selectedMedia.url}
            alt={selectedMedia.altText || "Product image"}
            className="w-full h-full object-contain transition-all duration-300 group-hover:scale-105"
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        )}
      </div>

      {/* Mobile Carousel with Dots */}
      <div className="md:hidden">
        <div className="relative w-full aspect-square bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
          {selectedMedia.type === "video" ? (
            <div className="relative w-full h-full">
              <video
                src={selectedMedia.url}
                controls
                className="w-full h-full object-contain"
                poster={selectedMedia.thumbnailUrl}
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bg-black/20 rounded-full p-2">
                  <Play className="w-6 h-6 text-white" fill="white" />
                </div>
              </div>
            </div>
          ) : (
            <Image
              src={selectedMedia.url}
              alt={selectedMedia.altText || "Product image"}
              className="w-full h-full object-contain"
              fill
              sizes="100vw"
            />
          )}

          {/* Mobile Navigation Arrows */}
          <div className="absolute inset-0 flex items-center justify-between p-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedMediaIndex((prev) => Math.max(0, prev - 1));
              }}
              disabled={safeSelectedIndex === 0}
              className={cn(
                "h-8 w-8 rounded-full bg-white/80 shadow-md border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-50 transition-all",
                safeSelectedIndex === 0 && "opacity-30 cursor-not-allowed",
              )}
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedMediaIndex((prev) =>
                  Math.min(medias.length - 1, prev + 1),
                );
              }}
              disabled={safeSelectedIndex === medias.length - 1}
              className={cn(
                "h-8 w-8 rounded-full bg-white/80 shadow-md border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-50 transition-all",
                safeSelectedIndex === medias.length - 1 &&
                  "opacity-30 cursor-not-allowed",
              )}
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile Pagination Dots */}
          <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1.5">
            {medias.map((_, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedMediaIndex(idx);
                }}
                className={`h-2 rounded-full transition-all duration-200 ${
                  safeSelectedIndex === idx
                    ? "w-6 bg-blue-600"
                    : "w-2 bg-white/70"
                }`}
                aria-label={`Go to image ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Thumbnail Carousel */}
      {medias.length > 1 && (
        <div className="relative">
          <div
            ref={thumbnailContainerRef}
            className="flex space-x-2 overflow-x-auto scroll-smooth scrollbar-hide py-1 -mx-1 px-1"
            onScroll={updateScrollButtons}
          >
            {medias.map((media, idx) => (
              <div
                key={media.publicId || idx}
                data-index={idx}
                className={cn(
                  "shrink-0 w-16 h-16 rounded-lg border-2 transition-all duration-200 overflow-hidden cursor-pointer",
                  safeSelectedIndex === idx
                    ? "border-blue-600 shadow-md ring-2 ring-blue-100"
                    : "border-gray-200 hover:border-gray-400",
                )}
                onClick={() => handleThumbnailClick(idx)}
              >
                {media.type === "video" ? (
                  <div className="relative w-full h-full">
                    <Image
                      src={media.thumbnailUrl || media.url}
                      alt={media.altText || "Video thumbnail"}
                      className="w-full h-full object-cover"
                      fill
                      sizes="64px"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="bg-black/40 rounded-full p-1">
                        <Play className="w-3 h-3 text-white" fill="white" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <Image
                    src={media.url}
                    alt={media.altText || "Product thumbnail"}
                    className="w-full h-full object-cover transition-transform duration-200 hover:scale-110"
                    fill
                    sizes="64px"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Navigation Buttons */}
          {medias.length > 4 && (
            <>
              <button
                onClick={() => scrollTo("left")}
                disabled={!canScrollPrev}
                className={cn(
                  "absolute left-0 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white shadow-md border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-50 transition-all transform -translate-x-1/2",
                  !canScrollPrev && "opacity-30 cursor-not-allowed",
                )}
                aria-label="Previous thumbnails"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => scrollTo("right")}
                disabled={!canScrollNext}
                className={cn(
                  "absolute right-0 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white shadow-md border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-gray-50 transition-all transform translate-x-1/2",
                  !canScrollNext && "opacity-30 cursor-not-allowed",
                )}
                aria-label="Next thumbnails"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductMediaSlider;
