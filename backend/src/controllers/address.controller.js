import mongoose from "mongoose";
import Province from "../model/province.js";
import District from "../model/district.js";
import Municipality from "../model/municipality.js";
import NcmBranch from "../model/ncmBranch.js";

/* ---------------------------
   helpers
----------------------------*/
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const ok = (res, data, message = "OK") =>
  res.status(200).json({ success: true, message, data });

const bad = (res, message = "Invalid request") =>
  res.status(400).json({ success: false, message });

const notFound = (res, message = "Not found") =>
  res.status(404).json({ success: false, message });

/* ---------------------------
   Provinces
----------------------------*/
export const getAllProvinces = async (req, res) => {
  const provinces = await Province.find({})
    .select("code name")
    .sort({ code: 1 });

  return ok(res, provinces);
};

export const getProvinceById = async (req, res) => {
  const { provinceId } = req.params;
  if (!isValidId(provinceId)) return bad(res, "Invalid provinceId");

  const province = await Province.findById(provinceId).select("code name");
  if (!province) return notFound(res, "Province not found");

  return ok(res, province);
};

/* ---------------------------
   Districts
----------------------------*/
export const getDistrictsByProvince = async (req, res) => {
  const { provinceId } = req.params;
  if (!isValidId(provinceId)) return bad(res, "Invalid provinceId");

  const exists = await Province.exists({ _id: provinceId });
  if (!exists) return notFound(res, "Province not found");

  const districts = await District.find({ province: provinceId })
    .select("code name province")
    .sort({ name: 1 });

  return ok(res, districts);
};

export const getDistrictById = async (req, res) => {
  const { districtId } = req.params;
  if (!isValidId(districtId)) return bad(res, "Invalid districtId");

  const district =
    await District.findById(districtId).select("code name province");
  if (!district) return notFound(res, "District not found");

  return ok(res, district);
};

/* ---------------------------
   Municipalities
----------------------------*/
export const getMunicipalitiesByDistrict = async (req, res) => {
  const { districtId } = req.params;
  if (!isValidId(districtId)) return bad(res, "Invalid districtId");

  const exists = await District.exists({ _id: districtId });
  if (!exists) return notFound(res, "District not found");

  const municipalities = await Municipality.find({ district: districtId })
    .select("code name nepaliName type district areas")
    .sort({ name: 1 });

  return ok(res, municipalities);
};

export const getMunicipalityById = async (req, res) => {
  const { municipalityId } = req.params;
  if (!isValidId(municipalityId)) return bad(res, "Invalid municipalityId");

  const municipality = await Municipality.findById(municipalityId)
    .select("code name nepaliName type district areas")
    .populate({ path: "district", select: "name code province" });

  if (!municipality) return notFound(res, "Municipality not found");

  return ok(res, municipality);
};

export const getMunicipalityAreas = async (req, res) => {
  const { municipalityId } = req.params;
  if (!isValidId(municipalityId)) return bad(res, "Invalid municipalityId");

  const muni = await Municipality.findById(municipalityId).select("areas name");
  if (!muni) return notFound(res, "Municipality not found");

  // return as a clean list
  const areas = [...(muni.areas || [])].sort((a, b) =>
    String(a).localeCompare(String(b), undefined, { sensitivity: "base" }),
  );
  return ok(res, areas);
};
