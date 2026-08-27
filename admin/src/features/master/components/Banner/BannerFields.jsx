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

import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import MediaUploader from "../MediaUploader";

export default function BannerFields({ control }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4">
      <FormField
        control={control}
        name="title"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Title</FormLabel>
            <FormControl>
              <Input
                placeholder="Enter banner title..."
                className="bg-white dark:bg-gray-700"
                {...field}
              />
            </FormControl>
            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="subtitle"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Subtitle</FormLabel>
            <FormControl>
              <Input
                placeholder="Enter subtitle..."
                className="bg-white dark:bg-gray-700"
                {...field}
              />
            </FormControl>
            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="buttonText"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Button Text</FormLabel>
            <FormControl>
              <Input
                placeholder="Shop Now"
                className="bg-white dark:bg-gray-700"
                {...field}
              />
            </FormControl>
            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="buttonLink"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Button Link</FormLabel>
            <FormControl>
              <Input
                placeholder="https://example.com"
                className="bg-white dark:bg-gray-700"
                {...field}
              />
            </FormControl>
            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="position"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Position</FormLabel>
            <FormControl>
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger className="w-full bg-white dark:bg-gray-700">
                  <SelectValue placeholder="Select Position" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="home_hero">Home Hero</SelectItem>

                  <SelectItem value="home_secondary">Home Secondary</SelectItem>

                  <SelectItem value="category">Category</SelectItem>

                  <SelectItem value="promotion">Promotion</SelectItem>
                </SelectContent>
              </Select>
            </FormControl>

            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="displayOrder"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Display Order</FormLabel>
            <FormControl>
              <Input
                type="number"
                placeholder="0"
                className="bg-white dark:bg-gray-700"
                {...field}
                onChange={(e) => field.onChange(Number(e.target.value))}
              />
            </FormControl>

            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="startDate"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Start Date</FormLabel>
            <FormControl>
              <Input
                type="datetime-local"
                className="bg-white dark:bg-gray-700"
                {...field}
              />
            </FormControl>

            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="endDate"
        render={({ field }) => (
          <FormItem>
            <FormLabel>End Date</FormLabel>
            <FormControl>
              <Input
                type="datetime-local"
                className="bg-white dark:bg-gray-700"
                {...field}
              />
            </FormControl>

            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="isActive"
        render={({ field }) => (
          <FormItem>
            <div className="flex items-center justify-between border rounded-md p-3">
              <FormLabel>Active Banner</FormLabel>

              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </div>

            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="autoplayEnabled"
        render={({ field }) => (
          <FormItem>
            <div className="flex items-center justify-between border rounded-md p-3">
              <FormLabel>Enable Autoplay</FormLabel>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </div>
            <div className="min-h-[1.25rem]"><FormMessage /></div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="autoplayDelay"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Autoplay Delay (milliseconds)</FormLabel>
            <FormControl>
              <Input
                type="number"
                min="2000"
                max="30000"
                step="500"
                className="bg-white dark:bg-gray-700"
                {...field}
                onChange={(e) => field.onChange(Number(e.target.value))}
              />
            </FormControl>
            <div className="min-h-[1.25rem]"><FormMessage /></div>
          </FormItem>
        )}
      />

      <div className="md:col-span-2">
        <FormField
          control={control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>

              <FormControl>
                <Textarea
                  placeholder="Banner description..."
                  className="min-h-[120px] resize-none"
                  {...field}
                />
              </FormControl>

              <div className="min-h-[1.25rem]">
                <FormMessage />
              </div>
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={control}
        name="desktopImage"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Desktop Image</FormLabel>

            <FormControl>
              <MediaUploader
                value={field.value ? [{ url: field.value }] : []}
                onChange={(files) => field.onChange(files?.[0]?.url || "")}
                fileCount={1}
                fileTypes={["image/*"]}
              />
            </FormControl>

            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />

      <FormField
        control={control}
        name="mobileImage"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Mobile Image</FormLabel>

            <FormControl>
              <MediaUploader
                value={field.value ? [{ url: field.value }] : []}
                onChange={(files) => field.onChange(files?.[0]?.url || "")}
                fileCount={1}
                fileTypes={["image/*"]}
              />
            </FormControl>

            <div className="min-h-[1.25rem]">
              <FormMessage />
            </div>
          </FormItem>
        )}
      />
    </div>
  );
}
