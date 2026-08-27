// BrandFormModal.jsx
import { zodResolver } from "@hookform/resolvers/zod";
import FormModal from "../FormModal";
import { brandSchema } from "./brandSchema";
import BrandFields from "./BrandFields";

export default function BrandFormModal({
  isOpen,
  setIsOpen,
  selectedBrand,
  handleModalSubmit,
  isSubmitting,
}) {
  const isUpdate = !!selectedBrand;

  const defaultValues = {
    name: selectedBrand?.name || "",
    email: selectedBrand?.email || "",
    phone: selectedBrand?.phone || "",
    logo: selectedBrand?.logo || null,
    description: selectedBrand?.description || "",
    status: selectedBrand?.status || "active",
  };

  const resolver = zodResolver(brandSchema);

  return (
    <FormModal
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      title={isUpdate ? "Edit Brand" : "Create Brand"}
      description={
        isUpdate
          ? "Edit the details of the brand."
          : "Fill in the details to create a new brand."
      }
      submitLabel={isUpdate ? "Update brand" : "Create brand"}
      onSubmit={(values) => {
        isUpdate
          ? handleModalSubmit({ ...values, id: selectedBrand.id }, "update")
          : handleModalSubmit(values, "create");
      }}
      defaultValues={defaultValues}
      resolver={resolver}
      isSubmitting={isSubmitting}
    >
      <BrandFields />
    </FormModal>
  );
}
