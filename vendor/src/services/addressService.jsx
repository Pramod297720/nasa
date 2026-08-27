import apiService from "@/lib/apiService";

const BASE_URL = "/addresses";

/* ===========================
     PROVINCES
=========================== */
export const getAllProvinces = async () => {
    const response = await apiService.get(`${BASE_URL}/provinces`);
    return response.data;
};

export const getProvinceById = async (provinceId) => {
    const response = await apiService.get(`${BASE_URL}/provinces/${provinceId}`);
    return response.data;
};

/* ===========================
     DISTRICTS (UNDER PROVINCE)
=========================== */
export const getDistrictsByProvince = async (provinceId) => {
    const response = await apiService.get(
        `${BASE_URL}/provinces/${provinceId}/districts`,
    );
    return response.data;
};

export const getDistrictById = async (provinceId, districtId) => {
    const response = await apiService.get(
        `${BASE_URL}/provinces/${provinceId}/districts/${districtId}`,
    );
    return response.data;
};

/* ===========================
     MUNICIPALITIES (UNDER DISTRICT)
=========================== */
export const getMunicipalitiesByDistrict = async (provinceId, districtId) => {
    const response = await apiService.get(
        `${BASE_URL}/provinces/${provinceId}/districts/${districtId}/municipalities`,
    );
    return response.data;
};

export const getMunicipalityById = async (
    provinceId,
    districtId,
    municipalityId,
) => {
    const response = await apiService.get(
        `${BASE_URL}/provinces/${provinceId}/districts/${districtId}/municipalities/${municipalityId}`,
    );
    return response.data;
};

export const getMunicipalityAreas = async (
    provinceId,
    districtId,
    municipalityId,
) => {
    const response = await apiService.get(
        `${BASE_URL}/provinces/${provinceId}/districts/${districtId}/municipalities/${municipalityId}/areas`,
    );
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

};
