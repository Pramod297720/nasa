// src/utils/constants.js
// this file will store the constants for the app such as
// the default language, and any other constants that are used throughout the app



const APPTHEME = {
    LIGHT: 'light',
    DARK: 'dark',
    SYSTEM: 'system'
};

const APPTHEMESTORAGEKEY = 'Nasa nepal-admin-app-theme';

const BUSINESSTYPEENUM = [
    'AGRICULTURE',
    'AGRO_PROCESSING',
    'APPAREL',
    'AUTOMOTIVE',
    'BANKING',
    'BEAUTY',
    'CONSTRUCTION',
    'CONSULTANCY',
    'COURIER',
    'DEFENSE',
    'DESIGN',
    'E_COMMERCE',
    'EDUCATION',
    'ELECTRICAL',
    'ENERGY',
    'ENTERTAINMENT',
    'EVENTS',
    'EXPORT_IMPORT',
    'FINTECH',
    'FOOD',
    'FURNITURE',
    'GREEN_TECH',
    'HEALTHCARE',
    'HOSPITALITY',
    'INSURANCE',
    'IT_SOFTWARE',
    'JEWELLERY',
    'LEGAL',
    'LOGISTICS',
    'MANUFACTURING',
    'MARKETING',
    'MEDIA',
    'MINING',
    'NON_PROFIT',
    'PHARMACEUTICALS',
    'PRINTING',
    'REAL_ESTATE',
    'RETAIL',
    'SECURITY',
    'SERVICES',
    'SPORTS',
    'STARTUP',
    'TECHNOLOGY',
    'TELECOM',
    'TOURISM',
    'TRANSPORT',
    'WASTE_MANAGEMENT',
    'WHOLESALE',
    'OTHER'
];



const BUSINESSTYPEENUMSELECTOPTION = BUSINESSTYPEENUM.map((type) => ({
    value: type,
    label: type
        .replace(/_/g, " ") // replace underscores with spaces
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase()) // capitalize each word
}));
const COMPANYTYPEENUM = [
    'PRIVATE_LIMITED',
    'PUBLIC_LIMITED',
    'PARTNERSHIP',
    'SOLE_PROPRIETORSHIP',
    'GOVERNMENT',
    'SEMI_GOVERNMENT',
    'NGO',
    'INGO',
    'COOPERATIVE',
    'JOINT_VENTURE',
    'NON_PROFIT',
    'TRUST',
    'ASSOCIATION',
    'OTHER'
];

const COMPANYTYPEENUMSELECTOPTION = COMPANYTYPEENUM.map((type) => ({
    value: type,
    label: type
        .replace(/_/g, " ") // replace underscores with spaces
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase()) // capitalize each word
}));



const USERROLES = {
    SUPERADMIN: 'super_admin',
    ADMIN: 'admin',
    VENDORUSER: 'vendor_user',
    USER: 'user'
};
// export constants

export {
    APPTHEME,
    APPTHEMESTORAGEKEY,
    BUSINESSTYPEENUM,
    BUSINESSTYPEENUMSELECTOPTION,
    COMPANYTYPEENUM,
    COMPANYTYPEENUMSELECTOPTION,
    USERROLES
};
