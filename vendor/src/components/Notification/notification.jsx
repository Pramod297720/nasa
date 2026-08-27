import { useQuery } from "@tanstack/react-query";
import React, { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/auth/useAuth";
import notificationService from "@/services/notificationService";
import { useNavigate } from "@tanstack/react-router";
import { Bell, Clock, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";

const Notification = () => {
  const { loggedInUser } = useAuth();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [notifications, setNotifications] = useState([]);
  const [hasMore, setHasMore] = useState(true);

  const queryClient = useQueryClient();

  const {
    data: response,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["notifications", loggedInUser?.id, statusFilter, page],
    queryFn: async () => {
      const response = await notificationService.getNotification({
        page,
        size: 10,
        status: statusFilter,
      });
      return response;
    },
    enabled: !!loggedInUser?.id,
    retry: false,
    keepPreviousData: true,
  });

  // Unread count should always be from the first page
  const unreadCount = useMemo(() => response?.unreadCount || 0, [response]);

  // Handle notifications pagination and accumulation
  useEffect(() => {
    if (response?.data) {
      if (page === 1) {
        setNotifications(response.data);
      } else {
        setNotifications((prev) => [...prev, ...response.data]);
      }
      setHasMore((response.data?.length || 0) === 10);
    }
  }, [response, page]);

  // Reset notifications when filter changes
  useEffect(() => {
    setPage(1);
    setNotifications([]);
    setHasMore(true);
  }, [statusFilter, loggedInUser?.id]);

  const formatTime = (dateString) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch {
      return "";
    }
  };

  const handleViewMore = (notification) => {
    const redirectUrl = notification.redirect?.vendorUrl;
    if (redirectUrl) {
      navigate({ to: redirectUrl });
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await notificationService.markAsRead(notificationId);
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications-unread-count"],
      });
    } catch (err) {
      // Optionally show error toast
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({
        queryKey: ["notifications-unread-count"],
      });
    } catch (err) {
      // Optionally show error toast
    }
  };

  if (isLoading) {
    return (
      <div className="w-80 p-4">
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-80 p-4">
        <p className="text-sm text-red-600">Failed to load notifications</p>
      </div>
    );
  }

  return (
    <div className="w-96 max-h-[500px] overflow-y-auto">
      <div className="sticky top-0 bg-white border-b px-4 py-3 z-10">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notifications
            {unreadCount > 0 && (
              <Badge
                variant="destructive"
                className="h-5 min-w-5 px-1.5 text-xs rounded-full"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </Badge>
            )}
          </h3>
          <div className="flex items-center gap-1">
            <Button
              variant={statusFilter === "" ? "default" : "ghost"}
              size="sm"
              className="h-7 text-xs"
              onClick={() => setStatusFilter("")}
            >
              All
            </Button>
            <Button
              variant={statusFilter === "unread" ? "default" : "ghost"}
              size="sm"
              className="h-7 text-xs"
              onClick={() => setStatusFilter("unread")}
            >
              Unread
            </Button>
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs ml-2"
                onClick={handleMarkAllAsRead}
                title="Mark all as read"
              >
                <Check className="w-3 h-3 mr-1" />
                Mark All as Read
              </Button>
            )}
          </div>
        </div>
      </div>

      {notifications.length === 0 && !isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 px-4">
          <Bell className="h-12 w-12 text-gray-300 mb-3" />
          <p className="text-sm text-gray-500">No notifications yet</p>
        </div>
      ) : (
        <div className="divide-y">
          {notifications.map((notification) => {
            // Determine if mark as read should be shown
            const recipient = notification.recipients?.find(
              (r) => r.user === loggedInUser?.id,
            );
            const showMarkRead =
              recipient && (!recipient.seen || !recipient.readAt);
            return (
              <div
                key={notification.id}
                className={`p-4 hover:bg-gray-50 transition-colors ${
                  !notification.markedAsRead ? "bg-blue-50/30" : ""
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-medium text-sm text-gray-900 line-clamp-1">
                      {notification.title}
                    </h4>
                    {!notification.markedAsRead && (
                      <span className="flex-shrink-0 w-2 h-2 bg-blue-600 rounded-full mt-1.5"></span>
                    )}
                  </div>

                  <p className="text-sm text-gray-600 line-clamp-2">
                    {notification.message}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="h-3 w-3" />
                      <span>{formatTime(notification.createdAt)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {notification.redirect?.vendorUrl && (
                        <Button
                          variant="link"
                          size="sm"
                          className="h-auto p-0 text-xs text-blue-600 hover:text-blue-700"
                          onClick={() => handleViewMore(notification)}
                        >
                          View More →
                        </Button>
                      )}
                      {showMarkRead && (
                        <Button
                          variant="outline"
                          size="xs"
                          className="h-6 px-2 text-xs"
                          onClick={() => handleMarkAsRead(notification.id)}
                          title="Mark as Read"
                        >
                          <Check className="w-3 h-3 mr-1" />
                          Mark Read
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {hasMore && (
            <div className="flex justify-center py-4">
              <Button
                variant="outline"
                size="sm"
                className="px-6"
                disabled={isFetching}
                onClick={() => setPage((prev) => prev + 1)}
              >
                {isFetching ? "Loading..." : "Load More"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Notification;
