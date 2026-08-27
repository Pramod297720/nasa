import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Star, User, ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "react-toastify";
import reviewService from "@/lib/services/reviewService";


const ReviewSection = ({
  reviewableId,
  reviewableRating,
  reviewableType = "Product",
}) => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const queryClient = useQueryClient();
  const [currentPage, setCurrentPage] = useState(1);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const pageSize = 5;

  const { data: reviewResponse, isLoading, isError } = useQuery({
    queryKey: ["product-reviews", reviewableType, reviewableId, currentPage],
    queryFn: () =>
      reviewService.getReviews({
        reviewableId,
        reviewableModel: reviewableType,
        page: currentPage,
        size: pageSize,
      }),
    enabled: Boolean(reviewableId),
    staleTime: 1000 * 60,
  });

  const reviews = reviewResponse?.data || [];
  const totalReviews = reviewResponse?.pagination?.totalRecords ?? reviews.length;
  const totalPages = reviewResponse?.pagination?.totalPages || 0;

  const createReviewMutation = useMutation({
    mutationFn: () =>
      reviewService.createReview({
        reviewableId,
        reviewableModel: reviewableType,
        rating,
        comment,
      }),
    onSuccess: (response) => {
      const firstPageKey = ["product-reviews", reviewableType, reviewableId, 1];
      const newReview = response?.data;

      if (newReview) {
        queryClient.setQueryData(firstPageKey, (previous) => {
          const previousReviews = previous?.data || [];
          const alreadyIncluded = previousReviews.some(
            (review) => (review.id || review._id) === (newReview.id || newReview._id),
          );
          const reviewsWithNewReview = alreadyIncluded
            ? previousReviews
            : [newReview, ...previousReviews].slice(0, pageSize);
          const previousTotal = previous?.pagination?.totalRecords || 0;

          return {
            ...(previous || {}),
            data: reviewsWithNewReview,
            pagination: {
              ...(previous?.pagination || {}),
              totalRecords: alreadyIncluded ? previousTotal : previousTotal + 1,
              page: 1,
              size: pageSize,
              totalPages: Math.max(
                1,
                Math.ceil((alreadyIncluded ? previousTotal : previousTotal + 1) / pageSize),
              ),
            },
          };
        });
      }

      toast.success("Thank you for reviewing this product!");
      setComment("");
      setRating(0);
      setCurrentPage(1);
      queryClient.invalidateQueries({
        queryKey: ["product-reviews", reviewableType, reviewableId],
        refetchType: "inactive",
      });
    },
    onError: (error) => {
      toast.error(
        error?.response?.data?.message ||
          error?.response?.data?.error?.message ||
          "Unable to submit your review. Please try again.",
      );
    },
  });

  const handleReviewSubmit = (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      toast.info("Please log in to submit a review");
      openAuthModal?.("login");
      return;
    }
    if (!rating) {
      toast.error("Please select a rating.");
      return;
    }
    createReviewMutation.mutate();
  };

  const renderStars = (rating) =>
    Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`h-4 w-4 ${
          index < rating ? "fill-current text-yellow-400" : "text-gray-300"
        }`}
      />
    ));

  const formatDate = (dateString) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex w-fit items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="text-left">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-slate-900">
              {Number(reviewableRating?.averageRating || 0).toFixed(1)}
            </span>
            <div className="flex">
              {renderStars(Math.round(reviewableRating?.averageRating || 0))}
            </div>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Write a review</h3>
          <p className="mt-0.5 text-xs text-slate-500">Rate the product and share your experience.</p>
        </div>
        <Card className="overflow-hidden border-slate-200 bg-white shadow-sm">
            <CardContent className="p-4">
              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <div className="flex w-fit items-center gap-1 rounded-lg bg-amber-50 px-2 py-1" aria-label="Choose a rating from 1 to 5 stars">
                    {Array.from({ length: 5 }, (_, index) => {
                      const starRating = index + 1;
                      return (
                        <button
                          key={starRating}
                          type="button"
                          onClick={() => setRating(starRating)}
                          className="rounded p-1 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          aria-label={`${starRating} star${starRating > 1 ? "s" : ""}`}
                        >
                          <Star
                            className={`h-5 w-5 ${
                              starRating <= rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300"
                            }`}
                          />
                        </button>
                      );
                    })}
                </div>
                <textarea
                    id="review-comment"
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    maxLength={500}
                    rows={1}
                    placeholder="Write a short review"
                    className="min-h-10 w-full resize-none rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                />
                <div>
                  <Button
                    type="submit"
                    size="sm"
                    className="h-9 rounded-lg bg-[#223d7b] px-4 font-medium text-white shadow-sm transition-colors hover:bg-[#172d5b]"
                    disabled={createReviewMutation.isPending}
                  >
                    {createReviewMutation.isPending ? "Submitting..." : "Submit Review"}
                  </Button>
                </div>
              </form>
            </CardContent>
        </Card>
        {isLoading ? (
          Array.from({ length: 2 }).map((_, index) => (
            <Card key={index} className="animate-pulse">
              <CardContent className="space-y-3 p-6">
                <div className="h-5 w-40 rounded bg-slate-200" />
                <div className="h-4 w-24 rounded bg-slate-100" />
                <div className="h-4 w-full rounded bg-slate-100" />
              </CardContent>
            </Card>
          ))
        ) : reviews.length > 0 ? (
          reviews.map((review) => (
            <Card key={review.id || review._id} className="border-slate-200 shadow-sm">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
                      <User className="h-5 w-5 text-[#223d7b]" />
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-900">
                        {review.user?.name || "Verified customer"}
                      </h4>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="flex">{renderStars(review.rating)}</div>
                        <span className="text-xs text-gray-500">
                          {formatDate(review.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-100 pt-3">
                  {review.comment ? (
                    <p className="text-sm leading-6 text-slate-700">{review.comment}</p>
                  ) : (
                    <p className="text-gray-500">No written comment provided.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center text-gray-500">
            <div className="mx-auto mb-4 flex w-fit text-amber-400">
              {renderStars(0)}
            </div>
            <p className="text-lg font-semibold text-slate-800">
              {isError ? "Reviews are unavailable" : "Be the first to review this product"}
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm">
              {isError
                ? "Please try again shortly."
                : "Share your experience to help other shoppers make a confident choice."}
            </p>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>
          <span className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
            disabled={currentPage === totalPages}
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default ReviewSection;
