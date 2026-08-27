// import React, { useState, useEffect, useRef } from "react";
// import { createPortal } from "react-dom";
// import { Input } from "@/components/ui/input";

// const SearchableSelect = ({
//   value,
//   onValueChange,
//   searchTerm,
//   setSearchTerm,
//   data = [],
//   isLoading,
//   hasMore,
//   loadMore,
//   placeholder = "Search...",
//   displayProperty = "name",
//   valueProperty = "id",
//   showStock = false,
//   selectedItems = [],
//   currentIndex = -1,
//   getLabelById,
//   dropdownPosition = "below", // 'below' or 'above'
// }) => {
//   console.log("Select value:", value); //687612147d11612db5c6b77f is printed but its not showing the label of this !!!!

//   const [isOpen, setIsOpen] = useState(false);
//   const [displayValue, setDisplayValue] = useState("");
//   const [dropdownStyle, setDropdownStyle] = useState({});
//   const [dropdownCoords, setDropdownCoords] = useState(null);
//   const containerRef = useRef(null);
//   const dropdownRef = useRef(null);

//   // Support value as string id or {id, label}
//   let selectedItem = undefined;
//   let valueId = value;
//   let valueLabel = undefined;
//   if (typeof value === "object" && value !== null) {
//     valueId = value.id;
//     valueLabel = value.label;
//   }
//   selectedItem = data.find((item) => item[valueProperty] === valueId);
//   // If not found in data, create a fallback option
//   if (!selectedItem && valueId) {
//     let fallbackLabel = valueLabel || "";
//     if (typeof getLabelById === "function") {
//       fallbackLabel = getLabelById(valueId) || "";
//     }
//     selectedItem = {
//       [valueProperty]: valueId,
//       [displayProperty]: fallbackLabel,
//     };
//   }

//   // Helper function to check if an item is already selected
//   const isItemAlreadySelected = (itemId) => {
//     const item = data.find((d) => d[valueProperty] === itemId);

//     // If item has no variants, check if it's selected anywhere else
//     if (!item?.variants || item.variants.length === 0) {
//       return selectedItems.some(
//         (selected, index) =>
//           index !== currentIndex && selected.productId === itemId
//       );
//     }

//     // If item has variants, check if all variants are already selected
//     const selectedVariantsForItem = selectedItems
//       .filter(
//         (selected, index) =>
//           index !== currentIndex && selected.productId === itemId
//       )
//       .map((selected) => selected.variantId)
//       .filter(Boolean); // Remove empty strings

//     // Item is disabled only if all its variants are selected
//     return selectedVariantsForItem.length >= item.variants.length;
//   };

//   // Update dropdown position when container position changes
//   useEffect(() => {
//     if (isOpen && containerRef.current) {
//       const updatePosition = () => {
//         const rect = containerRef.current.getBoundingClientRect();
//         const scrollY = window.scrollY || window.pageYOffset;
//         const scrollX = window.scrollX || window.pageXOffset;
//         const dropdownWidth = rect.width;
//         const dropdownHeight = 192; // max-h-48 = 12rem = 192px
//         let top = rect.bottom + 4 + scrollY;
//         if (dropdownPosition === "above") {
//           top = rect.top - dropdownHeight - 4 + scrollY;
//         }
//         setDropdownCoords({
//           position: "absolute",
//           top: top,
//           left: rect.left + scrollX,
//           width: dropdownWidth,
//           zIndex: 2147483647,
//         });
//       };
//       updatePosition();
//       window.addEventListener("scroll", updatePosition);
//       window.addEventListener("resize", updatePosition);
//       return () => {
//         window.removeEventListener("scroll", updatePosition);
//         window.removeEventListener("resize", updatePosition);
//       };
//     } else {
//       setDropdownCoords(null);
//     }
//   }, [isOpen, dropdownPosition]);

//   // Update display value when selected item changes
//   useEffect(() => {
//     if (valueId && selectedItem) {
//       setDisplayValue(selectedItem[displayProperty]);
//     } else if (!valueId) {
//       setDisplayValue("");
//     }
//   }, [valueId, selectedItem, displayProperty]);

