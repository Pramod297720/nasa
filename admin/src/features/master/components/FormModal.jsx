import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef } from "react";
import { FaSpinner } from "react-icons/fa";

export default function FormModal({
  isOpen,
  setIsOpen,
  title,
  description,
  submitLabel,
  onSubmit,
  defaultValues,
  resolver,
  children,
  isSubmitting = false,
  className = "",
  headerClassName = "",
  footerClassName = "",
  submitButtonProps = {},
  cancelButtonProps = {}
}) {
  const form = useForm({ resolver, defaultValues });
  const hasInitialized = useRef(false);

  useEffect(() => {
    // Only reset the form when the modal opens for the first time or when it's a new modal session
    if (isOpen && defaultValues && !hasInitialized.current) {
      form.reset(defaultValues);
      hasInitialized.current = true;
    }
    // Reset the flag when modal closes so it can be reinitialized next time
    if (!isOpen) {
      hasInitialized.current = false;
    }
  }, [isOpen, defaultValues, form]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className={`sm:max-w-[425px] md:max-w-[750px] max-h-[80vh] overflow-y-auto p-0 rounded-lg ${className}`}>
        <DialogHeader className={`p-6 ${headerClassName}`}>
          {typeof title === 'string' ? (
            <DialogTitle className="text-lg font-semibold text-gray-900 dark:text-white">
              {title}
            </DialogTitle>
          ) : (
            title
          )}
          {description && (
            typeof description === 'string' ? (
              <DialogDescription className="text-sm text-gray-600 dark:text-gray-300">
                {description}
              </DialogDescription>
            ) : (
              description
            )
          )}
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            {children}
            <DialogFooter className={`p-6 ${footerClassName}`}>
              <DialogClose asChild>
                <Button 
                  variant="outline" 
                  className="border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                  {...cancelButtonProps}
                >
                  Cancel
                </Button>
              </DialogClose>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
                {...submitButtonProps}
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <FaSpinner className="animate-spin h-4 w-4" />
                    <span>Submitting...</span>
                  </div>
                ) : (
                  submitLabel
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
