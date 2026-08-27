// StoreFormModal.jsx
import { zodResolver } from "@hookform/resolvers/zod";
import FormModal from "../FormModal";
import { storeSchema } from "./storeSchema";
import StoreFields from "./StoreFields";

export default function StoreFormModal({
  isOpen,
  setIsOpen,
  selectedStore,
  handleModalSubmit,
  isSubmitting,
}) {
  const isUpdate = !!selectedStore;

  const defaultValues = {
    name: selectedStore?.name || "",
    email: selectedStore?.email || "",
    phone: selectedStore?.phone || "",
    address: selectedStore?.address || "",
    panNumber: selectedStore?.panNumber || "",
    documents: selectedStore?.documents || [],
    logo: selectedStore?.logo?.url ? selectedStore.logo : null,
    description: selectedStore?.description || "",
    status: selectedStore?.status || "active",
  };

  const resolver = zodResolver(storeSchema);

  return (
    <FormModal
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      title={isUpdate ? "Edit Store" : "Create Store"}
      description={
        isUpdate
          ? "Edit the details of the store."
          : "Fill in the details to create a new store."
      }
      submitLabel={isUpdate ? "Update store" : "Create store"}
      onSubmit={(values) => {
        isUpdate
          ? handleModalSubmit({ ...values, id: selectedStore.id }, "update")
          : handleModalSubmit(values, "create");
      }}
      defaultValues={defaultValues}
      resolver={resolver}
      isSubmitting={isSubmitting}
    >
      <StoreFields />
    </FormModal>
  );
}
