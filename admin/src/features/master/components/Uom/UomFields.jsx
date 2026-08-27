// UomFields.jsx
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

export default function UomFields({ control }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 text-gray-700 dark:text-gray-300">
      <FormField
        control={control}
        name="code"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Code</FormLabel>
            <FormControl>
              <Input 
                placeholder="e.g. KG, L" 
                className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                {...field} 
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Name</FormLabel>
            <FormControl>
              <Input 
                placeholder="Unit of Measure name" 
                className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                {...field} 
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="symbol"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Symbol</FormLabel>
            <FormControl>
              <Input 
                placeholder="e.g. kg, l" 
                className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white"
                {...field} 
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="uomType"
        render={({ field }) => (
          <FormItem>
            <FormLabel>UOM Type</FormLabel>
            <FormControl>
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select UOM Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weight" className="hover:bg-gray-100 dark:hover:bg-gray-700">Weight</SelectItem>
                  <SelectItem value="volume" className="hover:bg-gray-100 dark:hover:bg-gray-700">Volume</SelectItem>
                  <SelectItem value="count" className="hover:bg-gray-100 dark:hover:bg-gray-700">Count</SelectItem>
                  <SelectItem value="bundle" className="hover:bg-gray-100 dark:hover:bg-gray-700">Bundle</SelectItem>
                </SelectContent>
              </Select>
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
                  <SelectItem value="active" className="hover:bg-gray-100 dark:hover:bg-gray-700">Active</SelectItem>
                  <SelectItem value="inactive" className="hover:bg-gray-100 dark:hover:bg-gray-700">Inactive</SelectItem>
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
