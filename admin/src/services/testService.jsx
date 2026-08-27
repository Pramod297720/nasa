import webhookService from "@/lib/webhookService";

const testService = {
  postNCMWebhookTest: async ({ order_id, status, event, test }) => {
    try {
      const response = await webhookService.post("/ncm", {
        order_id,
        status,
        event,
        test,
      });
      return response.data;
    } catch (error) {
      console.error("Failed to post NCM webhook test:", error);
      throw error;
    }
  },
};

export default testService;
