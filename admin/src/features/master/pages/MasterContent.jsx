import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import masterContentService from "@/services/masterContentService";
import { PlusIcon } from "lucide-react";
import { MasterContentFormModal } from "../components/MasterContentForm/MasterContentForm";
import { toast } from "react-toastify";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const MasterContent = () => {
  const queryClient = useQueryClient();

  // State management
  const [selectedKey, setSelectedKey] = useState("");
  const [selectedKeyRule, setSelectedKeyRule] = useState(null);
  const [isKeySelectionModalOpen, setIsKeySelectionModalOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMasterContent, setSelectedMasterContent] = useState(null);

  const MASTER_CONTENT_TYPES = [
    "text",
    "number",
    "json",
    "html",
    "image",
    "file",
  ];

  // Query for fetching all master content keys
  const {
    data: masterContentData,
    error: keysError,
    isLoading: keysLoading,
    isFetching: keysFetching,
  } = useQuery({
    queryKey: ["masterContentKeys"],
    queryFn: async () => {
      const response = await masterContentService.getMasterContentKeys();
      console.log(response);
      return response.data;
    },
    retry: 2,
    staleTime: 10 * 60 * 1000, // 10 minutes
    cacheTime: 15 * 60 * 1000, // 15 minutes
  });

  // Query for fetching all master content
  const {
    data: allMasterContent,
    error: contentError,
    isLoading: contentLoading,
  } = useQuery({
    queryKey: ["allMasterContent"],
    queryFn: async () => {
      const response = await masterContentService.getAllMasterContent({
        pageSize: 1000, // Get a large number to get all content
        pageIndex: 1,
      });
      console.log("All master content:", response);
      return response.data?.data || response.data; // Handle different response structures
    },
    retry: 2,
    staleTime: 10 * 60 * 1000, // 10 minutes
    cacheTime: 15 * 60 * 1000, // 15 minutes
  });

  // Extract keys and rules from the response
  const masterContentKeys = masterContentData?.keys || [];
  const masterContentRules = masterContentData?.rules || {};
  const keysWithRules = masterContentData?.keysWithRules || [];

  // Handlers
  const handleAddClick = () => {
    setIsKeySelectionModalOpen(true);
  };

  const handleKeySelect = async (key) => {
    const keyRule = masterContentRules[key] || null;
    setSelectedKey(key);
    setSelectedKeyRule(keyRule);
    setIsKeySelectionModalOpen(false);

    // Check if master content with this key already exists
    try {
      const existingContent = allMasterContent?.find(
        (content) => content.key === key
      );

      if (existingContent) {
        // If exists, populate form with existing data for editing
        setSelectedMasterContent(existingContent);
        console.log("Found existing content for key:", key, existingContent);
      } else {
        // If doesn't exist, prepare for new creation
        setSelectedMasterContent(null);
        console.log(
          "No existing content found for key:",
          key,
          "- creating new"
        );
      }

      setIsModalOpen(true);
    } catch (error) {
      console.error("Error checking existing content:", error);
      // On error, default to creation mode
      setSelectedMasterContent(null);
      setIsModalOpen(true);
    }
  };

  const handleEditContent = (content) => {
    const keyRule = masterContentRules[content.key] || null;
    setSelectedKey(content.key);
    setSelectedKeyRule(keyRule);
    setSelectedMasterContent(content);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedKey("");
    setSelectedKeyRule(null);
    setSelectedMasterContent(null);
  };

  const handleKeySelectionModalClose = () => {
    setIsKeySelectionModalOpen(false);
  };

  // Mutation for creating/updating master content
  const masterContentMutation = useMutation({
    mutationFn: async (values) => {
      console.log("Selected master content: ", selectedMasterContent);

      const masterContentId = selectedMasterContent
        ? selectedMasterContent.id
        : null;
      if (masterContentId) {
        return masterContentService.updateMasterContent(
          masterContentId,
          values
        );
      }
      return masterContentService.createMasterContent(values);
    },
    onSuccess: () => {
      const action = selectedMasterContent ? "updated" : "created";
      toast.success(`Master content ${action} successfully`);
      setIsModalOpen(false);
      setSelectedMasterContent(null);
      setSelectedKey("");
      setSelectedKeyRule(null);
      queryClient.invalidateQueries({
        queryKey: ["masterContentKeys"],
      });
      queryClient.invalidateQueries({
        queryKey: ["allMasterContent"],
      });
    },
    onError: (error) => {
      console.error("Error with master content operation:", error);
      const action = selectedMasterContent ? "updating" : "creating";
      toast.error(`Failed to ${action} master content. Please try again.`);
    },
  });

  // Mutation for deleting master content
  const deleteMasterContentMutation = useMutation({
    mutationFn: async (id) => {
      return masterContentService.deleteMasterContent(id);
    },
    onSuccess: () => {
      toast.success("Master content deleted successfully");
      setIsModalOpen(false);
      setSelectedMasterContent(null);
      setSelectedKey("");
      setSelectedKeyRule(null);
      queryClient.invalidateQueries({
        queryKey: ["masterContentKeys"],
      });
      queryClient.invalidateQueries({
        queryKey: ["allMasterContent"],
      });
    },
    onError: (error) => {
      console.error("Error deleting master content:", error);
      toast.error("Failed to delete master content. Please try again.");
    },
  });

  const onModalSubmit = async (values) => {
    try {
      const masterContentData = {};
      if (values.key) masterContentData.key = values.key;
      if (values.type) masterContentData.type = values.type;
      if (values.value) masterContentData.value = values.value;
      if (values.description)
        masterContentData.description = values.description;
      if (values.files) masterContentData.files = values.files;
      if (values.image) masterContentData.image = values.image;

      console.log("Submitting master content data:", masterContentData);
      masterContentMutation.mutate(masterContentData);
    } catch (error) {
      console.error("Error in onModalSubmit:", error);
    }
  };

  const handleDeleteMasterContent = () => {
    if (selectedMasterContent && selectedMasterContent.id) {
      if (
        window.confirm(
          `Are you sure you want to delete "${formatKeyName(selectedMasterContent.key)}"? This action cannot be undone.`
        )
      ) {
        deleteMasterContentMutation.mutate(selectedMasterContent.id);
      }
    }
  };

  // Format key name for display
  const formatKeyName = (key) => {
    return key
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            <div className="">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Master Content
              </h1>
              <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-muted-foreground">
                Manage your master content keys and values
              </p>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-3 self-start sm:self-end md:self-auto">
              <Button
                onClick={handleAddClick}
                size="sm"
                className="flex items-center space-x-1 sm:space-x-2 bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm text-white"
              >
                <PlusIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>Add</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Master Content Section */}
        <div className="bg-card rounded-xl shadow-sm border border-border p-6 mb-6">
          {(keysLoading || contentLoading) && (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span>Loading...</span>
            </div>
          )}

          {(keysError || contentError) && (
            <div className="text-destructive">
              Error:{" "}
              {(keysError || contentError)?.message || "Failed to load content"}
            </div>
          )}

          {allMasterContent && !contentLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
              {allMasterContent.map((content, index) => (
                <div
                  key={content.id || index}
                  className="bg-card rounded-lg border border-border hover:border-muted-foreground/20 hover:shadow-md transition-all duration-200 min-w-[200px] w-full h-[150px]"
                >
                  <div className="p-3 flex flex-col h-full">
                    {/* Key Name */}
                    <h3
                      className="text-sm font-semibold text-foreground mb-2 overflow-hidden text-ellipsis"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                      }}
                    >
                      {formatKeyName(content.key)}
                    </h3>

                    {/* Description */}
                    <p
                      className="text-xs text-muted-foreground mb-3 flex-1 overflow-hidden text-ellipsis"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: "vertical",
                      }}
                    >
                      {content.description || "No description available"}
                    </p>

                    {/* Action Button */}
                    <button
                      onClick={() => handleEditContent(content)}
                      className="w-full px-3 py-2 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 dark:focus:ring-offset-card"
                    >
                      View/Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {allMasterContent &&
            allMasterContent.length === 0 &&
            !contentLoading && (
              <div className="text-center py-8">
                <div className="text-muted-foreground">No master content found</div>
                <p className="text-xs text-muted-foreground/70 mt-1">
                  Click "Add" to create your first master content
                </p>
              </div>
            )}
        </div>

        {/* Key Selection Modal */}
        <Dialog
          open={isKeySelectionModalOpen}
          onOpenChange={setIsKeySelectionModalOpen}
        >
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Select Master Content Key</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              {keysLoading && (
                <div className="flex items-center justify-center py-8">
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                    <span>Loading keys...</span>
                  </div>
                </div>
              )}

              {keysError && (
                <div className="text-center py-8">
                  <div className="text-destructive">
                    Error: {keysError.message || "Failed to load keys"}
                  </div>
                </div>
              )}

              {masterContentKeys && !keysLoading && (
                <div className="space-y-1 max-h-80 overflow-y-auto border border-border rounded-lg">
                  {masterContentKeys.map((key, index) => (
                    <button
                      key={index}
                      onClick={() => handleKeySelect(key)}
                      className="w-full p-3 text-left hover:bg-accent transition-colors border-b border-border last:border-b-0 focus:outline-none focus:bg-accent"
                    >
                      <div className="font-medium text-foreground">
                        {formatKeyName(key)}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {masterContentKeys &&
                masterContentKeys.length === 0 &&
                !keysLoading && (
                  <div className="text-center py-8">
                    <div className="text-muted-foreground">No keys available</div>
                  </div>
                )}

              <div className="flex justify-end pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleKeySelectionModalClose}
                  className="border-border text-foreground hover:bg-accent px-6"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Master Content Form Modal */}
        <MasterContentFormModal
          isOpen={isModalOpen}
          setIsOpen={setIsModalOpen}
          selectedMasterContent={selectedMasterContent}
          selectedKey={selectedKey}
          selectedKeyRule={selectedKeyRule}
          handleModalSubmit={onModalSubmit}
          handleDelete={handleDeleteMasterContent}
          isLoading={masterContentMutation.isPending}
          isDeleting={deleteMasterContentMutation.isPending}
        />
      </div>
    </div>
  );
};

export default MasterContent;
