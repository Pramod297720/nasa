function addSystemFilter(next) {
    console.log(this.getQuery());
    if (this.getQuery().role === "system") {
        return next();
    }

    this.where({ role: { $ne: "system" } });
    next();
}
export default function excludeSystemUser(schema) {


    schema.pre("find", addSystemFilter);
    schema.pre("findOne", addSystemFilter);
    schema.pre("findOneAndUpdate", addSystemFilter);
    schema.pre("count", addSystemFilter);
    schema.pre("countDocuments", addSystemFilter);
    schema.pre("estimatedDocumentCount", addSystemFilter);
}
