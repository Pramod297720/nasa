import mongoose from "mongoose";
import { User } from "../model/user.js";
import { Vendor } from "../model/vendor.js";
import { Order } from "../model/order.js";
import { VendorOrder } from "../model/vendorOrder.js";
import { HTTP400Error, HTTP403Error, HTTP404Error } from "../errors/httpErrors.js";
import { isAuth } from "./isAuth.js";

/** Canonical authentication middleware. `isAuth` remains an alias for legacy routes. */
export const requireAuth = isAuth;

const loadUser = async (req) => {
  if (req.authUser) return req.authUser;
  const user = await User.findById(req.userId).select("role vendor");
  if (!user) throw new HTTP403Error("Unauthorized");
  req.authUser = user;
  return user;
};

export const requireRole = (...roles) => async (req, _res, next) => {
  try {
    const user = await loadUser(req);
    if (!roles.includes(user.role)) throw new HTTP403Error("Insufficient permissions");
    next();
  } catch (error) { next(error); }
};

export const requireAdmin = requireRole("admin", "super_admin");
export const requireVendor = requireRole("vendor_user");
export const requireCustomer = requireRole("customer");

const validId = (id, label) => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new HTTP400Error(`A valid ${label} is required`);
};

/** Customer may access only their own main order; admins may access any. */
export const requireOrderOwner = async (req, _res, next) => {
  try {
    const user = await loadUser(req);
    if (["admin", "super_admin"].includes(user.role)) return next();
    if (user.role !== "customer") throw new HTTP403Error("Only the customer who placed this order may access it");
    const orderId = req.params.orderId;
    const order = await Order.exists({ orderId, user: user._id });
    if (!order) throw new HTTP404Error("Order not found");
    req.order = order;
    next();
  } catch (error) { next(error); }
};

/** Vendor may access only its own vendor order; admins may access any. */
export const requireVendorOrderOwner = async (req, _res, next) => {
  try {
    const user = await loadUser(req);
    if (["admin", "super_admin"].includes(user.role)) return next();
    if (user.role !== "vendor_user" || !user.vendor) throw new HTTP403Error("Vendor access required");
    validId(req.params.vendorOrderId, "vendor order id");
    const vendorOrder = await VendorOrder.findById(req.params.vendorOrderId).select("vendor orderId");
    if (!vendorOrder) throw new HTTP404Error("Vendor order not found");
    if (vendorOrder.vendor.toString() !== user.vendor.toString()) throw new HTTP403Error("You cannot access another vendor's order");
    if (req.params.orderId) {
      const order = await Order.exists({ _id: vendorOrder.orderId, orderId: req.params.orderId });
      if (!order) throw new HTTP404Error("Order not found");
    }
    req.vendorOrder = vendorOrder;
    next();
  } catch (error) { next(error); }
};

/** Vendor account managers may modify only their assigned vendor; admins may modify any vendor. */
export const requireVendorOwnership = async (req, _res, next) => {
  try {
    const user = await loadUser(req);
    if (["admin", "super_admin"].includes(user.role)) return next();
    if (user.role !== "vendor_user" || !user.vendor) throw new HTTP403Error("Vendor access required");
    validId(req.params.id, "vendor id");
    const vendor = await Vendor.findById(req.params.id).select("accountManager");
    if (!vendor) throw new HTTP404Error("Vendor not found");
    if (vendor._id.toString() !== user.vendor.toString() || vendor.accountManager?.toString() !== user._id.toString()) {
      throw new HTTP403Error("You cannot modify another vendor");
    }
    req.vendor = vendor;
    next();
  } catch (error) { next(error); }
};