//   // Close dropdown when clicking outside
//   useEffect(() => {
//     const handleClickOutside = (event) => {
//       const container = containerRef.current;
//       const dropdown = dropdownRef.current;
//       if (
//         container &&
//         !container.contains(event.target) &&
//         dropdown &&
//         !dropdown.contains(event.target)
//       ) {
//         setIsOpen(false);
//         // Reset to display value if clicking outside
//         if (value && selectedItem) {
//           setDisplayValue(selectedItem[displayProperty]);
//         }
//       }
//     };

//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, [value, selectedItem, displayProperty]);

//   // Handle keyboard navigation
//   const handleKeyDown = (event) => {
//     if (event.key === "Escape") {
//       setIsOpen(false);
//       // Reset to display value when escaping
//       if (value && selectedItem) {
//         setDisplayValue(selectedItem[displayProperty]);
//       }
//     }
//   };

//   const handleInputChange = (e) => {
//     const newValue = e.target.value;
//     setDisplayValue(newValue);
//     setSearchTerm(newValue);
//     setIsOpen(true);
//   };

//   const handleInputFocus = () => {
//     setIsOpen(true);
//     // Clear the input to allow searching when focused
//     if (value && selectedItem) {
//       setDisplayValue("");
//       setSearchTerm("");
//     }
//   };

//   const handleItemSelect = (itemId, item) => {
//     console.log("handleItemSelect called", { itemId, item });
//     // Always return id and the full item object
//     onValueChange(item[valueProperty], item);
//     setDisplayValue(item[displayProperty]);
//     setIsOpen(false);
//     setSearchTerm("");
//   };

//   // Only show dropdown if isOpen and dropdownCoords is set
//   const shouldShowDropdown = isOpen && dropdownCoords;

//   // Dropdown content as a function for portal
//   const dropdownContent = (
//     <div
//       ref={dropdownRef}
//       className="border rounded-md bg-white shadow-2xl max-h-48 overflow-y-auto"
//       style={dropdownCoords || {}}
//     >
//       {isLoading && data.length === 0 ? (
//         <div className="p-3 text-sm text-gray-500 text-center">
//           <div className="flex items-center justify-center gap-2">
//             <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
//             Loading...
//           </div>
//         </div>
//       ) : data.length === 0 ? (
//         <div className="p-3 text-sm text-gray-500 text-center">
//           No data found
//         </div>
//       ) : (
//         <>
//           {data.map((item) => {
//             const isSelected = isItemAlreadySelected(item[valueProperty]);
//             return (
//               <div
//                 key={item[valueProperty]}
//                 className={`p-3 text-sm border-b last:border-b-0 transition-colors ${
//                   isSelected
//                     ? "opacity-50 cursor-not-allowed bg-gray-50"
//                     : "cursor-pointer hover:bg-gray-100"
//                 } ${
//                   value === item[valueProperty]
//                     ? "bg-blue-50 border-blue-200"
//                     : ""
//                 }`}
//                 onClick={() => {
//                   console.log("clciked");
//                   if (!isSelected) {
//                     handleItemSelect(item[valueProperty], item);
//                   }
//                 }}
//               >
//                 <div className="flex items-center justify-between">
//                   <div className="font-medium text-gray-900">
//                     {item[displayProperty]}
//                   </div>
//                   {isSelected && (
//                     <span className="text-xs text-gray-500 ml-2">
//                       {item?.variants && item.variants.length > 0
//                         ? "All variants selected"
//                         : "Already selected"}
//                     </span>
//                   )}
//                 </div>
//                 {showStock && (
//                   <div className="text-xs text-gray-500 mt-1">
//                     Stock: {item.quantity || 0}
//                   </div>
//                 )}
//               </div>
//             );
//           })}

//           {hasMore && (
//             <div className="p-2 border-t bg-gray-50">
//               <button
//                 type="button"
//                 onClick={loadMore}
//                 disabled={isLoading}
//                 className="w-full text-sm text-blue-600 hover:text-blue-800 disabled:text-gray-400 py-2 px-3 rounded hover:bg-blue-50 transition-colors"
//               >
//                 {isLoading ? (
//                   <div className="flex items-center justify-center gap-2">
//                     <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
//                     Loading...
//                   </div>
//                 ) : (
//                   "Load more"
//                 )}
//               </button>
//             </div>
//           )}
//         </>
//       )}
//     </div>
//   );

