// VariantTypeFormModal.jsx
import VariantTypeFields from "./VariantTypeFields";
import { zodResolver } from "@hookform/resolvers/zod";
import { variantTypeSchema } from "./variantTypeSchema";
import FormModal from "../FormModal";

export default function VariantTypeFormModal({
  isOpen,
  setIsOpen,
  selectedVariantType,
  handleModalSubmit,
  isSubmitting,
}) {
  const isUpdate = !!selectedVariantType;

  const defaultValues = {
    name: selectedVariantType?.name || "",
    description: selectedVariantType?.description || "",
    status: selectedVariantType?.status || "active",
  };

  const resolver = zodResolver(variantTypeSchema);

  return (
    <FormModal
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      title={isUpdate ? "Edit Variant Type" : "Create Variant Type"}
      description={
        isUpdate
          ? "Edit the details of the Variant Type."
          : "Fill in the details to create a new Variant Type."
      }
      submitLabel={isUpdate ? "Update Variant Type" : "Create Variant Type"}
      onSubmit={(values) => {
        isUpdate
          ? handleModalSubmit(
              { ...values, id: selectedVariantType.id },
              "update"
            )
          : handleModalSubmit(values, "create");
      }}
      isSubmitting={isSubmitting}
      defaultValues={defaultValues}
      resolver={resolver}
    >
      <VariantTypeFields />
    </FormModal>
  );
}
