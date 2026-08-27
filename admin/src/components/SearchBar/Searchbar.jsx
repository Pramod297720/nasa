import { Input } from "antd";
import { useState } from "react";
import { FaSearch } from "react-icons/fa";

const SearchBar = ({ className, onSearch }) => {
  const [searchValue, setSearchValue] = useState("");
  const handleSearch = () => {
    console.log(searchValue);
    onSearch(searchValue);
  };
  return (
    <div className={className}>
      <Input
        onChange={(e) => setSearchValue(e.target.value)}
        value={searchValue}
        size="large"
        placeholder="Search for products, categories"
        allowClear
        prefix={
          <FaSearch className="text-gray-500 mr-2" onClick={handleSearch} />
        }
        onPressEnter={handleSearch}
      />
    </div>
  );
};

export default SearchBar;
