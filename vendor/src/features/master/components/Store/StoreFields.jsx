// StoreFields.jsx
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import MediaUploader from "../MediaUploader1";
import DocumentUploader from "../DocumentUploader1";

export default function StoreFields({ control }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
      <FormField
        control={control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Name</FormLabel>
            <FormControl>
              <Input placeholder="Enter store name..." {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="phone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Phone</FormLabel>
            <FormControl>
              <Input placeholder="Phone" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input placeholder="Enter email..." {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="address"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Address</FormLabel>
            <FormControl>
              <Input placeholder="E.g. Kamalpokhari, Kathmandu" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="panNumber"
        render={({ field }) => (
          <FormItem>
            <FormLabel>PAN Number</FormLabel>
            <FormControl>
              <Input placeholder="Enter PAN number..." {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Enter store description..."
                className="resize-none h-[144px] max-h-[144px]"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="documents"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Documents</FormLabel>
            <FormControl>
              <DocumentUploader
                value={field.value}
                onChange={(files) => {
                  if (!files || files.length === 0) {
                    field.onChange(null);
                    return;
                  }
                  field.onChange(
                    files.map((file) => ({
                      // url: file?.url,
                      publicId: file?.publicId || "",
                      resourceType: "raw",
                      type: file?.type || "other",
                    }))
                  );
                }}
                fileTypes={["image/*", "application/pdf", ".docx"]}
                fileCount={5} // Allow up to 5 documents
                documentTypes={[
                  "businessLicense",
                  "pan",
                  "taxRegistration",
                  "other",
                ]}
                uploadButtonText="Upload Documents"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="logo"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Logo</FormLabel>
            <FormControl>
              <MediaUploader
                value={field.value}
                onChange={(files) => {
                  if (!files || files.length === 0) {
                    field.onChange(null);
                    return;
                  }
                  field.onChange({
                    url: files[0]?.url,
                    altText: files[0]?.altText || "",
                    publicId: files[0]?.publicId || "",
                    resourceType: files[0]?.resourceType || "image",
                  });
                }}
                fileCount={1}
                fileTypes={["image/*"]}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="status"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Status</FormLabel>
            <FormControl>
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
