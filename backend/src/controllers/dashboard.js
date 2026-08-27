// dashboard.js
import { Product } from "../model/product.js";
import { StockAdjustment } from "../model/stockAdjustment.js";
import { User } from "../model/user.js";
import { Vendor } from "../model/vendor.js";
import { Brand } from "../model/brand.js";
import { Category } from "../model/category.js";
import { SubCategory } from "../model/subcategory.js";
import { mapIds } from "../utils/mapIds.js";
import { VendorFollow } from "../model/vendorFollow.js";


export const getDashboardData = async (req, res) => {
    try {
        const reqUserId = req.userId;
        const user = await User.findOne({ _id: reqUserId }).lean();
        let data;
        if (user.role === 'vendor_user') {
            data = await getVendorDashboardData(user.vendor);
        }
        if (user.role === 'admin' || user.role === 'super_admin') {
            data = await getAdminDashboardData();
        }

        return res.status(200).json({
            success: true,
            message: "Dashboard data retrieved successfully",
            data: mapIds(data)
        });

    } catch (error) {
        throw error;
    }
};

const getVendorDashboardData = async (vendorId) => {
    try {
        const totalProducts = await Product.countDocuments({ vendor: vendorId, status: { $in: ['active', 'inactive'] }, markedForDeletion: false });
        const totalActiveProducts = await Product.countDocuments({ vendor: vendorId, status: 'active', markedForDeletion: false });
        const totalUsers = await User.countDocuments({ vendor: vendorId, status: { $in: ['active'] } });
        const totalStockAdjustments = await StockAdjustment.countDocuments({ vendor: vendorId });
        const vendorFollowersCount = await VendorFollow.countDocuments({ vendor: vendorId });
        const lowStockProducts = await Product.find({
            vendor: vendorId,
            status: 'active',
            markedForDeletion: false,
            $expr: { $lt: ["$quantity", 10] }
        })
            .select('_id name quantity category price thumbnailImage')
            .populate('category', 'name')
            .sort({ quantity: 1 });
        return {
            totalProducts,
            totalActiveProducts,
            totalUsers,
            totalStockAdjustments,
            lowStockProducts: lowStockProducts || [],
            vendorFollowersCount
        };
    } catch (error) {
        throw error;
    }
};

const getAdminDashboardData = async () => {
    try {
        const totalProducts = await Product.countDocuments({ status: { $in: ['active', 'inactive'] }, markedForDeletion: false });
        const totalUsers = await User.countDocuments({ status: { $in: ['active', 'inactive'] } });
        const totalVendors = await Vendor.countDocuments({ status: { $in: ['active', 'inactive'] }, markedForDeletion: false });
        const totalBrands = await Brand.countDocuments({ status: { $in: ['active', 'inactive'] }, markedForDeletion: false });
        const totalCategories = await Category.countDocuments({ status: { $in: ['active', 'inactive'] }, markedForDeletion: false });
        const totalSubCategories = await SubCategory.countDocuments({ status: { $in: ['active', 'inactive'] }, markedForDeletion: false });

        const pendingDocumentApprovalVendors = await Vendor.countDocuments({
            status: { $in: ["active", "inactive"] },
            markedForDeletion: { $ne: true },
            documents: {
                $elemMatch: {
                    verified: false,
                    verifiedAt: null,
                    rejectedAt: null
                }
            }
        });

        return {
            totalProducts,
            totalUsers,
            totalVendors,
            totalBrands,
            totalCategories,
            totalSubCategories,
            pendingDocumentApprovalVendors
        };
    } catch (error) {
        throw error;
    }
};