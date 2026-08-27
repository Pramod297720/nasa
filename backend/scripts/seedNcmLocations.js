import "dotenv/config";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";

import Province from "../src/model/province.js";
import District from "../src/model/district.js";
import Municipality from "../src/model/municipality.js";
import NcmBranch from "../src/model/ncmBranch.js";

const DATA_PATH = path.resolve("src/data/nepal_can_move_locations.json");

function loadJson(filePath) {
  if (!fs.existsSync(filePath)) throw new Error(`File not found: ${filePath}`);
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

function normalizeName(s) {
  return String(s || "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

// deterministic-ish numeric code from a name
function nameToCode(name, min = 1, max = 999999) {
  const str = normalizeName(name);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  const range = max - min + 1;
  return min + (hash % range);
}

function splitAreas(areasCovered) {
  if (!areasCovered) return [];
  return String(areasCovered)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function parseCoordinates(raw) {
  // JSON has "" often; but handle "lat,lng"
  if (!raw) return { lat: null, lng: null };
  const s = String(raw).trim();
  if (!s) return { lat: null, lng: null };

  const parts = s.split(",").map((p) => p.trim());
  if (parts.length !== 2) return { lat: null, lng: null };

  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return { lat: null, lng: null };
  return { lat, lng };
}

async function connectDb() {
  const uri =
    process.env.MONGO_URI ||
    process.env.DATABASE_URL ||
    "mongodb://127.0.0.1:27017/Nasa _nepal";

  await mongoose.connect(uri);
  console.log("✅ MongoDB connected:", uri);
}

/**
 * Province: { code(unique), name }
 * Your dataset region looks like: GANDAKI, KOSHI, BAGMATI, ...
 * To avoid code collisions, map known names to stable codes.
 */
const PROVINCE_CODE_MAP = {
  KOSHI: 1,
  MADHESH: 2,
  BAGMATI: 3,
  GANDAKI: 4,
  LUMBINI: 5,
  KARNALI: 6,
  SUDURPASHCHIM: 7,
  SUDURPASCHIM: 7, // common alt spelling
};

async function upsertProvince(regionNameRaw) {
  const name = normalizeName(regionNameRaw);
  const code = PROVINCE_CODE_MAP[name] ?? nameToCode(name, 1, 99);

  return Province.findOneAndUpdate(
    { name },
    { $setOnInsert: { code, name } },
    { new: true, upsert: true },
  );
}

async function upsertDistrict(districtNameRaw, provinceId) {
  const name = normalizeName(districtNameRaw);
  const code = nameToCode(`${name}:${provinceId}`, 1, 999);

  // Use (province, name) as logical uniqueness for upsert
  return District.findOneAndUpdate(
    { name, province: provinceId },
    { $setOnInsert: { code, name, province: provinceId } },
    { new: true, upsert: true },
  );
}

async function upsertMunicipality(municipalityNameRaw, districtId) {
  const name = normalizeName(municipalityNameRaw);
  const code = nameToCode(`${name}:${districtId}`, 1, 999999);

  return Municipality.findOneAndUpdate(
    { code }, // code is unique
    {
      $setOnInsert: {
        code,
        name,
        district: districtId, // ✅ matches your schema
        areas: [],
        branch: [],
      },
    },
    { new: true, upsert: true },
  );
}

async function seedNcm() {
  const rows = loadJson(DATA_PATH);
  console.log("📦 Loaded rows:", rows.length);

  if (process.env.SEED_RESET === "true") {
    await NcmBranch.deleteMany({});
    console.log("🧹 Cleared NcmBranch (SEED_RESET=true)");
  }

  let createdBranches = 0;
  let updatedBranches = 0;

  // muniId(string) -> Set(areas)
  const muniAreasMap = new Map();
  // muniId(string) -> Set(branchId)
  const muniBranchMap = new Map();

  for (const r of rows) {
    const region = r.region;
    const districtName = r.district;
    const municipalityName = r.municipality;

    if (!region || !districtName || !municipalityName) continue;

    // 1) Upsert hierarchy
    const provinceDoc = await upsertProvince(region);
    const districtDoc = await upsertDistrict(districtName, provinceDoc._id);
    const muniDoc = await upsertMunicipality(municipalityName, districtDoc._id);

    // 2) Parse row data
    const areas = splitAreas(r.areas_covered);
    const coords = parseCoordinates(r.coordinates);

    const update = {
      branchName: r.branch_name?.trim(),
      branchCode: r.branch_code?.trim(),
      province: provinceDoc._id,
      district: districtDoc._id,
      municipality: muniDoc._id,
      region: region?.trim(),
      phone: r.phone?.trim(),
      coordinates: coords,
      branchAddress: r.branch_address?.trim(),
      areasCovered: areas,
    };

    // branchCode is required/unique
    if (!update.branchCode) continue;

    // 3) Upsert branch
    let branchDoc = await NcmBranch.findOne({ branchCode: update.branchCode });

    if (!branchDoc) {
      branchDoc = await NcmBranch.create(update);
      createdBranches++;
    } else {
      await NcmBranch.updateOne({ _id: branchDoc._id }, { $set: update });
      updatedBranches++;
    }

    // 4) Aggregate municipality areas + branches
    const muniIdStr = muniDoc._id.toString();

    if (!muniAreasMap.has(muniIdStr)) muniAreasMap.set(muniIdStr, new Set());
    for (const a of areas) muniAreasMap.get(muniIdStr).add(a);

    if (!muniBranchMap.has(muniIdStr)) muniBranchMap.set(muniIdStr, new Set());
    muniBranchMap.get(muniIdStr).add(branchDoc._id.toString());
  }

  // 5) Apply aggregated updates to Municipality
  let updatedMunicipalities = 0;

  for (const [muniIdStr, areaSet] of muniAreasMap.entries()) {
    const areas = Array.from(areaSet);

    const branchIds = Array.from(muniBranchMap.get(muniIdStr) || []).map(
      (id) => new mongoose.Types.ObjectId(id),
    );

    await Municipality.updateOne(
      { _id: muniIdStr },
      {
        $addToSet: {
          areas: { $each: areas },
          branch: { $each: branchIds },
        },
      },
    );

    updatedMunicipalities++;
  }

  console.log("✅ Branch created:", createdBranches);
  console.log("🛠️ Branch updated:", updatedBranches);
  console.log("🏷️ Municipality updated:", updatedMunicipalities);
  console.log("🎉 NCM locations seed completed");
}

(async function main() {
  try {
    await connectDb();
    await seedNcm();
  } catch (err) {
    console.error("❌ Seed failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    process.exit();
  }
})();
