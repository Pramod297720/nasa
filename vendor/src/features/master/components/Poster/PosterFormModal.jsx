// PosterFormModal.jsx
import PosterFields from "./PosterFields";
import { zodResolver } from "@hookform/resolvers/zod";
import { posterSchema } from "./posterSchema";
import FormModal from "../FormModal";

export default function PosterFormModal({
  isOpen,
  setIsOpen,
  selectedPoster,
  handleModalSubmit,
  isSubmitting,
}) {
  const isUpdate = !!selectedPoster;

  const defaultValues = {
    name: selectedPoster?.name || "",
    image: selectedPoster?.image || null,
    status: selectedPoster?.status || "active",
    description: selectedPoster?.description || "",
  };

  const resolver = zodResolver(posterSchema);

  return (
    <FormModal
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      title={isUpdate ? "Edit Poster" : "Create Poster"}
      description={
        isUpdate
          ? "Edit the details of the Poster."
          : "Fill in the details to create a new Poster."
      }
      submitLabel={isUpdate ? "Update Poster" : "Create Poster"}
      onSubmit={(values) => {
        isUpdate
          ? handleModalSubmit({ ...values, id: selectedPoster.id }, "update")
          : handleModalSubmit(values, "create");
      }}
      isSubmitting={isSubmitting}
      defaultValues={defaultValues}
      resolver={resolver}
    >
      <PosterFields />
    </FormModal>
  );
}
