import React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { X, Loader2 } from "lucide-react";

import {
  getAllProvinces,
  getDistrictsByProvince,
  getMunicipalitiesByDistrict,
  getMunicipalityAreas,
} from "@/services/addressService";

/**
 * AddressSelector Component
 * A reusable cascading address selector for Nepal's administrative divisions
 *
 * @param {Object} props
 * @param {Object} props.control - React Hook Form control object
 * @param {number} props.index - Index in the addresses array (optional for single address)
 * @param {Function} props.onRemove - Callback to remove this address
 * @param {Array} props.allAddresses - All addresses to check for duplicate types
 * @param {Function} props.setValue - React Hook Form setValue function
 * @param {Function} props.watch - React Hook Form watch function
 * @param {string} props.fieldPrefix - Field name prefix (default: "addresses")
 * @param {boolean} props.showTypeSelector - Whether to show the type dropdown
 * @param {boolean} props.showRemoveButton - Whether to show the remove button
 * @param {boolean} props.isSingleAddress - Whether this is a single address (no array index)
 */
const AddressSelector = ({
  control,
  index,
  onRemove,
  allAddresses = [],
  setValue,
  watch,
  fieldPrefix = "addresses",
  showTypeSelector = true,
  showRemoveButton = true,
  isSingleAddress = false,
  showCard = true,
}) => {
  // For single address mode, don't use index
  const basePath = isSingleAddress ? fieldPrefix : `${fieldPrefix}.${index}`;

  // Watch current values for cascading
  const province = watch(`${basePath}.province`);
  const district = watch(`${basePath}.district`);
  const municipality = watch(`${basePath}.municipality`);

  // Fetch provinces
  const { data: provincesData, isLoading: isLoadingProvinces } = useQuery({
    queryKey: ["provinces"],
    queryFn: getAllProvinces,
    staleTime: 1000 * 60 * 30, // 30 minutes
  });

  // Fetch districts when province is selected
  const { data: districtsData, isLoading: isLoadingDistricts } = useQuery({
    queryKey: ["districts", province],
    queryFn: () => getDistrictsByProvince(province),
    enabled: !!province,
    staleTime: 1000 * 60 * 30,
  });

  // Fetch municipalities when district is selected
  const { data: municipalitiesData, isLoading: isLoadingMunicipalities } =
    useQuery({
      queryKey: ["municipalities", province, district],
      queryFn: () => getMunicipalitiesByDistrict(province, district),
      enabled: !!province && !!district,
      staleTime: 1000 * 60 * 30,
    });

  // Fetch areas when municipality is selected
  const { data: areasData, isLoading: isLoadingAreas } = useQuery({
    queryKey: ["areas", province, district, municipality],
    queryFn: () => getMunicipalityAreas(province, district, municipality),
    enabled: !!province && !!district && !!municipality,
    staleTime: 1000 * 60 * 30,
  });

  // Extract data arrays
  const provinces = provincesData?.data || [];
  const districts = districtsData?.data || [];
  const municipalities = municipalitiesData?.data || [];
  const areas = areasData?.data || [];

  // Reset dependent fields when parent changes
  const handleProvinceChange = (value) => {
    if (value === "") return;
    setValue(`${basePath}.province`, value);
    setValue(`${basePath}.district`, "");
    setValue(`${basePath}.municipality`, "");
    setValue(`${basePath}.area`, "");
  };

  const handleDistrictChange = (value) => {
    if (value === "") return;
    setValue(`${basePath}.district`, value);
    setValue(`${basePath}.municipality`, "");
    setValue(`${basePath}.area`, "");
  };

  const handleMunicipalityChange = (value) => {
    if (value === "") return;
    setValue(`${basePath}.municipality`, value);
    setValue(`${basePath}.area`, "");
  };

  const Wrapper = showCard ? Card : "div";
  const wrapperClassName = showCard
    ? "p-4 mb-4 border rounded-lg relative shadow-sm"
    : "relative";

  return (
    <Wrapper className={wrapperClassName}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Address Type */}
        {showTypeSelector && (
          <FormField
            control={control}
            name={`${basePath}.type`}
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Address Type</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Home, Office, Warehouse" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {/* Province */}
        <FormField
          control={control}
          name={`${basePath}.province`}
          render={({ field }) => (
            <FormItem className="w-full">
              <FormLabel>Province *</FormLabel>
              <FormControl>
                <Select
                  value={field.value}
                  onValueChange={handleProvinceChange}
                  disabled={isLoadingProvinces}
                >
                  <SelectTrigger className="w-full">
                    {isLoadingProvinces ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Loading...</span>
                      </div>
                    ) : (
                      <SelectValue placeholder="Select province" />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {provinces.map((province) => (
                      <SelectItem key={province._id} value={province._id}>
                        {province.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* District */}
        <FormField
          control={control}
          name={`${basePath}.district`}
          render={({ field }) => (
            <FormItem className="w-full">
              <FormLabel>District *</FormLabel>
              <FormControl>
                <Select
                  value={field.value}
                  onValueChange={handleDistrictChange}
                  disabled={!province || isLoadingDistricts}
                >
                  <SelectTrigger className="w-full">
                    {isLoadingDistricts ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Loading...</span>
                      </div>
                    ) : (
                      <SelectValue placeholder="Select district" />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {districts.map((district) => (
                      <SelectItem key={district._id} value={district._id}>
                        {district.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Municipality */}
        <FormField
          control={control}
          name={`${basePath}.municipality`}
          render={({ field }) => (
            <FormItem className="w-full">
              <FormLabel>Municipality *</FormLabel>
              <FormControl>
                <Select
                  value={field.value}
                  onValueChange={handleMunicipalityChange}
                  disabled={!district || isLoadingMunicipalities}
                >
                  <SelectTrigger className="w-full">
                    {isLoadingMunicipalities ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Loading...</span>
                      </div>
                    ) : (
                      <SelectValue placeholder="Select municipality" />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {municipalities.map((municipality) => (
                      <SelectItem
                        key={municipality._id}
                        value={municipality._id}
                      >
                        {municipality.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Area (Select - Optional) */}
        <FormField
          control={control}
          name={`${basePath}.area`}
          render={({ field }) => (
            <FormItem className="w-full">
              <FormLabel>Area</FormLabel>
              <FormControl>
                <Select
                  value={field.value}
                  onValueChange={(val) => {
                    if (val === "") return;
                    field.onChange(val);
                  }}
                  disabled={!municipality || isLoadingAreas}
                >
                  <SelectTrigger className="w-full">
                    {isLoadingAreas ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Loading...</span>
                      </div>
                    ) : (
                      <SelectValue placeholder="Select area (optional)" />
                    )}
                  </SelectTrigger>
                  <SelectContent>
                    {areas.map((area) => (
                      <SelectItem key={area} value={area}>
                        {area}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Landmark */}
        <FormField
          control={control}
          name={`${basePath}.landmark`}
          render={({ field }) => (
            <FormItem className="w-full">
              <FormLabel>Landmark</FormLabel>
              <FormControl>
                <Input placeholder="Near landmark (optional)" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Postal Code */}
        <FormField
          control={control}
          name={`${basePath}.postalCode`}
          render={({ field }) => (
            <FormItem className="w-full">
              <FormLabel>Postal Code</FormLabel>
              <FormControl>
                <Input placeholder="Postal code" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />


      </div>

      {/* Remove Button */}
      {showRemoveButton && onRemove && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 h-6 w-6 rounded-full hover:bg-red-100 transition-colors"
            >
              <X className="w-3.5 h-3.5 text-gray-700 cursor-pointer hover:text-red-600 transition-colors" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-48 p-3 text-center">
            <div className="mb-2 text-sm">Remove this address?</div>
            <div className="flex justify-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={(e) => e.target.closest("[data-state]")?.blur()}
              >
                Cancel
              </Button>
              <Button size="sm" variant="destructive" onClick={onRemove}>
                Remove
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </Wrapper>
  );
};

export default AddressSelector;
