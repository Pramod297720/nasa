import apiService from './apiService';

// Use the application's shared API client so address requests always use the
// same NEXT_PUBLIC_API_BASE_URL, portal header, and authentication handling as
// every other frontend request. A separate client previously fell back to
// localhost:5000 whenever NEXT_PUBLIC_API_URL was unset, including production.
const api = apiService;

// Location data changes rarely. Cache in-flight and completed requests so opening
// multiple address forms does not make duplicate calls for the same dropdown.
const locationCache = new Map();
const getCached = (key, request) => {
  if (!locationCache.has(key)) {
    locationCache.set(key, request().catch((error) => {
      locationCache.delete(key);
      throw error;
    }));
  }
  return locationCache.get(key);
};

// Add auth token if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* ===========================
   PROVINCES
=========================== */
export const getAllProvinces = async () => {
  try {
    const response = await getCached('provinces', () => api.get('/addresses/provinces'));
    return response.data.data || response.data; // Handle both response structures
  } catch (error) {
    console.error('Error fetching provinces:', error);
    return [];
  }
};

export const getProvinceById = async (provinceId) => {
  const response = await api.get(`/addresses/provinces/${provinceId}`);
  return response.data;
};

/* ===========================
   DISTRICTS (UNDER PROVINCE)
=========================== */
export const getDistrictsByProvince = async (provinceId) => {
  try {
    const response = await getCached(`districts:${provinceId}`, () => api.get(`/addresses/provinces/${provinceId}/districts`));
    return response.data.data || response.data;
  } catch (error) {
    console.error('Error fetching districts:', error);
    return [];
  }
};

export const getDistrictById = async (provinceId, districtId) => {
  const response = await api.get(`/addresses/provinces/${provinceId}/districts/${districtId}`);
  return response.data;
};

/* ===========================
   MUNICIPALITIES (UNDER DISTRICT)
=========================== */
export const getMunicipalitiesByDistrict = async (provinceId, districtId) => {
  try {
    const response = await getCached(`municipalities:${districtId}`, () => api.get(`/addresses/provinces/${provinceId}/districts/${districtId}/municipalities`));
    return response.data.data || response.data;
  } catch (error) {
    console.error('Error fetching municipalities:', error);
    return [];
  }
};

export const getMunicipalityById = async (provinceId, districtId, municipalityId) => {
  const response = await api.get(`/addresses/provinces/${provinceId}/districts/${districtId}/municipalities/${municipalityId}`);
  return response.data;
};

export const getMunicipalityAreas = async (provinceId, districtId, municipalityId) => {
  try {
    const response = await getCached(`areas:${municipalityId}`, () => api.get(`/addresses/provinces/${provinceId}/districts/${districtId}/municipalities/${municipalityId}/areas`));
    return response.data.data || response.data;
  } catch (error) {
    console.error('Error fetching areas:', error);
    return [];
  }
};

/** Changes the authenticated customer's default address atomically. */
export const setDefaultAddress = async (addressId) => {
  const response = await apiService.post("/addresses/set-default", { addressId });
  return response.data;
};

export default {
  // Provinces
  getAllProvinces,
  getProvinceById,

  // Districts
  getDistrictsByProvince,
  getDistrictById,

  // Municipalities
  getMunicipalitiesByDistrict,
  getMunicipalityById,
  getMunicipalityAreas,
  setDefaultAddress,

};
