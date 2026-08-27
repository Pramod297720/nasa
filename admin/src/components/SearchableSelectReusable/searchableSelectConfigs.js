// Helper configurations for SearchableSelectReusable component
import vendorService from "@/services/vendorService";
import userService from "@/services/userService";

// Vendor configuration
export const vendorSelectConfig = {
    queryKey: "vendors-search",
    fetchFunction: vendorService.getVendors,
    fetchSingleItemFunction: vendorService.getVendorById,
    displayProperty: "vendorName",
    valueProperty: "id",
    secondaryProperty: "vendorEmail",
    placeholder: "Search vendors...",
    status: "active", // or "all" if you want to include all vendors
    pageSize: 10,
    minSearchLength: 2,
};

// User configuration (example for future use)
export const userSelectConfig = {
    queryKey: "users-search",
    fetchFunction: userService.getUsers, // Assuming this method exists
    displayProperty: "name",
    valueProperty: "id",
    secondaryProperty: "email",
    placeholder: "Search users...",
    status: "active",
    pageSize: 10,
    minSearchLength: 2,
};

// Customer configuration (example)
export const customerSelectConfig = {
    queryKey: "customers-search",
    fetchFunction: userService.getCustomers, // Assuming this method exists
    displayProperty: "name",
    valueProperty: "id",
    secondaryProperty: "email",
    placeholder: "Search customers...",
    status: "active",
    pageSize: 10,
    minSearchLength: 2,
};

// Product configuration (example)
export const productSelectConfig = {
    queryKey: "products-search",
    fetchFunction: null, // Replace with actual product service
    displayProperty: "productName",
    valueProperty: "id",
    secondaryProperty: "sku",
    placeholder: "Search products...",
    status: "active",
    pageSize: 10,
    minSearchLength: 2,
};
