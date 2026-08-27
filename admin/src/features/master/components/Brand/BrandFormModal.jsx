import React, { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { brandSchema } from "./brandSchema";
import BrandFields from "./BrandFields";

export default function BrandFormModal({
  isOpen,
  setIsOpen,
  selectedBrand,
  handleModalSubmit,
  handleRestoreBrand,
  isSubmitting = false,
}) {
  const isUpdate = !!selectedBrand?.id;
  const isDeleted =
    !!selectedBrand?.markedForDeletion ||
    !!selectedBrand?.deletionDate ||
    !!selectedBrand?.deletedAt;

  const defaultValues = useMemo(
    () => ({
      name: selectedBrand?.name || "",
      email: selectedBrand?.email || "",
      phone: selectedBrand?.phone || "",
      logo: selectedBrand?.logo || null,
      description: selectedBrand?.description || "",
      status: selectedBrand?.status || "active",
    }),
    [selectedBrand]
  );

  const form = useForm({
    resolver: zodResolver(brandSchema),
    defaultValues,
  });

  const { control, handleSubmit, reset } = form;

  useEffect(() => {
    if (isOpen) {
      if (isUpdate && selectedBrand) {
        reset({
          name: selectedBrand.name ?? "",
          email: selectedBrand.email ?? "",
          phone: selectedBrand.phone ?? "",
          logo: selectedBrand.logo ?? null,
          description: selectedBrand.description ?? "",
          status: selectedBrand.status ?? "active",
        });
      } else {
        reset(defaultValues);
      }
    }
  }, [isOpen, selectedBrand, isUpdate, reset, defaultValues]);

  const onSubmit = (values = {}) => {
    if (isUpdate) {
      handleModalSubmit({ ...values, id: selectedBrand.id }, "update");
    } else {
      handleModalSubmit(values, "create");
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setIsOpen(false);
    reset(defaultValues);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <Form {...form}>
        <DialogContent className="sm:max-w-[425px] md:max-w-[750px] max-h-[80vh] overflow-y-auto bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-lg font-semibold text-gray-900 dark:text-white">
              {isUpdate ? "Edit Brand" : "Create Brand"}
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-600 dark:text-gray-300">
              {isUpdate
                ? "Edit the details of the brand."
                : "Fill in the details to create a new brand."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)}>
            <fieldset
              disabled={isSubmitting || isDeleted}
              className={
                (isSubmitting || isDeleted
                  ? "pointer-events-none select-none"
                  : "") + " text-gray-700 dark:text-gray-300"
              }
            >
              <BrandFields control={control} />
            </fieldset>

            <DialogFooter>
              <DialogClose asChild>
                <Button
                  variant="outline"
                  className="border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                  onClick={handleClose}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              </DialogClose>

              {isDeleted ? (
                <Button
                  type="button"
                  className="bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800"
                  onClick={() =>
                    handleRestoreBrand && handleRestoreBrand(selectedBrand.id)
                  }
                >
                  Restore Brand
                </Button>
              ) : (
                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
                >
                  {isSubmitting
                    ? "Saving..."
                    : isUpdate
                      ? "Update Brand"
                      : "Create Brand"}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Form>
    </Dialog>
  );
}
