// src/features/dashboard/loaders/dashboardLoader.js

export async function dashboardLoader() {
    try {
        const userData = [
            {
                id: 1,
                name: "John Doe",
                email: "john.doe@email.com"
            }, {
                id: 2,
                name: "Jane Smith",
                email: "jane.smith@email.com"
            }
        ];
        return userData;
    } catch (error) {
        throw new Error("Failed to load user data");
    }
}
