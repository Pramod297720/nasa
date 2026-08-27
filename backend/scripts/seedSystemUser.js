import mongoose from "mongoose";
import dotenv from "dotenv";
import { initSystemUser } from "../src/config/systemUser.js";

dotenv.config();

const seedSystemUser = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is not defined");
        }

        await mongoose.connect(process.env.MONGO_URI);
        await initSystemUser();
        await mongoose.disconnect();
    } catch (error) {
        console.error("Error seeding system user:", error);
        await mongoose.disconnect().catch(() => {});
        process.exitCode = 1;
    }
};

seedSystemUser();
