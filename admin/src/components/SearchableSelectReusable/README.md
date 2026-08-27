# SearchableSelectReusable Component

A highly reusable dropdown search component that can be used for selecting any type of entity (vendors, users, products, etc.) with pagination, loading states, and customizable display properties.

## Features

- **Generic**: Works with any data service and entity type
- **Pagination**: Built-in load more functionality
- **Search**: Configurable minimum search length
- **Loading states**: Shows appropriate loading indicators
- **Keyboard navigation**: ESC key support
- **Click outside**: Automatically closes dropdown
- **Customizable display**: Configure primary and secondary properties
- **Form integration**: Works seamlessly with react-hook-form

## Props

| Prop                | Type     | Default             | Description                                                                               |
| ------------------- | -------- | ------------------- | ----------------------------------------------------------------------------------------- |
| `value`             | string   | -                   | Selected item ID                                                                          |
| `onValueChange`     | function | -                   | Callback when selection changes `(itemId, item) => {}`                                    |
| `placeholder`       | string   | "Search..."         | Input placeholder text                                                                    |
| `displayProperty`   | string   | "name"              | Property to display as primary text                                                       |
| `valueProperty`     | string   | "\id"               | Property to use as the item's unique identifier                                           |
| `secondaryProperty` | string   | null                | Optional property to show as secondary text                                               |
| `className`         | string   | ""                  | Additional CSS classes                                                                    |
| `disabled`          | boolean  | false               | Disable the component                                                                     |
| `queryKey`          | string   | "searchable-select" | React Query cache key                                                                     |
| `fetchFunction`     | function | -                   | **Required** Function that fetches data `(page, pageSize, searchTerm, status) => Promise` |
| `status`            | string   | "active"            | Status filter to pass to fetchFunction                                                    |
| `pageSize`          | number   | 10                  | Number of items per page                                                                  |
| `minSearchLength`   | number   | 2                   | Minimum characters before triggering search                                               |

## Usage Examples

### 1. Vendor Selection

```jsx
import SearchableSelectReusable from "@/components/SearchableSelectReusable/SearchableSelectReusable";
import { vendorSelectConfig } from "@/components/SearchableSelectReusable/searchableSelectConfigs";

// Using pre-configured setup
<SearchableSelectReusable
  value={selectedVendorId}
  onValueChange={(vendorId, vendor) => {
    setSelectedVendorId(vendorId);
    console.log("Selected vendor:", vendor);
  }}
  {...vendorSelectConfig}
/>

// Or configure directly
<SearchableSelectReusable
  value={selectedVendorId}
  onValueChange={(vendorId, vendor) => setSelectedVendorId(vendorId)}
  queryKey="vendors-search"
  fetchFunction={vendorService.getVendors}
  displayProperty="vendorName"
  valueProperty="id"
  secondaryProperty="vendorEmail"
  placeholder="Search vendors..."
  status="active"
  pageSize={10}
  minSearchLength={2}
/>
```

### 2. User Selection

```jsx
import { userSelectConfig } from "@/components/SearchableSelectReusable/searchableSelectConfigs";

<SearchableSelectReusable
  value={selectedUserId}
  onValueChange={(userId, user) => setSelectedUserId(userId)}
  {...userSelectConfig}
/>;
```

### 3. Custom Entity Selection

```jsx
<SearchableSelectReusable
  value={selectedProductId}
  onValueChange={(productId, product) => setSelectedProductId(productId)}
  queryKey="products-search"
  fetchFunction={productService.getProducts}
  displayProperty="productName"
  valueProperty="id"
  secondaryProperty="sku"
  placeholder="Search products..."
  status="active"
  pageSize={15}
  minSearchLength={3}
/>
```

### 4. With React Hook Form

```jsx
<FormField
  control={control}
  name="vendorId"
  render={({ field }) => (
    <FormItem>
      <FormLabel>Select Vendor</FormLabel>
      <FormControl>
        <SearchableSelectReusable
          value={field.value}
          onValueChange={(vendorId, vendor) => {
            field.onChange(vendorId);
            // Optionally store the full vendor object elsewhere
            setSelectedVendor(vendor);
          }}
          {...vendorSelectConfig}
        />
      </FormControl>
      <FormMessage />
    </FormItem>
  )}
/>
```

## Fetch Function Requirements

The `fetchFunction` prop must be a function that:

- Takes parameters: `(page, pageSize, searchTerm, status)`
- Returns a Promise that resolves to an object with this structure:

```javascript
{
  data: [...], // Array of items
  pagination: {
    hasMore: boolean, // Whether there are more pages
    page: number,     // Current page
    totalRecords: number, // Optional
    // ... other pagination info
  }
}
```

Example fetch function:

```javascript
const fetchVendors = async (page, pageSize, searchTerm, status) => {
  const response = await vendorService.getVendors(
    page,
    pageSize,
    searchTerm,
    status
  );
  return {
    data: response.data,
    pagination: response.pagination,
  };
};
```

## Configuration Files

Create reusable configurations in `searchableSelectConfigs.js`:

```javascript
export const vendorSelectConfig = {
  queryKey: "vendors-search",
  fetchFunction: vendorService.getVendors,
  displayProperty: "vendorName",
  valueProperty: "id",
  secondaryProperty: "vendorEmail",
  placeholder: "Search vendors...",
  status: "active",
  pageSize: 10,
  minSearchLength: 2,
};
```

## Styling

The component uses Tailwind CSS classes and is fully responsive. It automatically positions the dropdown using fixed positioning to avoid overflow issues.

## Performance

- Uses React Query for caching and background updates
- Implements proper cleanup for event listeners
- Minimizes re-renders with careful dependency management
- Lazy loads data only when needed (minimum search length)
