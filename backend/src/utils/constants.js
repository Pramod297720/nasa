// utils/constants.js

// valid file paths
export const validFilePaths = [
    "temp",
    "products",
    "categories",
    "subcategories",
    "serviceCategories",
    "serviceSubCategories",
    "services",
    "brands",
    "vendors",
    "vendorsQR",
    "mastercontent",
    "banners",
];
export const validImageFileTypes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/svg+xml"
];
export const validVideoFileTypes = [
    "video/mp4",
    "video/webm",
];
export const validDocumentFileTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
];
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100 MB
export const MAX_DOCUMENT_SIZE = 50 * 1024 * 1024; // 50 MB
export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB


export const COMPANYTYPEENUM = [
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

export const BUSINESSTYPEENUM = [
    'AGRICULTURE',
    'AGRO_PROCESSING',
    'APPAREL',
    'AUTOMOTIVE',
    'BANKING',
    'BEAUTY',
    'export CONSTRUCTION',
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
export const PRODUCT_CONDITION = {
    SECOND_HAND: "second-hand",
    NEW: "new",
    ALL: "all",
}
export const SECOND_HAND_PRODUCT_CONDITION = {
    LIKE_NEW: "like new",
    GOOD: "good",
    FAIR: "fair",
    POOR: "poor",
    ALL: "all",
}

export const MASTER_CONTENT_KEYS = [
    "authorization_letter",
    "terms_and_conditions",
    "privacy_policy",
    "return_and_refund_policy",
    "vendor_commission_payment_terms",
    "service_provider_terms",
    "second_hand_marketplace_policy",
    "homepage_hero_image",
    "bulk_product_template",
    "support_email",
    "default_currency",
];

export const MASTER_CONTENT_TYPES = [
    "text",
    "number",
    "json",
    "html",
    "media",
    "document"
];

// strict mapping
export const MASTER_CONTENT_RULES = {
    authorization_letter: {
        type: "document",                 // document category
        allowedExtensions: [".doc", ".docx", ".pdf"],
        maxFiles: 1,                       // only 1 file allowed
    },
    terms_and_conditions: {
        type: "document",                 // document category
        allowedExtensions: [".pdf"],
        maxFiles: 1,                       // only 1 file allowed
    },
    privacy_policy: {
        type: "document",                 // document category
        allowedExtensions: [".pdf"],
        maxFiles: 1,                       // only 1 file allowed
    },
    return_and_refund_policy: {
        type: "document",                 // document category
        allowedExtensions: [".pdf"],
        maxFiles: 1,                       // only 1 file allowed
    },
    vendor_commission_payment_terms: {
        type: "document",                 // document category
        allowedExtensions: [".pdf"],
        maxFiles: 1,                       // only 1 file allowed
    },
    service_provider_terms: {
        type: "document",                 // document category
        allowedExtensions: [".pdf"],
        maxFiles: 1,                       // only 1 file allowed
    },
    second_hand_marketplace_policy: {
        type: "document",                 // document category
        allowedExtensions: [".pdf"],
        maxFiles: 1,                       // only 1 file allowed
    },
    homepage_hero_image: {
        type: "media",
        allowedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
        maxFiles: 1,
    },
    bulk_product_template: {
        type: "document",
        allowedExtensions: [".xlsx", ".csv"],
        maxFiles: 1,
        documentTypes: ["template_products"],
    },
    support_email: {
        type: "text",
        maxFiles: 0, // not applicable
    },
    default_currency: {
        type: "json",
        maxFiles: 0, // not applicable
    },
};



export const USER_ACTIVITY_LOG_TAGS = {
    "PRODUCT_UPDATE": ["PRODUCT", "UPDATE"],
}










