import mongoose from "mongoose";
import { HTTP400Error } from "../../errors/httpErrors.js";
import Province from "../../model/province.js";
import District from "../../model/district.js";
import Municipality from "../../model/municipality.js";

const getId = (address, key) => address?.[`${key}Id`] || address?.[key];
const isValidId = (value) => mongoose.Types.ObjectId.isValid(value);

/** Central authority for delivery address validation and normalization. */
export async function validateDeliveryAddress(address, { session } = {}) {
  const provinceId = getId(address, "province");
  const districtId = getId(address, "district");
  const municipalityId = getId(address, "municipality");
  const area = String(address?.areaId || address?.area || "").trim();
  const landmark = String(address?.landmark || "").trim();
  if (![provinceId, districtId, municipalityId].every(isValidId)) {
    throw new HTTP400Error("A valid province, district, and municipality are required.");
  }
  if (!area || !landmark) throw new HTTP400Error("Area and landmark are required.");

  let provinceQuery = Province.findById(provinceId).select("_id name").lean();
  let districtQuery = District.findOne({ _id: districtId, province: provinceId }).select("_id name province").lean();
  let municipalityQuery = Municipality.findOne({ _id: municipalityId, district: districtId })
    .select("_id name district areas")
    .lean();
  if (session) {
    provinceQuery = provinceQuery.session(session);
    districtQuery = districtQuery.session(session);
    municipalityQuery = municipalityQuery.session(session);
  }
  const [province, district, municipality] = await Promise.all([provinceQuery, districtQuery, municipalityQuery]);
  if (!province) throw new HTTP400Error("Province was not found.");
  if (!district) throw new HTTP400Error("District does not belong to the selected province.");
  if (!municipality) throw new HTTP400Error("Municipality does not belong to the selected district.");

  const canonicalArea = municipality.areas?.find(
    (candidate) => candidate.trim().toLocaleLowerCase() === area.toLocaleLowerCase(),
  ) || area;

  const type = String(address.type || "other").trim().toLowerCase();
  if (!type || type.length > 40) {
    throw new HTTP400Error("Address type must be between 1 and 40 characters.");
  }

  return {
    fullName: String(address.fullName || "").trim(),
    phone1: String(address.phone1 || "").trim(),
    phone2: String(address.phone2 || "").trim(),
    province: province._id,
    district: district._id,
    municipality: municipality._id,
    area: canonicalArea,
    landmark,
    postalCode: String(address.postalCode || "").trim(),
    type,
  };

}
