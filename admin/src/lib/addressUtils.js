// Helper utilities to normalize and format address objects for display
export function _getNameOrId(val) {
    if (!val) return "";
    if (typeof val === "string") return val;
    if (typeof val === "object") return val.name || val.id || "";
    return String(val);
}

export function normalizeAddressFields(address = {}) {
    return {
        state: address.state || "",
        postalCode: address.postalCode || "",
        country: address.country || "",
        landmark: address.landmark || "",
        area: address.area || "",
        province: _getNameOrId(address.province),
        district: _getNameOrId(address.district),
        municipality: _getNameOrId(address.municipality),
    };
}

// Return a compact single-line address appropriate for letters
export function formatAddressForLetter(address = {}) {
    const a = normalizeAddressFields(address);
    const parts = [];
    if (a.area) parts.push(a.area);
    if (a.landmark) parts.push(a.landmark);
    if (a.municipality) parts.push(a.municipality);
    if (a.district) parts.push(a.district);
    if (a.province) parts.push(a.province);
    if (a.postalCode) parts.push(a.postalCode);
    if (a.country) parts.push(a.country);
    return parts.join(", ");
}

// Return display fields used in PDFs: , state, postalCode, country, landmark
export function getAddressDisplayFields(address = {}) {
    const a = normalizeAddressFields(address);
    return {
        area: a.area || "",
        municipality: a.municipality || "",
        state: a.province || "",
        district: a.district || "",
        postalCode: a.postalCode || "",
        country: a.country || "",
        landmark: a.landmark || "",
    };
}

export default {
    normalizeAddressFields,
    formatAddressForLetter,
    getAddressDisplayFields,
};
