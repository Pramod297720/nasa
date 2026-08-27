import React, { useState, useEffect } from 'react';

const StoreFilter = ({ selectedStores, onStoreChange }) => {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Mock stores data - in a real app, this would come from an API
    const mockStores = [
      { id: '1', name: 'Nasa E-Commerse Main Store' },
      { id: '2', name: 'Kathmandu Branch' },
      { id: '3', name: 'Pokhara Branch' },
      { id: '4', name: 'Biratnagar Branch' },
      { id: '5', name: 'Bhaktapur Branch' },
      { id: '6', name: 'Lalitpur Branch' },
      { id: '7', name: 'Dharan Branch' },
      { id: '8', name: 'Butwal Branch' },
    ];

    setStores(mockStores);
    setLoading(false);
  }, []);

  const handleStoreChange = (storeId, isChecked) => {
    if (isChecked) {
      const newStores = [...selectedStores, storeId];
      onStoreChange(newStores);
    } else {
      const newStores = selectedStores.filter(id => id !== storeId);
      onStoreChange(newStores);
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="h-3 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-48 overflow-y-auto">
      {stores.map((store) => {
        const isSelected = selectedStores.includes(store.id);
        return (
          <label key={store.id} className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => handleStoreChange(store.id, e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className={`text-sm ${isSelected ? 'text-blue-600 font-medium' : 'text-gray-700'}`}>
              {store.name}
            </span>
          </label>
        );
      })}
    </div>
  );
};

export default StoreFilter;
