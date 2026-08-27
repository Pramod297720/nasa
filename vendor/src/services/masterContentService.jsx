import apiService from "@/lib/apiService.js";

const masterContentService = {
    // GET /master-content/keys - Get all available master content keys
    getMasterContentKeys: async () => {
        try {
            const response = await apiService.get("/master-content/keys");
            return response.data;
        } catch (error) {
            console.error("Failed to fetch master content keys:", error);
            throw error;
        }
    },

    // GET /master-content - Get all master content (with pagination and filters)
    getAllMasterContent: async ({
        pageIndex = 1,
        pageSize = 10,
        searchTerm = "",
        key = "",
        sortField = "createdAt",
        sortOrder = "desc",
    } = {}) => {
        try {
            const response = await apiService.get("/master-content", {
                params: {
                    pageIndex,
                    pageSize,
                    searchTerm,
                    key,
                    sortField,
                    sortOrder,
                },
            });
            return response.data;
        } catch (error) {
            console.error("Failed to fetch master content:", error);
            throw error;
        }
    },

    // GET /master-content/key/:key - Get master content by key
    getMasterContentByKey: async (key) => {
        try {
            const response = await apiService.get(`/master-content/key/${key}`);
            return response.data;
        } catch (error) {
            console.error(`Failed to fetch master content by key ${key}:`, error);
            throw error;
        }
    },

    // GET /master-content/:id - Get master content by ID
    getMasterContentById: async (id) => {
        try {
            const response = await apiService.get(`/master-content/${id}`);
            return response.data;
        } catch (error) {
            console.error(`Failed to fetch master content by ID ${id}:`, error);
            throw error;
        }
    },

    // POST /master-content - Create new master content (admin only)
    createMasterContent: async (masterContentData) => {
        try {
            const response = await apiService.post("/master-content", masterContentData);
            return response.data;
        } catch (error) {
            console.error("Failed to create master content:", error);
            throw error;
        }
    },

    // PATCH /master-content/:id - Update master content (admin only)
    updateMasterContent: async (id, masterContentData) => {
        try {
            const response = await apiService.patch(`/master-content/${id}`, masterContentData);
            return response.data;
        } catch (error) {
            console.error(`Failed to update master content ${id}:`, error);
            throw error;
        }
    },

    // DELETE /master-content/:id - Delete master content (admin only)
    deleteMasterContent: async (id) => {
        try {
            const response = await apiService.delete(`/master-content/${id}`);
            return response.data;
        } catch (error) {
            console.error(`Failed to delete master content ${id}:`, error);
            throw error;
        }
    },

    // Additional utility methods

    // Search master content by multiple criteria
    searchMasterContent: async ({
        query = "",
        keys = [],
        tags = [],
        pageIndex = 1,
        pageSize = 10,
    } = {}) => {
        try {
            const response = await apiService.get("/master-content", {
                params: {
                    searchTerm: query,
                    keys: keys.join(","),
                    tags: tags.join(","),
                    pageIndex,
                    pageSize,
                },
            });
            return response.data;
        } catch (error) {
            console.error("Failed to search master content:", error);
            throw error;
        }
    },

    // Get master content by multiple keys
    getMasterContentByKeys: async (keys = []) => {
        try {
            const response = await apiService.post("/master-content/bulk-keys", {
                keys,
            });
            return response.data;
        } catch (error) {
            console.error("Failed to fetch master content by keys:", error);
            throw error;
        }
    },

    // Bulk update master content
    bulkUpdateMasterContent: async (updates = []) => {
        try {
            const response = await apiService.patch("/master-content/bulk", {
                updates,
            });
            return response.data;
        } catch (error) {
            console.error("Failed to bulk update master content:", error);
            throw error;
        }
    },

    // Get master content statistics
    getMasterContentStats: async () => {
        try {
            const response = await apiService.get("/master-content/stats");
            return response.data;
        } catch (error) {
            console.error("Failed to fetch master content statistics:", error);
            throw error;
        }
    },
};

export default masterContentService;
