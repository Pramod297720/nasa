import React from "react";
import SearchableSelect from "./SearchableSelect";

const SearchableMultiSelect = ({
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
  setSelectedItems,
  currentIndex = -1,
  getLabelById,
  dropdownPosition = "below", // 'below' or 'above'
  disabled = false, // Add disabled prop
}) => {
  // Filter out already selected items
  const filteredData = data.filter(
    (item) =>
      !selectedItems.some((selected) => {
        // Handle both id and id properties
        const itemId = item[valueProperty] || item.id || item.id;
        const selectedId =
          selected[valueProperty] || selected.id || selected.id;
        return itemId === selectedId;
      })
  );

  console.log("multiselectdata:filteredData", filteredData);
  console.log("multiselectdata:data", data);
  console.log("multiselectdata:selectedItems", selectedItems);

  // Function to remove item from selectedItems
  const removeItem = (itemId) => {
    const updatedSelectedItems = selectedItems.filter((item) => {
      // Handle both id and id properties
      const currentItemId = item[valueProperty] || item.id || item.id;
      return currentItemId !== itemId;
    });
    setSelectedItems(updatedSelectedItems);
  };

  // Function to handle on select
  const handleSelect = (selectedValue, selectedItem) => {
    console.log("handleSelect called with:", { selectedValue, selectedItem });

    // If selectedItem is passed directly, use it; otherwise find it from data
    let itemToAdd = selectedItem;
    if (!itemToAdd) {
      itemToAdd = data.find((item) => {
        // Handle both id and id properties
        const itemId = item[valueProperty] || item.id || item.id;
        return itemId === selectedValue;
      });
    }

    if (
      itemToAdd &&
      !selectedItems.some((item) => {
        // Handle both id and id properties
        const itemId = item[valueProperty] || item.id || item.id;
        const selectedId =
          itemToAdd[valueProperty] || itemToAdd.id || itemToAdd.id;
        return itemId === selectedId;
      })
    ) {
      // Add to selectedItems if not already selected
      const updatedSelectedItems = [...selectedItems, itemToAdd];
      setSelectedItems(updatedSelectedItems);
    }

    // Don't call onValueChange to avoid interfering with SearchableSelect's internal state
    // The SearchableSelect should remain functional for future selections
  };
  return (
    <div>
      {/* Show selected items */}
      {selectedItems.length > 0 && (
        <div className="mb-2">
          <div className="flex flex-wrap gap-2">
            {selectedItems.map((item) => {
              // Handle both id and id properties for key and onClick
              const itemId = item[valueProperty] || item.id || item.id;
              return (
                <div
                  key={itemId}
                  className="flex items-center px-2 py-1 bg-gray-100 border border-gray-200 rounded-md text-sm"
                >
                  <span className="text-gray-700 text-xs">
                    {item[displayProperty]}
                  </span>
                  <button
                    onClick={() => removeItem(itemId)}
                    className="ml-2 text-red-500 hover:text-red-700 font-medium text-sm"
                    type="button"
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <SearchableSelect
        value="" // Keep empty string to maintain reset state but allow data to persist
        onValueChange={handleSelect}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        data={filteredData}
        isLoading={isLoading}
        hasMore={hasMore}
        loadMore={loadMore}
        placeholder={placeholder}
        displayProperty={displayProperty}
        valueProperty={valueProperty}
        showStock={showStock}
        selectedItems={[]} // Pass empty array since we're already filtering the data
        currentIndex={currentIndex}
        getLabelById={getLabelById}
        dropdownPosition={dropdownPosition}
        disabled={disabled}
      />
    </div>
  );
};

export default SearchableMultiSelect;
