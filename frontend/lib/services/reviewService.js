import apiService from "./apiService";

const reviewService = {
  getReviews: async ({
    reviewableId,
    reviewableModel = "Product",
    page = 1,
    size = 5,
  }) => {
    const response = await apiService.get(
      `/reviews/${encodeURIComponent(reviewableModel)}/${encodeURIComponent(reviewableId)}`,
      { params: { page, size, sortField: "createdAt", sortOrder: "desc" } },
    );
    return response.data;
  },

  createReview: async ({ reviewableId, reviewableModel = "Product", rating, comment }) => {
    const response = await apiService.post("/reviews", {
      reviewable: reviewableId,
      reviewableModel,
      rating,
      comment: comment.trim(),
    });
    return response.data;
  },
};

export default reviewService;
