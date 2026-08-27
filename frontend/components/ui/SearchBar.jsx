'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaSearch, FaShoppingCart } from 'react-icons/fa';
import { useRouter } from 'next/navigation';
import productService from '@/lib/services/productService';

const SERVICES = [
  "Home Cleaning",
  "Plumbing", 
  "Electrician",
  "Car Repair",
  "Tutoring",
];

// small, stable debounce hook
function useDebouncedCallback(fn, delay) {
  const ref = useRef();
  useEffect(() => () => clearTimeout(ref.current), []);
  return (...args) => {
    clearTimeout(ref.current);
    ref.current = setTimeout(() => fn(...args), delay);
  };
}

export default function SearchBar({
  className = "",
  fullViewport = false,
  variant = "default",
  inputRef,
  autoFocus = false,
}) {
  const [searchValue, setSearchValue] = useState("");
  const [activeTab, setActiveTab] = useState("products");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [productResults, setProductResults] = useState([]);
  const [serviceResults, setServiceResults] = useState([]);

  const router = useRouter();
  const internalInputRef = useRef(null);
  const containerRef = useRef(null);

  // Use the passed ref or the internal one
  const resolvedInputRef = inputRef || internalInputRef;

  // Measure for portal positioning
  const [panelStyle, setPanelStyle] = useState({});
  const updatePanelRect = () => {
    const el = containerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    
    // Get current scroll position
    const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
    
    // Calculate available space
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - r.bottom;
    const spaceAbove = r.top;
    const panelHeight = 400; // Estimated panel height
    
    // Determine if panel should go above or below
    const showAbove = spaceBelow < panelHeight && spaceAbove > panelHeight;
    
    // Calculate position relative to document (not viewport) for portal rendering
    const topPosition = showAbove 
      ? r.top + scrollY - panelHeight - 8 
      : r.bottom + scrollY + 8;
    
    if (fullViewport) {
      // full viewport width, position under the input horizontally centered to viewport
      setPanelStyle({
        position: 'absolute',
        left: 0,
        top: topPosition,
        width: "100%",
        maxWidth: "100%",
        paddingLeft: 0,
        paddingRight: 0,
        zIndex: 99999,
      });
    } else {
      // Ensure panel doesn't go off-screen horizontally
      const panelWidth = r.width;
      let leftPosition = r.left + scrollX;
      
      // Adjust if panel would go off right edge
      if (leftPosition + panelWidth > window.innerWidth + scrollX) {
        leftPosition = window.innerWidth + scrollX - panelWidth - 16;
      }
      
      // Ensure panel doesn't go off left edge
      if (leftPosition < scrollX) {
        leftPosition = scrollX + 16;
      }
      
      setPanelStyle({
        position: 'absolute',
        left: leftPosition,
        top: topPosition,
        width: panelWidth,
        zIndex: 99999,
      });
    }
  };

  useEffect(() => {
    updatePanelRect();
    window.addEventListener("resize", updatePanelRect);
    window.addEventListener("scroll", updatePanelRect);
    
    return () => {
      window.removeEventListener("resize", updatePanelRect);
      window.removeEventListener("scroll", updatePanelRect);
    };
  }, [fullViewport]);

  // close on outside click
  useEffect(() => {
    function onDocClick(e) {
      const container = containerRef.current;
      const panel = panelRef.current;
      
      // Don't close if clicking inside the search container or panel
      if (
        (container && container.contains(e.target)) ||
        (panel && panel.contains(e.target))
      ) {
        return;
      }
      
      // Close the panel
      setOpen(false);
    }
    
    // Add event listener with capture to catch clicks early
    document.addEventListener('mousedown', onDocClick, true);
    
    return () => {
      document.removeEventListener('mousedown', onDocClick, true);
    };
  }, []);

  const panelRef = useRef(null);

  const doSearch = async (value, tab) => {
    const q = value ? value.trim() : "";
    // Don't clear results when search is empty, we want to show recommendations
    if (q === "" && searchValue === "") {
      // Only fetch recommendations if we don't have any results yet
      if (productResults.length === 0 && serviceResults.length === 0) {
        setLoading(true);
        try {
          // Fetch featured or popular products for recommendations
          const data = await productService.getProducts({
            page: 1,
            size: 3, // Show 3 recommendations
            sortField: "createdAt",
            sortOrder: "desc",
            isFeatured: true,
          });
          setProductResults((data && data.data && data.data.products) || []);
          // For services, show 3 default recommendations
          setServiceResults(SERVICES.slice(0, 3));
        } catch (err) {
          console.error("Error fetching recommendations:", err);
          setProductResults([]);
          setServiceResults([]);
        } finally {
          setLoading(false);
        }
      }
      return;
    }
    setLoading(true);
    try {
      if (tab === "products") {
        const data = await productService.getProducts({
          page: 1,
          size: 3,
          searchTerm: q,
          sortField: "subCategoryId",
          sortOrder: "asc",
        });
        setProductResults((data && data.data && data.data.products) || []);
      } else {
        setServiceResults(
          SERVICES.filter((s) =>
            s.toLowerCase().includes(q.toLowerCase())
          ).slice(0, 3)
        );
      }
    } catch (err) {
      setProductResults([]);
      setServiceResults([]);
    } finally {
      setLoading(false);
    }
  };

  const debouncedSearch = useDebouncedCallback(doSearch, 350);

  const handleInputChange = (e) => {
    const v = e.target.value;
    setSearchValue(v);
    setOpen(true); // Always keep panel open when typing
    debouncedSearch(v, activeTab);
  };

  const handleFocus = () => {
    setOpen(true);
    updatePanelRect();
    // Trigger search with empty query to show recommendations
    if (!searchValue) {
      doSearch("", activeTab);
    }
  };

  const handleTabChange = (key) => {
    setActiveTab(key);
    if (searchValue.trim()) debouncedSearch(searchValue, key);
  };

  const handleSearch = () => {
    if (searchValue.trim()) {
      router.push(`/products?searchTerm=${encodeURIComponent(searchValue.trim())}`);
      setOpen(false);
    }
  };

  const renderPanel = () => (
    <div
      ref={panelRef}
      className="search-suggestions-panel"
      style={{
        position: panelStyle.position || 'absolute',
        left: panelStyle.left || 0,
        top: panelStyle.top || 0,
        width: panelStyle.width || 'auto',
        maxWidth: panelStyle.maxWidth || undefined,
        paddingLeft: panelStyle.paddingLeft || undefined,
        paddingRight: panelStyle.paddingRight || undefined,
        zIndex: panelStyle.zIndex || 99999,
      }}
    >
      <div
        className="mx-auto"
        style={{ maxWidth: fullViewport ? 1200 : panelStyle.width }}
      >
        <div
          className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200"
          style={{ borderRadius: 16 }}
        >
          {/* Custom Tabs */}
          <div className="flex border-b">
            <button
              onClick={() => handleTabChange("products")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 text-sm font-medium transition-colors ${
                activeTab === "products"
                  ? "text-orange-600 border-b-2 border-orange-600"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              <FaShoppingCart /> Products
            </button>
          </div>

          <div className="p-4">
            {loading ? (
              <div className="flex justify-center items-center py-6">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-600"></div>
              </div>
            ) : activeTab === "products" ? (
              <>
                {productResults.length > 0 ? (
                  <div className="space-y-3">
                    {productResults.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 bg-white rounded-xl shadow-sm p-2 cursor-pointer hover:bg-gray-50 transition"
                        onClick={() =>
                          router.push(`/product/${item.id || item._id}`)
                        }
                      >
                        <div className="relative w-12 h-12 flex-shrink-0 overflow-hidden rounded-lg border bg-white">
                          <img
                            src={
                              item.thumbnailImage?.url ||
                              item.image?.url || 
                              "/assets/default.png"
                            }
                            alt={item.thumbnailImage?.altText || item.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            onError={(e) => {
                              e.target.src = "/assets/default.png";
                            }}
                          />
                        </div>
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="font-semibold text-gray-900 truncate">
                            {item.name}
                          </span>
                          {item.subCategory && (
                            <span className="text-xs text-gray-500 truncate">
                              {item.subCategory.name}
                            </span>
                          )}
                          {item.price && (
                            <span className="text-xs text-orange-600 font-semibold mt-1">
                              Rs. {item.price}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-gray-500 text-sm py-2">
                    No products found.
                  </div>
                )}

                {searchValue.trim() && (
                  <button
                    className="w-full mt-2 text-orange-600 font-medium text-sm py-2 hover:underline"
                    onClick={handleSearch}
                  >
                    See all results
                  </button>
                )}
              </>
            ) : (
              <>
                {serviceResults.length > 0 ? (
                  <ul className="space-y-2">
                    {serviceResults.map((item, idx) => (
                      <li
                        key={idx}
                        className="text-gray-700 text-sm sm:text-base cursor-pointer hover:bg-gray-100 px-2 py-1 rounded"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-gray-500 text-sm py-2">
                    No services found.
                  </div>
                )}
                {searchValue.trim() && (
                  <button
                    className="w-full mt-2 text-orange-600 font-medium text-sm py-2 hover:underline"
                    onClick={handleSearch}
                  >
                    See all results
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`w-full flex flex-col items-center ${className}`}>
      <div
        ref={containerRef}
        className="w-full max-w-xl flex flex-col items-center relative"
      >
        <div className="relative w-full">
          <input
            ref={resolvedInputRef}
            type="text"
            value={searchValue}
            onChange={handleInputChange}
            size="large"
            placeholder={`Search products or services...`}
            className="w-full py-2.5 pl-10 pr-4 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white text-base text-gray-900 caret-gray-900 placeholder:text-gray-400"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSearch();
              }
            }}
            onFocus={handleFocus}
          />
          <FaSearch
            className="absolute left-3 top-3 text-gray-400 text-lg cursor-pointer"
            onClick={handleSearch}
          />
        </div>

        {open && createPortal(renderPanel(), document.body)}
      </div>
    </div>
  );
}
