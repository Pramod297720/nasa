import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle } from "lucide-react";

const ConfirmDeleteModal = ({
  isOpen,
  onClose,
  onConfirm,
  itemName = "item",
}) => {
  const [confirmText, setConfirmText] = useState("");
  const requiredText = "delete permanently";
  const isConfirmValid = confirmText.toLowerCase() === requiredText;

  const handleConfirm = () => {
    if (isConfirmValid) {
      onConfirm();
      handleClose();
    }
  };

  const handleClose = () => {
    setConfirmText("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-white">
              Permanently Delete {itemName}?
            </DialogTitle>
          </div>
          <DialogDescription className="text-gray-600 dark:text-gray-300 space-y-3 pt-2">
            <p className="font-medium text-gray-900 dark:text-gray-100">
              This action cannot be undone. This will permanently delete the{" "}
              {itemName} and remove all associated data from our servers.
            </p>
            <p>
              To confirm, please type{" "}
              <span className="font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded">
                {requiredText}
              </span>{" "}
              below:
            </p>
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <Input
            type="text"
            placeholder="Type 'delete permanently' to confirm"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full dark:bg-gray-800 dark:border-gray-700 dark:text-white dark:placeholder-gray-400"
            autoFocus
          />
        </div>

        <DialogFooter className="flex space-x-2">
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleClose}
            className="dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={!isConfirmValid}
            className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Delete Permanently
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmDeleteModal;
