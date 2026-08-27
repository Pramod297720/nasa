// useCustomCarousel.ts
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState, useLayoutEffect } from "react";

export const useCustomCarousel = (options = {}, watchDeps = []) => {
    const [emblaRef, emblaApi] = useEmblaCarousel(options);
    const [scrollSnaps, setScrollSnaps] = useState([]);
    const [selectedIndex, setSelectedIndex] = useState(0);

    const onSelect = useCallback(() => {
        if (!emblaApi) return;
        setSelectedIndex(emblaApi.selectedScrollSnap());
    }, [emblaApi]);

    // Auto-play functionality
    useEffect(() => {
        if (!emblaApi) return;

        const autoplay = setInterval(() => {
            if (emblaApi.canScrollNext()) {
                emblaApi.scrollNext();
            } else {
                emblaApi.scrollTo(0);
            }
        }, 5000);

        return () => clearInterval(autoplay);
    }, [emblaApi]);

    // Re-initialize when dependencies change
    useLayoutEffect(() => {
        if (!emblaApi) return;

        const updateSnaps = () => {
            emblaApi.reInit();
            // Force a small delay to ensure DOM is updated
            requestAnimationFrame(() => {
                const snaps = emblaApi.scrollSnapList();
                console.log("Embla scrollSnaps detected:", snaps.length);
                setScrollSnaps(snaps);
                onSelect();
            });
        };

        // Multiple attempts to ensure proper detection
        updateSnaps();

        const timer1 = setTimeout(updateSnaps, 50);
        const timer2 = setTimeout(updateSnaps, 200);
        const timer3 = setTimeout(updateSnaps, 500);

        return () => {
            clearTimeout(timer1);
            clearTimeout(timer2);
            clearTimeout(timer3);
        };
    }, [emblaApi, onSelect, ...watchDeps]);

    useEffect(() => {
        if (!emblaApi) return;
        emblaApi.on("select", onSelect);
        emblaApi.on("reInit", () => {
            const snaps = emblaApi.scrollSnapList();
            console.log("ReInit - scrollSnaps:", snaps.length);
            setScrollSnaps(snaps);
        });
        onSelect();

        return () => {
            emblaApi.off("select", onSelect);
            emblaApi.off("reInit");
        };
    }, [emblaApi, onSelect]);

    return {
        emblaRef,
        emblaApi,
        scrollSnaps,
        selectedIndex,
    };
};
