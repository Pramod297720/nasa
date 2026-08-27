import React from 'react';
import { Star } from 'lucide-react';

const RatingFilter = ({ minRating, onRatingChange }) => {
  const ratings = [
    { value: 4, label: '4 & Up', stars: 4 },
    { value: 3, label: '3 & Up', stars: 3 },
    { value: 2, label: '2 & Up', stars: 2 },
    { value: 1, label: '1 & Up', stars: 1 },
  ];

  const handleRatingChange = (rating) => {
    if (minRating === rating) {
      onRatingChange(0); // Unselect if already selected
    } else {
      onRatingChange(rating);
    }
  };

  return (
    <div className="space-y-2">
      {ratings.map((rating) => {
        const isSelected = minRating === rating.value;
        return (
          <label
            key={rating.value}
            className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded"
          >
            <input
              type="radio"
              name="rating"
              checked={isSelected}
              onChange={() => handleRatingChange(rating.value)}
              className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
            />
            <div className="flex items-center space-x-1">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3 h-3 ${
                      star <= rating.stars
                        ? 'text-yellow-400 fill-current'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
              <span className={`text-sm ${isSelected ? 'text-blue-600 font-medium' : 'text-gray-700'}`}>
                {rating.label}
              </span>
            </div>
          </label>
        );
      })}
      
      {/* Show All Option */}
      <label className="flex items-center space-x-2 cursor-pointer hover:bg-gray-50 p-1 rounded">
        <input
          type="radio"
          name="rating"
          checked={minRating === 0}
          onChange={() => onRatingChange(0)}
          className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
        />
        <span className={`text-sm ${minRating === 0 ? 'text-blue-600 font-medium' : 'text-gray-700'}`}>
          Show All Ratings
        </span>
      </label>
    </div>
  );
};

export default RatingFilter;
