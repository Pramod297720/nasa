import React from 'react';

const ConditionFilter = ({ condition, onConditionChange }) => {
  const conditions = [
    { value: 'all', label: 'All Products' },
    { value: 'new', label: 'New' },
    { value: 'second-hand', label: 'Second Hand' },
  ];

  // Convert backend 'second_hand' to display 'second-hand' for comparison
  const displayCondition = condition === 'second_hand' ? 'second-hand' : condition;

  return (
    <div className="space-y-2">
      {conditions.map((cond) => {
        const isSelected = displayCondition === cond.value;
        return (
          <label
            key={cond.value}
            className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded"
          >
            <input
              type="radio"
              name="condition"
              checked={isSelected}
              onChange={() => onConditionChange(cond.value)}
              className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
            />
            <span className={`text-sm ${isSelected ? 'text-orange-600 font-medium' : 'text-gray-700'}`}>
              {cond.label}
            </span>
          </label>
        );
      })}
    </div>
  );
};

export default ConditionFilter;
