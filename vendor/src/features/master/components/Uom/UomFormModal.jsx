// UomFormModal.jsx
import UomFields from "./UomFields";
import { zodResolver } from "@hookform/resolvers/zod";
import { uomSchema } from "./uomSchema";
import FormModal from "../FormModal";

export default function UomFormModal({
  isOpen,
  setIsOpen,
  selectedUom,
  handleModalSubmit,
  isSubmitting,
}) {
  const isUpdate = !!selectedUom;

  const defaultValues = {
    code: selectedUom?.code || "",
    name: selectedUom?.name || "",
    symbol: selectedUom?.symbol || "",
    uomType: selectedUom?.uomType || "weight",
    status: selectedUom?.status || "active",
  };

  const resolver = zodResolver(uomSchema);

  return (
    <FormModal
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      title={isUpdate ? "Edit UOM" : "Create UOM"}
      description={
        isUpdate
          ? "Edit the details of the UOM."
          : "Fill in the details to create a new UOM."
      }
      submitLabel={isUpdate ? "Update UOM" : "Create UOM"}
      onSubmit={(values) => {
        isUpdate
          ? handleModalSubmit({ ...values, id: selectedUom.id }, "update")
          : handleModalSubmit(values, "create");
      }}
      isSubmitting={isSubmitting}
      defaultValues={defaultValues}
      resolver={resolver}
    >
      <UomFields />
    </FormModal>
  );
}
