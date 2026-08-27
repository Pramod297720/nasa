import { HTTP400Error, HTTP404Error, HTTP503Error } from "../../errors/httpErrors.js";
import { Cart } from "../../model/cart.js";
import { getBranches, getRate } from "../NCM/ncm.service.js";
import { getBranchFromAddress } from "../logistics/routing.service.js";

const NCM_BRANCH_CACHE_TTL_MS = 10 * 60 * 1000;
let ncmBranchCache = { expiresAt: 0, names: new Set() };

const NCM_DEMO_BRANCH_ALIASES = {
  CHABAHIL: "TINKUNE",
  SATDOBATO: "TINKUNE",
  LALITPUR: "TINKUNE",
  KATHMANDU: "TINKUNE",
  BHAKTAPUR: "TINKUNE",
  SURYABINAYAK: "TINKUNE",
  JOMSOM: "POKHARA",
};
const NCM_FALLBACK_RATE_BRANCH = String(process.env.NCM_FALLBACK_RATE_BRANCH || "POKHARA")
  .trim()
  .toUpperCase();

/**
 * Calculates a cached-equivalent quote from the current cart and an address.
 * Branches are resolved internally; no persisted customer address branch is read.
 */
export const getOrderShippingChargesService = async (userId, addressData) => {
  const [cart, destinationRoute] = await Promise.all([
    getUserCart(userId),
    getBranchFromAddress(addressData),
  ]);
  const vendors = uniqueVendors(cart, addressData.items);
  if (!vendors.length) throw new HTTP404Error("No vendors found for selected cart items.");

  const charges = await Promise.all(vendors.map(async (vendor) => {
    const originRoute = await getVendorOriginRoute(vendor);
    const fromBranch = await getNcmRateBranchName(originRoute.branchName);
    const toBranch = await getNcmRateBranchName(destinationRoute.branchName);
    const charge = await getNcmShippingCharge(fromBranch, toBranch);
    return {
      vendorId: vendor._id.toString(),
      vendorName: vendor.vendorName,
      fromBranch,
      toBranch,
      originBranch: originRoute.branchName,
      destinationBranch: destinationRoute.branchName,
      charge,
    };
  }));

  const vendorWiseCharge = Object.fromEntries(charges.map(({ vendorId, charge }) => [vendorId, charge]));
  return {
    vendorWiseCharge,
    vendorCharges: charges,
    vendorCount: vendors.length,
    totalShippingCharge: charges.reduce((total, { charge }) => total + charge, 0),
    destinationRoute,
  };
};

async function getUserCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: "items.product",
    populate: { path: "vendor" },
  });
  if (!cart) throw new HTTP404Error("Cart not found.");
  return cart;
}

function uniqueVendors(cart, scopedItems = null) {
  const scopedKeys = Array.isArray(scopedItems) && scopedItems.length
    ? new Set(scopedItems.map((item) => `${item.productId}:${item.variantId || ""}`))
    : null;

  return [...new Map(
    cart.items
      .filter((item) => {
        if (!scopedKeys) return true;
        return scopedKeys.has(`${item.product?._id?.toString() || item.product?.toString()}:${item.variant?.toString() || ""}`);
      })
      .map((item) => item.product?.vendor)
      .filter(Boolean)
      .map((vendor) => [vendor._id.toString(), vendor]),
  ).values()];
}

async function getVendorOriginRoute(vendor) {
  try {
    return await getBranchFromAddress(vendor.physicalAddress);
  } catch (error) {
    throw new HTTP400Error(
      `Vendor ${vendor?.vendorName || vendor?._id || ""} needs a valid delivery origin address before NCM charges can be calculated.`,
      "VENDOR_ORIGIN_ADDRESS_REQUIRED",
    );
  }
}

async function getNcmRateBranchName(branchName) {
  const normalized = String(branchName || "").trim().toUpperCase();
  if (!normalized) throw new HTTP400Error("NCM branch name is required.");

  const supportedNames = await getSupportedNcmBranchNames();
  if (supportedNames.has(normalized)) return normalized;

  const alias = NCM_DEMO_BRANCH_ALIASES[normalized];
  if (alias && supportedNames.has(alias)) return alias;

  if (NCM_FALLBACK_RATE_BRANCH && supportedNames.has(NCM_FALLBACK_RATE_BRANCH)) {
    return NCM_FALLBACK_RATE_BRANCH;
  }

  throw new HTTP400Error(
    `NCM rate is not available for branch ${branchName}. Please sync NCM branches or add a branch alias.`,
    "NCM_BRANCH_NOT_SUPPORTED",
  );
}

async function getSupportedNcmBranchNames() {
  if (ncmBranchCache.expiresAt > Date.now()) return ncmBranchCache.names;

  let names;
  try {
    const response = await getBranches();
    const branches = Array.isArray(response)
      ? response
      : response?.data || response?.branches || [];
    names = new Set(
      branches
        .map((branch) => String(branch?.name || branch?.branchName || "").trim().toUpperCase())
        .filter(Boolean),
    );
    if (!names.size) {
      throw new Error("NCM returned no delivery branches");
    }
  } catch (error) {
    throw new HTTP503Error(
      `Cannot load NCM delivery branches: ${getNcmErrorMessage(error)}`,
      "NCM_BRANCH_SERVICE_UNAVAILABLE",
    );
  }

  ncmBranchCache = {
    names,
    expiresAt: Date.now() + NCM_BRANCH_CACHE_TTL_MS,
  };
  return names;
}

async function getNcmShippingCharge(fromBranch, toBranch) {
  try {
    const response = await getRate({
      fromBranch,
      toBranch,
      deliveryType: "Door2Door",
    });
    const rawCharge =
      response?.charge ??
      response?.data?.charge ??
      response?.data?.data?.charge ??
      response?.rate ??
      response?.data?.rate ??
      response?.amount ??
      response?.data?.amount;
    if (rawCharge === undefined || rawCharge === null || rawCharge === "") {
      throw new Error("NCM did not return a shipping charge");
    }
    const charge = Number(String(rawCharge ?? "").replace(/[^\d.]/g, ""));
    if (!Number.isFinite(charge) || charge < 0) {
      throw new Error("NCM did not return a valid shipping charge");
    }
    return charge;
  } catch (error) {
    throw new HTTP503Error(
      `Cannot calculate NCM shipping charge: ${getNcmErrorMessage(error)}`,
      "NCM_RATE_SERVICE_UNAVAILABLE",
    );
  }
}

function getNcmErrorMessage(error) {
  const status = error?.response?.status;
  if (status === 401 || status === 403) {
    return "NCM rejected the API credentials. Check NCM_TOKEN and NCM_AUTH_SCHEME in the backend environment.";
  }
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return "NCM did not respond before the request timed out.";
  }
  return (
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.response?.data?.error ||
    error?.message ||
    "NCM request failed"
  );
}
