'use client';

import React from 'react';

export default function PricingUnitFilter({ pricingUnit, onPricingUnitChange }) {
  const pricingUnits = [
    { value: '', label: 'All Types' },
    { value: 'per_hour', label: 'Per Hour' },
    { value: 'per_day', label: 'Per Day' },
    { value: 'per_project', label: 'Per Project' },
    { value: 'fixed', label: 'Fixed Price' },
  ];

  return (
    <div className="space-y-2">
      {pricingUnits.map((unit) => (
        <label
          key={unit.value}
          className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
        >
          <input
            type="radio"
            name="pricingUnit"
            value={unit.value}
            checked={pricingUnit === unit.value}
            onChange={() => onPricingUnitChange(unit.value)}
            className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">{unit.label}</span>
        </label>
      ))}
    </div>
  );
}
