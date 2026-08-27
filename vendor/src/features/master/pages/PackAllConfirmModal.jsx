import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import orderService from "@/services/orderService";
import { toast } from "react-toastify";

const PackAllConfirmModal = ({ orderId, vendorOrderId }) => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const packOrderMutation = useMutation({
    mutationFn: async () => {
      if (!vendorOrderId) throw new Error("No order ID provided");
      return orderService.packVendorOrder(vendorOrderId);
    },
    onSuccess: () => {
      toast.success("Logistics notified for pickup!");
      setOpen(false);
      queryClient.invalidateQueries(["order", orderId]);
    },
    onError: (error) => {
      toast.error(error?.message || "Failed to notify logistics");
    },
  });

  const handleConfirm = () => {
    packOrderMutation.mutate();
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>Pack All</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Pack All</DialogTitle>
            <DialogDescription>
              Confirming will trigger a call to logistics to pick up the product
              from the vendor's physical address. Are you sure you want to
              proceed?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-green-600 hover:bg-green-700 text-white"
              onClick={handleConfirm}
            >
              Confirm &amp; Notify Logistics
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
export default PackAllConfirmModal;
