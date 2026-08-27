import React, { useState } from "react";

const QuantitySetter = ({ min = 1, max = 10, onChange }) => {
  const [quantity, setQuantity] = useState(min);

  const handleDecrement = () => {
    if (quantity > min) {
      const newQty = quantity - 1;
      setQuantity(newQty);
      onChange?.(newQty);
    }
  };

  const handleIncrement = () => {
    if (quantity < max) {
      const newQty = quantity + 1;
      setQuantity(newQty);
      onChange?.(newQty);
    }
  };

  const handleChange = (e) => {
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value) && value >= min && value <= max) {
      setQuantity(value);
      onChange?.(value);
    }
    if (isNaN(value) || value < min || value > max) {
      e.target.value = quantity; // Reset to last valid quantity
    }
  };

  return (
    <div className="w-32 flex items-center text-sm  h-[36px] ">
      <button
        onClick={handleDecrement}
        disabled={quantity <= min}
        className={`px-2 py-1 text-lg  font-bold bg-gray-200 rounded hover:bg-gray-300
        disabled:opacity-50 disabled:cursor-not-allowed h-[36px]`}
      >
        −
      </button>
      <input
        type="number"
        value={quantity}
        onChange={handleChange}
        className="w-20 h-[34px]  text-center border rounded px-2 py-1 outline-0 ring-0 focus:outline-1 focus:ring-blue-500 border-none"
        min={min}
        max={max}
        onWheel={(e) => e.target.blur()}
      />
      <button
        onClick={handleIncrement}
        disabled={quantity >= max}
        className={`px-2 py-1 text-lg font-bold bg-gray-200 rounded hover:bg-gray-300
        disabled:opacity-50 disabled:cursor-not-allowed h-[36px]`}
      >
        +
      </button>
    </div>
  );
};

export default QuantitySetter;