//   return (
//     <div className="relative w-full" ref={containerRef}>
//       <Input
//         placeholder={placeholder}
//         value={displayValue}
//         onChange={handleInputChange}
//         onFocus={handleInputFocus}
//         onKeyDown={handleKeyDown}
//         className="w-full"
//       />

//       {shouldShowDropdown &&
//         typeof window !== "undefined" &&
//         createPortal(dropdownContent, document.body)}

//       {value && selectedItem && (
//         <div className="text-sm text-gray-600 mt-1 p-2 bg-gray-50 rounded border">
//           <span className="font-medium">Selected: </span>
//           {selectedItem[displayProperty]}
//           {showStock && (
//             <span className="text-gray-500 ml-2">
//               (Stock: {selectedItem.quantity || 0})
//             </span>
//           )}
//         </div>
//       )}
//     </div>
//   );
// };

// export default SearchableSelect;
import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Input } from "@/components/ui/input";

const SearchableSelect = ({
  value,
  onValueChange,
  searchTerm,
  setSearchTerm,
  data = [],
  isLoading,
  hasMore,
  loadMore,
  placeholder = "Search...",
  displayProperty = "name",
  valueProperty = "id",
  showStock = false,
  selectedItems = [],
  currentIndex = -1,
  getLabelById,
  dropdownPosition = "below", // 'below' or 'above'
  disabled = false, // Add disabled prop
}) => {
  // Check if we're inside a dialog
  const isInDialog = Boolean(
    document.querySelector('[data-slot="dialog-content"]')
  );
  const useInlineDropdown = isInDialog;

  const [isOpen, setIsOpen] = useState(false);
  const [searchValue, setSearchValue] = useState(""); // <-- separate from selected label
  const [dropdownCoords, setDropdownCoords] = useState(null);
  const containerRef = useRef(null);
  const dropdownRef = useRef(null);

  // Find the selected item
  let selectedItem;
  let valueId = value;
  let valueLabel;
  if (typeof value === "object" && value !== null) {
    valueId = value.id;
    valueLabel = value.label;
  }

  selectedItem = data.find((item) => item[valueProperty] === valueId);

  if (!selectedItem && valueId) {
    let fallbackLabel = valueLabel || "";
    if (typeof getLabelById === "function") {
      fallbackLabel = getLabelById(valueId) || "";
    }
    selectedItem = {
      [valueProperty]: valueId,
      [displayProperty]: fallbackLabel,
    };
  }

  // Helper: check if item is already selected
  const isItemAlreadySelected = (itemId) => {
    const item = data.find((d) => d[valueProperty] === itemId);

    if (!item?.variants || item.variants.length === 0) {
      return selectedItems.some(
        (selected, index) =>
          index !== currentIndex && selected.productId === itemId
      );
    }

    const selectedVariantsForItem = selectedItems
      .filter(
        (selected, index) =>
          index !== currentIndex && selected.productId === itemId
      )
      .map((selected) => selected.variantId)
      .filter(Boolean);

    return selectedVariantsForItem.length >= item.variants.length;
  };

  // Update dropdown position (only for non-inline dropdowns)
  useEffect(() => {
    if (isOpen && containerRef.current && !useInlineDropdown) {
      const updatePosition = () => {
        const rect = containerRef.current.getBoundingClientRect();
        const scrollY = window.scrollY || window.pageYOffset;
        const scrollX = window.scrollX || window.pageXOffset;
        const dropdownWidth = rect.width;
        const dropdownHeight = 192;
        let top = rect.bottom + 4 + scrollY;
        if (dropdownPosition === "above") {
          top = rect.top - dropdownHeight - 4 + scrollY;
        }
        setDropdownCoords({
          position: "absolute",
          top,
          left: rect.left + scrollX,
          width: dropdownWidth,
          zIndex: 99999999, // Increased z-index for modal compatibility
        });
      };
      updatePosition();
      window.addEventListener("scroll", updatePosition);
      window.addEventListener("resize", updatePosition);
      return () => {
        window.removeEventListener("scroll", updatePosition);
        window.removeEventListener("resize", updatePosition);
      };
    } else {
      setDropdownCoords(null);
    }
  }, [isOpen, dropdownPosition, useInlineDropdown]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setSearchValue(""); // reset search on close
        setSearchTerm("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle input change
  const handleInputChange = (e) => {
    if (disabled) return;
    const newValue = e.target.value;
    setSearchValue(newValue);
    setSearchTerm(newValue);
    setIsOpen(true);
  };

  // Handle input focus
  const handleInputFocus = () => {
    if (disabled) return;
    setIsOpen(true);
    setSearchValue(""); // clear so user can type new search
    setSearchTerm("");
  };

  // Handle select
  const handleItemSelect = (itemId, item) => {
    onValueChange(item[valueProperty], item);
    setIsOpen(false);
    setSearchValue(""); // clear search after selection
    setSearchTerm("");
  };

  // For dialogs, use inline rendering; for regular pages, use portal with absolute positioning
  const shouldShowDropdown = isOpen && !disabled;

  // Dropdown content
  const dropdownContent = (
    <div
      ref={dropdownRef}
      className="border rounded-md bg-white shadow-2xl max-h-48 overflow-y-auto"
      style={
        useInlineDropdown
          ? {
              position: "relative",
              width: "100%",
              marginTop: "4px",
              zIndex: 9999,
            }
          : dropdownCoords || {}
      }
    >
      {isLoading && data.length === 0 ? (
        <div className="p-3 text-sm text-gray-500 text-center">
          <div className="flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            Loading...
          </div>
        </div>
      ) : data.length === 0 ? (
        <div className="p-3 text-sm text-gray-500 text-center">
          No data found
        </div>
      ) : (
        <>
          {data.map((item) => {
            const isSelected = isItemAlreadySelected(item[valueProperty]);
            return (
              <div
                key={item[valueProperty]}
                className={`p-3 text-sm border-b last:border-b-0 transition-colors ${
                  isSelected
                    ? "opacity-50 cursor-not-allowed bg-gray-50"
                    : "cursor-pointer hover:bg-gray-100"
                } ${
                  value === item[valueProperty]
                    ? "bg-blue-50 border-blue-200"
                    : ""
                }`}
                onClick={() => {
                  if (!isSelected) handleItemSelect(item[valueProperty], item);
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="font-medium text-gray-900">
                    {item[displayProperty]}
                  </div>
                  {isSelected && (
                    <span className="text-xs text-gray-500 ml-2">
                      {item?.variants && item.variants.length > 0
                        ? "All variants selected"
                        : "Already selected"}
                    </span>
                  )}
                </div>
                {showStock && (
                  <div className="text-xs text-gray-500 mt-1">
                    Stock: {item.quantity || 0}
                  </div>
                )}
              </div>
            );
          })}

          {hasMore && (
            <div className="p-2 border-t bg-gray-50">
              <button
                type="button"
                onClick={loadMore}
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
  );

  return (
    <div className="relative w-full" ref={containerRef}>
      <Input
        placeholder={placeholder}
        value={isOpen ? searchValue : selectedItem?.[displayProperty] || ""}
        onChange={handleInputChange}
        onFocus={handleInputFocus}
        disabled={disabled}
        className={`w-full ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
      />

      {/* Render dropdown inline for dialogs, or via portal for regular pages */}
      {shouldShowDropdown && useInlineDropdown && dropdownContent}

      {shouldShowDropdown &&
        !useInlineDropdown &&
        typeof window !== "undefined" &&
        dropdownCoords &&
        createPortal(dropdownContent, document.body)}

      {value && selectedItem && (
        <div className="text-sm text-gray-600 mt-1 p-2 bg-gray-50 rounded border">
          <span className="font-medium">Selected: </span>
          {selectedItem[displayProperty]}
          {showStock && (
            <span className="text-gray-500 ml-2">
              (Stock: {selectedItem.quantity || 0})
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
