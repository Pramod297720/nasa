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
      className="bg-white dark:bg-gray-800"
      headerClassName="border-b border-gray-200 dark:border-gray-700"
      footerClassName="bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-6 py-4 sm:px-6"
      submitButtonProps={{
        className: "bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800"
      }}
      cancelButtonProps={{
        className: "border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
      }}
    >
      <div className="px-6 pb-6">
        <UomFields />
      </div>
    </FormModal>
  );
}
