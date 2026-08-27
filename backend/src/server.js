
import { app } from "./app.js";
import mongoose from "mongoose";
import dotenv from "dotenv";
// import os from "os";
import { initSystemUser } from "./config/systemUser.js";
import { verifyMailConfiguration } from "./services/mailService.js";

// setInterval(() => {
//     const mem = process.memoryUsage();
//     console.log({
//         rssMB: (mem.rss / 1024 / 1024).toFixed(2),
//         heapUsedMB: (mem.heapUsed / 1024 / 1024).toFixed(2),
//         cpuLoad: os.loadavg()[0]
//     });
// }, 5000);

dotenv.config();

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

app.listen(PORT, '0.0.0.0', async () => {
    console.log(`🚀 Server is running at http://localhost:${PORT}`);
    await connectToDatabase();
    await initSystemUser();
    verifyMailConfiguration()
        .then(() => console.log("✅ Email transport is ready."))
        .catch((error) => console.error("❌ Email transport check failed:", error.message));
});

async function connectToDatabase() {
    if (!MONGO_URI) {
        console.warn("⚠️  MONGO_URI not defined. Skipping database connection.");
        return;
    }

    try {
        await mongoose.connect(MONGO_URI, {
            // Optional: add options for better compatibility
            // useNewUrlParser: true,
            // useUnifiedTopology: true,
        });
        console.log("✅ MongoDB connected successfully.");


    } catch (error) {
        console.error("❌ MongoDB connection failed:", error.message);
        // Log more if needed, but DO NOT exit
    }
}
