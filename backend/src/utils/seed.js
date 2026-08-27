import "dotenv/config";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";

import Province from "../model/province.js";
import District from "../model/district.js";
import Municipality from "../model/municipality.js";

// ---------------- PATHS ----------------
const BASE = path.resolve("src/data");

const PROVINCES_PATH = path.join(BASE, "provinces.json");
const DISTRICTS_PATH = path.join(BASE, "districts.json");
const LOCAL_LEVELS_PATH = path.join(BASE, "local_levels.json");
const LOCAL_LEVEL_TYPE_PATH = path.join(BASE, "local_level_type.json");

// ---------------- HELPERS ----------------
function loadJson(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

function pickMunicipalityId(m) {
  // dataset may use municipality_id OR local_level_id
  return m.municipality_id ?? m.local_level_id ?? m.id ?? null;
}

// ✅ CODE-ONLY FIX: drop old bad unique index if it exists
async function dropBadMunicipalityIndex() {
  const collection = mongoose.connection.collection("municipalities");

  let indexes = [];
  try {
    indexes = await collection.indexes();
  } catch (e) {
    // collection might not exist yet
    console.log("ℹ️ municipalities collection has no indexes yet");
    return;
  }

  const badIndex = indexes.find((i) => i.name === "districtId_1_name_1");

  if (badIndex) {
    console.log("⚠️ Dropping old index: districtId_1_name_1");
    await collection.dropIndex("districtId_1_name_1");
    console.log("✅ Old index dropped");
  } else {
    console.log("ℹ️ No old municipality index found");
  }
}

// ---------------- LOAD FILES ----------------
const provincesRaw = loadJson(PROVINCES_PATH);
const districtsRaw = loadJson(DISTRICTS_PATH);
const localLevelsRaw = loadJson(LOCAL_LEVELS_PATH);
const localTypesRaw = loadJson(LOCAL_LEVEL_TYPE_PATH);

const typeMap = new Map(
  localTypesRaw.map((t) => [t.local_level_type_id, t.name]),
);

// ---------------- SEED FUNCTION ----------------
async function seed() {
  const uri =
    process.env.MONGO_URI ||
    process.env.DATABASE_URL ||
    "mongodb://127.0.0.1:27017/Nasa _nepal";

  console.log("🔎 Using Mongo URI:", uri);

  try {
    await mongoose.connect(uri);
    console.log("✅ MongoDB connected for seeding");

    // ✅ Drop old bad index (this solves your duplicate error)
    await dropBadMunicipalityIndex();

    // Clear old data (order matters)
    await Municipality.deleteMany({});
    await District.deleteMany({});
    await Province.deleteMany({});

    // 1️⃣ Provinces
    const provinceMap = new Map(); // province_id -> mongoId
    for (const p of provincesRaw) {
      const created = await Province.create({
        code: p.province_id,
        name: p.name,
        nepaliName: p.nepali_name, // optional if model has it
      });
      provinceMap.set(p.province_id, created._id);
    }
    console.log(`✅ Inserted provinces: ${provincesRaw.length}`);

    // 2️⃣ Districts
    const districtMap = new Map(); // district_id -> mongoId
    for (const d of districtsRaw) {
      const created = await District.create({
        code: d.district_id, // recommended if model has it
        name: d.name,
        nepaliName: d.nepali_name, // optional if model has it
        provinceId: provinceMap.get(d.province_id),
      });
      districtMap.set(d.district_id, created._id);
    }
    console.log(`✅ Inserted districts: ${districtsRaw.length}`);

    // 3️⃣ Municipalities
    let inserted = 0;
    let skipped = 0;

    for (const m of localLevelsRaw) {
      const code = pickMunicipalityId(m);
      const districtMongoId = districtMap.get(m.district_id);

      if (!code || !districtMongoId) {
        skipped++;
        continue;
      }

      await Municipality.create({
        code, // ✅ must exist in Municipality model
        name: m.name,
        nepaliName: m.nepali_name,
        type: typeMap.get(m.local_level_type_id) || "Unknown",
        districtId: districtMongoId,
      });

      inserted++;
    }

    console.log(`✅ Inserted municipalities: ${inserted}`);
    if (skipped > 0) console.log(`⚠️ Skipped municipalities: ${skipped}`);

    console.log("🎉 Nepal location seeding completed successfully");
  } catch (err) {
    console.error("❌ Seeding failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    process.exit();
  }
}

seed();
