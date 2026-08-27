
/**
 * Parse a date (string or Date object) into DD-MM-YYYY format
 * @param {string | Date} date - The date to parse. Defaults to current date if omitted.
 * @returns {string} - Date formatted as DD-MM-YYYY
 */
export function parseDate(date = new Date()) {
    const now = new Date(date); // handles string or Date input
    const DD = String(now.getDate()).padStart(2, '0');
    const MM = String(now.getMonth() + 1).padStart(2, '0');
    const YYYY = now.getFullYear();
    return `${DD}-${MM}-${YYYY}`;
}
