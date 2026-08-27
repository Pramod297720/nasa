import mongoose from "mongoose";

const MONGO_URI = "mongodb://localhost:27017/yourdbname"; // TODO: Replace with your actual connection string

async function dropOldVendorOrderIndex() {
    try {
        await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
        const result = await mongoose.connection.collection("vendororders").dropIndex("orderId_1");
        console.log("✅ Dropped old unique index on orderId:", result);
    } catch (err) {
        if (err.codeName === 'IndexNotFound') {
            console.log("ℹ️ Index 'orderId_1' not found, nothing to drop.");
        } else {
            console.error("❌ Error dropping index:", err);
        }
    } finally {
        await mongoose.disconnect();
    }
}

dropOldVendorOrderIndex();
