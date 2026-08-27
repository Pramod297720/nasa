import { HTTP400Error } from "../../errors/httpErrors.js";
import NcmBranch from "../../model/ncmBranch.js";
import { validateDeliveryAddress } from "../address/deliveryAddressValidation.service.js";

const ROUTE_CACHE_TTL_MS = 10 * 60 * 1000;
const routeCache = new Map();
const LEGACY_CITY_BRANCH_ALIASES = {
  lalitpur: "SATDOBATO",
  kathmandu: "CHABAHIL",
  bhaktapur: "SURYABINAYAK",
};

export { validateDeliveryAddress } from "../address/deliveryAddressValidation.service.js";

/**
 * Resolves an internal courier branch. Customer addresses never contain branch data.
 * @param {object} address a validated or raw delivery address
 * @returns {Promise<{branchId: mongoose.Types.ObjectId, branchCode: string, branchName: string, courier: string, zone: string}>}
 */
export async function getBranchFromAddress(address) {
  const normalized = await normalizeAddressForRouting(address);
  const cacheKey = `${normalized.municipality}:${normalized.area.toLocaleLowerCase()}`;
  const cached = routeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.route;

  const escapedArea = normalized.area.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const branch = await NcmBranch.findOne({
    municipality: normalized.municipality,
    areasCovered: { $regex: `^${escapedArea}$`, $options: "i" },
  })
    .select("_id branchCode branchName region")
    .lean()
    || await NcmBranch.findOne({ municipality: normalized.municipality })
      .sort({ branchName: 1 })
      .select("_id branchCode branchName region")
      .lean();

  if (!branch) {
    throw new HTTP400Error("No delivery branch available for this location.");
  }

  const route = {
    branchId: branch._id,
    branchCode: branch.branchCode,
    branchName: branch.branchName,
    courier: "NCM",
    zone: branch.region || "standard",
  };
  routeCache.set(cacheKey, { route, expiresAt: Date.now() + ROUTE_CACHE_TTL_MS });
  return route;
}

async function normalizeAddressForRouting(address) {
  const plainAddress = toPlainAddress(address);
  try {
    return await validateDeliveryAddress(plainAddress);
  } catch (error) {
    const legacyBranch = await findLegacyAddressBranch(plainAddress);
    if (!legacyBranch) throw error;

    return {
      province: legacyBranch.province,
      district: legacyBranch.district,
      municipality: legacyBranch.municipality,
      area: firstAddressText(plainAddress) || legacyBranch.branchName,
      landmark: String(plainAddress?.landmark || plainAddress?.street || legacyBranch.branchAddress || "").trim(),
    };
  }
}

function toPlainAddress(address) {
  if (!address) return {};
  if (typeof address.toObject === "function") return address.toObject({ getters: false, virtuals: false });
  return address;
}

async function findLegacyAddressBranch(address) {
  const searchTerms = [
    address?.area,
    address?.street,
    address?.city,
    address?.district,
    address?.state,
  ]
    .map((value) => String(value || "").trim())
    .filter((value) => value.length >= 3);

  for (const term of searchTerms) {
    const aliasBranchName = LEGACY_CITY_BRANCH_ALIASES[term.toLocaleLowerCase()];
    if (!aliasBranchName) continue;

    const branch = await NcmBranch.findOne({ branchName: aliasBranchName })
      .select("_id branchCode branchName region province district municipality branchAddress")
      .lean();
    if (branch) return branch;
  }

  for (const term of searchTerms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const branch = await NcmBranch.findOne({
      $or: [
        { branchName: { $regex: `^${escaped}$`, $options: "i" } },
        { branchAddress: { $regex: escaped, $options: "i" } },
        { areasCovered: { $regex: escaped, $options: "i" } },
      ],
    })
      .select("_id branchCode branchName region province district municipality branchAddress")
      .lean();
    if (branch) return branch;
  }

  return null;
}

function firstAddressText(address) {
  return [address?.area, address?.street, address?.city]
    .map((value) => String(value || "").trim())
    .find(Boolean);
}

export function clearRoutingCache() {
  routeCache.clear();
}
