export default function addIdVirtual(schema) {
    schema.virtual('id').get(function () {
        return this._id.toString();
    });

    schema.set('toJSON', {
        virtuals: true,
        versionKey: false,
        transform: (_, ret) => {
            delete ret._id; // hide _id
        },
    });

    schema.set('toObject', { virtuals: true });
}

