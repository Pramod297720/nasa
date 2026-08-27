// isAdminCheckHelper.js

export const isAdmin = (user) => {
    return user && (user.role === 'admin' || user.role === 'super_admin');
}
export const isSuperAdmin = (user) => {
    return user?.role === 'super_admin';
}
// const isVendorUser = (user) => {
//     return user && (user.role === 'vendor_user');
// }

