import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { User } from "../src/model/user.js";

dotenv.config();

const seedAdmin = async () => {
    try {
        const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const password = process.env.ADMIN_PASSWORD;
        const role = process.env.ADMIN_ROLE || "admin";
        const name = process.env.ADMIN_NAME || email?.split("@")[0];

        if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not defined");
        if (!email) throw new Error("ADMIN_EMAIL is required");
        if (!password) throw new Error("ADMIN_PASSWORD is required");
        if (!["admin", "super_admin"].includes(role)) {
            throw new Error("ADMIN_ROLE must be admin or super_admin");
        }

        await mongoose.connect(process.env.MONGO_URI);
        const hashedPassword = await bcrypt.hash(password, 10);
        const now = new Date();

        const admin = await User.findOneAndUpdate(
            { email, includeDeleted: true },
            {
                $set: {
                    name,
                    password: hashedPassword,
                    role,
                    status: "active",
                    verifiedDate: now,
                    markedForDeletion: false,
                    deletionDate: null,
                    oauthProvider: null,
                    oauthId: null,
                },
                $unset: {
                    refreshToken: 1,
                    verificationToken: 1,
                    verificationTokenSentAt: 1,
                },
            },
            { new: true, upsert: true, setDefaultsOnInsert: true },
        );

        console.log(`Admin account ready: ${admin.email} (${admin.role})`);
    } catch (error) {
        console.error("Error seeding admin:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect().catch(() => {});
    }
};

seedAdmin();
