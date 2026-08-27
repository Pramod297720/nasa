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

import { bannerSchema } from "./bannerSchema";
import BannerFields from "./BannerFields";

export default function BannerFormModal({
  isOpen,
  setIsOpen,
  selectedBanner,
  handleModalSubmit,
  handleRestoreBanner,
  isSubmitting = false,
}) {
  const isUpdate = !!selectedBanner?.id;

  const isDeleted =
    !!selectedBanner?.markedForDeletion ||
    !!selectedBanner?.deletionDate ||
    !!selectedBanner?.deletedAt;

  const defaultValues = useMemo(
    () => ({
      title: selectedBanner?.title || "",
      subtitle: selectedBanner?.subtitle || "",
      description: selectedBanner?.description || "",
      desktopImage: selectedBanner?.desktopImage || "",
      mobileImage: selectedBanner?.mobileImage || "",
      buttonText: selectedBanner?.buttonText || "",
      buttonLink: selectedBanner?.buttonLink || "",
      position: selectedBanner?.position || "home_hero",
      displayOrder: selectedBanner?.displayOrder || 0,
      isActive:
        selectedBanner?.isActive !== undefined ? selectedBanner.isActive : true,
      autoplayEnabled:
        selectedBanner?.autoplayEnabled !== undefined
          ? selectedBanner.autoplayEnabled
          : true,
      autoplayDelay: selectedBanner?.autoplayDelay ?? 5000,
      startDate: selectedBanner?.startDate
        ? new Date(selectedBanner.startDate).toISOString().slice(0, 16)
        : "",
      endDate: selectedBanner?.endDate
        ? new Date(selectedBanner.endDate).toISOString().slice(0, 16)
        : "",
    }),
    [selectedBanner],
  );

  const form = useForm({
    resolver: zodResolver(bannerSchema),
    defaultValues,
  });

  const { control, handleSubmit, reset } = form;

  useEffect(() => {
    if (isOpen) {
      if (isUpdate && selectedBanner) {
        reset({
          title: selectedBanner.title ?? "",
          subtitle: selectedBanner.subtitle ?? "",
          description: selectedBanner.description ?? "",
          desktopImage: selectedBanner.desktopImage ?? "",
          mobileImage: selectedBanner.mobileImage ?? "",
          buttonText: selectedBanner.buttonText ?? "",
          buttonLink: selectedBanner.buttonLink ?? "",
          position: selectedBanner.position ?? "home_hero",
          displayOrder: selectedBanner.displayOrder ?? 0,
          isActive:
            selectedBanner.isActive !== undefined
              ? selectedBanner.isActive
              : true,
          autoplayEnabled:
            selectedBanner.autoplayEnabled !== undefined
              ? selectedBanner.autoplayEnabled
              : true,
          autoplayDelay: selectedBanner.autoplayDelay ?? 5000,
          startDate: selectedBanner.startDate
            ? new Date(selectedBanner.startDate).toISOString().slice(0, 16)
            : "",
          endDate: selectedBanner.endDate
            ? new Date(selectedBanner.endDate).toISOString().slice(0, 16)
            : "",
        });
      } else {
        reset(defaultValues);
      }
    }
  }, [isOpen, selectedBanner, isUpdate, reset, defaultValues]);

  const onSubmit = (values = {}) => {
    const payload = {
      ...values,
      startDate: values.startDate
        ? new Date(values.startDate).toISOString()
        : undefined,
      endDate: values.endDate
        ? new Date(values.endDate).toISOString()
        : undefined,
    };

    if (isUpdate) {
      handleModalSubmit(
        {
          ...payload,
          id: selectedBanner.id,
        },
        "update",
      );
    } else {
      handleModalSubmit(payload, "create");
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
        <DialogContent className="sm:max-w-[425px] md:max-w-[900px] max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-800">
          <DialogHeader>
            <DialogTitle>
              {isUpdate ? "Edit Banner" : "Create Banner"}
            </DialogTitle>

            <DialogDescription>
              {isUpdate
                ? "Edit the banner details."
                : "Fill in the details to create a new banner."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)}>
            <fieldset
              disabled={isSubmitting || isDeleted}
              className={
                isSubmitting || isDeleted
                  ? "pointer-events-none select-none"
                  : ""
              }
            >
              <BannerFields control={control} />
            </fieldset>

            <DialogFooter>
              <DialogClose asChild>
                <Button
                  variant="outline"
                  onClick={handleClose}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              </DialogClose>

              {isDeleted ? (
                <Button
                  type="button"
                  className="bg-green-600 hover:bg-green-700"
                  onClick={() => handleRestoreBanner?.(selectedBanner.id)}
                >
                  Restore Banner
                </Button>
              ) : (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? "Saving..."
                    : isUpdate
                      ? "Update Banner"
                      : "Create Banner"}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Form>
    </Dialog>
  );
}
