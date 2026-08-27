import { User } from "../model/user.js";

let SYSTEM_USER_ID = null;

export const initSystemUser = async () => {
    let systemUser = await User.findOne({ role: "system" });

    if (!systemUser) {
        systemUser = await User.create({
            name: "System",
            email: "system@yourapp.com",
            role: "system",
            status: "active",
        });
        console.log("System user created:", systemUser._id);
    }

    SYSTEM_USER_ID = systemUser._id;
    console.log("✅ System user cached:", SYSTEM_USER_ID);
};

export const getSystemUserId = () => {
    if (!SYSTEM_USER_ID) {
        throw new Error("System user not initialized");
    }
    return SYSTEM_USER_ID;
};
