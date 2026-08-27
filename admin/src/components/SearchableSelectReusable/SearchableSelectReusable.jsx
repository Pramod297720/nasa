import React, { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";

const SearchableSelectReusable = ({
  value,
  onValueChange,
  placeholder = "Search...",
  displayProperty = "name",
  valueProperty = "id",
  secondaryProperty = null, // Optional secondary property to show (like email)
  className = "",
  disabled = false,
  // Service configuration
  queryKey = "searchable-select",
  fetchFunction, // Function that takes (page, pageSize, searchTerm, status) and returns data
  fetchSingleItemFunction, // Function that takes (id) and returns single item details
  status = "active", // Status filter to pass to fetchFunction
  pageSize = 10,
  minSearchLength = 2,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [displayValue, setDisplayValue] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [dropdownStyle, setDropdownStyle] = useState({});
  const containerRef = useRef(null);

  // Generic search query
  const { data: searchData, isLoading } = useQuery({
    queryKey: [queryKey, searchTerm, page],
    queryFn: async () => {
      if (searchTerm.length < minSearchLength) {
        return { data: [], pagination: { hasMore: false } };
      }
      return await fetchFunction(page, pageSize, searchTerm, status);
    },
    enabled: searchTerm.length >= minSearchLength && !!fetchFunction,
    keepPreviousData: true,
  });

  // Query for single item details when value exists
  const { data: singleItemData } = useQuery({
    queryKey: [queryKey, "single", value],
    queryFn: async () => {
      if (!value || !fetchSingleItemFunction) return null;
      const response = await fetchSingleItemFunction(value);
      return response.data;
    },
    enabled: !!value && !!fetchSingleItemFunction,
  });
  console.log("SINGLE ITEM DATA: ", singleItemData);

  // Find selected item (from search results or single item query)
  const selectedItem =
    items.find((item) => item[valueProperty] === value) || singleItemData;

  // Update dropdown position when container position changes
  useEffect(() => {
    if (isOpen && containerRef.current) {
      const updatePosition = () => {
        const rect = containerRef.current.getBoundingClientRect();
        setDropdownStyle({
          position: "fixed",
          top: `${rect.bottom + 4}px`,
          left: `${rect.left}px`,
          width: `${rect.width}px`,
          zIndex: 9999999,
        });
      };

      updatePosition();
      window.addEventListener("scroll", updatePosition);
      window.addEventListener("resize", updatePosition);

      return () => {
        window.removeEventListener("scroll", updatePosition);
        window.removeEventListener("resize", updatePosition);
      };
    }
  }, [isOpen]);

  // Update items list when search data changes
  useEffect(() => {
    if (searchData?.data) {
      if (page === 1) {
        setItems(searchData.data);
      } else {
        setItems((prev) => [...prev, ...searchData.data]);
      }
    }
  }, [searchData, page]);

  // Reset page when search term changes
  useEffect(() => {
    setPage(1);
    setItems([]);
  }, [searchTerm]);

  // Update display value when selected item changes
  useEffect(() => {
    if (value && selectedItem) {
      setDisplayValue(selectedItem[displayProperty] || "");
    } else if (!value) {
      setDisplayValue("");
    }
  }, [value, selectedItem, displayProperty]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        // Reset to display value if clicking outside
        if (value && selectedItem) {
          setDisplayValue(selectedItem[displayProperty] || "");
        }
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [value, selectedItem, displayProperty]);

  // Handle keyboard navigation
  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      // Reset to display value when escaping
      if (value && selectedItem) {
        setDisplayValue(selectedItem[displayProperty] || "");
      }
      setSearchTerm("");
    }
  };

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setDisplayValue(newValue);
    setSearchTerm(newValue);
    setIsOpen(true);
  };

  const handleInputFocus = () => {
    if (disabled) return;
    setIsOpen(true);
    // Clear the input to allow searching when focused
    if (value && selectedItem) {
      setDisplayValue("");
      setSearchTerm("");
    }
  };

  const handleItemSelect = (itemId, item) => {
    onValueChange(itemId, item);
    setDisplayValue(item[displayProperty] || "");
    setIsOpen(false);
    setSearchTerm("");
  };

  const loadMoreItems = () => {
    if (searchData?.pagination?.hasMore) {
      setPage((prev) => prev + 1);
    }
  };

  return (
    <div className={`relative w-full ${className}`} ref={containerRef}>
      <Input
        placeholder={placeholder}
        value={displayValue || ""}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className="w-full"
      />

      {isOpen && searchTerm.length >= minSearchLength && !disabled && (
        <div
          className="border rounded-md bg-white shadow-2xl max-h-48 overflow-y-auto"
          style={dropdownStyle}
        >
          {isLoading && items.length === 0 ? (
            <div className="p-3 text-sm text-gray-500 text-center">
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                Loading...
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="p-3 text-sm text-gray-500 text-center">
              No items found
            </div>
          ) : (
            <>
              {items.map((item) => (
                <div
                  key={item[valueProperty]}
                  className={`p-3 cursor-pointer hover:bg-gray-100 text-sm border-b last:border-b-0 transition-colors ${
                    value === item[valueProperty]
                      ? "bg-blue-50 border-blue-200"
                      : ""
                  }`}
                  onClick={() => {
                    handleItemSelect(item[valueProperty], item);
                  }}
                >
                  <div className="font-medium text-gray-900">
                    {item[displayProperty]}
                  </div>
                  {secondaryProperty && item[secondaryProperty] && (
                    <div className="text-xs text-gray-500 mt-1">
                      {item[secondaryProperty]}
                    </div>
                  )}
                </div>
              ))}

              {searchData?.pagination?.hasMore && (
                <div className="p-2 border-t bg-gray-50">
                  <button
                    type="button"
                    onClick={loadMoreItems}
                    disabled={isLoading}
                    className="w-full text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400 py-2 px-3 rounded hover:bg-blue-50 transition-colors"
                  >
                    {isLoading ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                        Loading...
                      </div>
                    ) : (
                      "Load more"
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {value && selectedItem && (
        <div className="text-sm text-gray-600 mt-1 p-2 bg-gray-50 rounded border">
          <span className="font-medium">Selected: </span>
          {selectedItem[displayProperty]}
          {secondaryProperty && selectedItem[secondaryProperty] && (
            <span className="text-gray-500 ml-2">
              ({selectedItem[secondaryProperty]})
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchableSelectReusable;
