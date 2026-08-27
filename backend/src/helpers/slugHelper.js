


export const generateUniqueSlug = async (name, Model) => {
    const baseSlug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    let slug = baseSlug;
    let suffix = 1;
    while (true) {
        const existing = await Model.findOne({ slug });
        if (!existing) return slug;
        slug = `${baseSlug}-${suffix++}`;
    }
};
