"use client";

import React, { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";
import { X } from "lucide-react";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  Input,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import {
  getAllProvinces,
  getDistrictsByProvince,
  getMunicipalitiesByDistrict,
  getMunicipalityAreas,
} from "@/lib/services/addressService";

const selectTriggerClass =
  "h-11 border-slate-300 bg-white text-slate-900 shadow-sm transition-colors data-[placeholder]:text-slate-500 hover:border-blue-400 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500 [&>span]:text-slate-900";
const selectContentClass =
  "z-[100] max-h-64 overflow-auto border border-slate-200 bg-white text-slate-900 shadow-xl";
const selectItemClass =
  "cursor-pointer text-slate-900 focus:bg-blue-50 focus:text-blue-900 data-[highlighted]:bg-blue-50 data-[highlighted]:text-blue-900 data-[state=checked]:font-semibold data-[state=checked]:text-blue-700";
const inputClass =
  "h-11 border-slate-300 bg-white text-slate-900 shadow-sm placeholder:text-slate-500 hover:border-blue-400 focus-visible:ring-blue-500";
const uniqueLocationNames = (items = []) => {
  const seen = new Set();
  return items.filter((item) => {
    const name = typeof item === "string" ? item : item?.name;
    const key = String(name || "")
      .trim()
      .toLocaleLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
const sortLocationNames = (items = []) =>
  [...items].sort((left, right) => {
    const leftName = typeof left === "string" ? left : left?.name;
    const rightName = typeof right === "string" ? right : right?.name;
    return String(leftName || "").localeCompare(
      String(rightName || ""),
      undefined,
      {
        sensitivity: "base",
      },
    );
  });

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
  addressId,
  isDefault = false,
  onSetDefault,
  isSettingDefault = false,
}) => {
  const { errors } = useFormContext();

  // Watch current province, district, and municipality to update dependent fields
  const basePath =
    index !== undefined && index !== null
      ? `${fieldPrefix}.${index}`
      : fieldPrefix;
  const addressNumber =
    index !== undefined && index !== null ? Number(index) + 1 : null;
  const currentProvince = watch(`${basePath}.province`);
  const currentDistrict = watch(`${basePath}.district`);
  const currentCity = watch(`${basePath}.municipality`);
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [municipalities, setMunicipalities] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState({
    provinces: false,
    districts: false,
    municipalities: false,
    areas: false,
  });

  // Load provinces on mount
  useEffect(() => {
    const loadProvinces = async () => {
      setLoading((prev) => ({ ...prev, provinces: true }));
      try {
        const data = await getAllProvinces();
        setProvinces(data);
      } catch (error) {
        console.error("Error loading provinces:", error);
      } finally {
        setLoading((prev) => ({ ...prev, provinces: false }));
      }
    };

    loadProvinces();
  }, []);

  useEffect(() => {
    if (currentProvince) {
      const loadDistricts = async () => {
        setLoading((prev) => ({ ...prev, districts: true }));
        try {
          const data = await getDistrictsByProvince(currentProvince);
          setDistricts(sortLocationNames(uniqueLocationNames(data)));
        } catch (error) {
          console.error("Error loading districts:", error);
        } finally {
          setLoading((prev) => ({ ...prev, districts: false }));
        }
      };

      loadDistricts();
    } else {
      setDistricts([]);
      setMunicipalities([]);
      setAreas([]);
    }
  }, [currentProvince, index, setValue, fieldPrefix]);

  useEffect(() => {
    if (currentDistrict) {
      const loadMunicipalities = async () => {
        setLoading((prev) => ({ ...prev, municipalities: true }));
        try {
          const data = await getMunicipalitiesByDistrict(
            currentProvince,
            currentDistrict,
          );
          setMunicipalities(sortLocationNames(uniqueLocationNames(data)));
        } catch (error) {
          console.error("Error loading municipalities:", error);
        } finally {
          setLoading((prev) => ({ ...prev, municipalities: false }));
        }
      };

      loadMunicipalities();
    } else {
      setMunicipalities([]);
      setAreas([]);
    }
  }, [currentDistrict, index, setValue, fieldPrefix]);

  useEffect(() => {
    if (currentCity) {
      const loadAreas = async () => {
        setLoading((prev) => ({ ...prev, areas: true }));
        try {
          const data = await getMunicipalityAreas(
            currentProvince,
            currentDistrict,
            currentCity,
          );
          setAreas(sortLocationNames(uniqueLocationNames(data)));
        } catch (error) {
          console.error("Error loading areas:", error);
        } finally {
          setLoading((prev) => ({ ...prev, areas: false }));
        }
      };

      loadAreas();
    } else {
      setAreas([]);
    }
  }, [currentCity, index, setValue, fieldPrefix]);

  const addressErrors =
    index !== undefined && index !== null
      ? errors?.[fieldPrefix]?.[index]
      : errors?.[fieldPrefix];

  // Helper functions to get display names from IDs
  const getProvinceName = (provinceId) => {
    const province = provinces.find((p) => (p._id || p.id) === provinceId);
    return province ? province.name : provinceId;
  };

  const getDistrictName = (districtId) => {
    const district = districts.find((d) => (d._id || d.id) === districtId);
    return district ? district.name : districtId;
  };

  const getMunicipalityName = (municipalityId) => {
    const municipality = municipalities.find(
      (m) => (m._id || m.id || m) === municipalityId,
    );
    return municipality ? municipality.name || m : municipalityId;
  };

  return (
    <div className="relative mb-5 overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 pt-5 text-slate-900 shadow-sm sm:p-5">
      <div className="mb-5 flex items-center gap-3 border-b border-slate-200 pb-4 pr-10">
        {addressNumber && (
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
            {addressNumber}
          </div>
        )}
        <div>
          <p className="font-semibold text-slate-900">
            {addressNumber ? `Address ${addressNumber}` : "Delivery address"}
          </p>
          <p className="text-xs text-slate-500">
            Select a location and add delivery details
          </p>
        </div>
      </div>
      {showRemoveButton && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          className="absolute right-3 top-3 text-red-500 hover:bg-red-50 hover:text-red-700"
        >
          <X size={18} />
        </Button>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Row 1: Province, District, Municipality */}
        {/* Province */}
        {showTypeSelector && (
          <FormField
            control={control}
            name={`${basePath}.type`}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="font-medium text-slate-700">
                  Address Type <span className="text-red-500">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="e.g. Home, warehouse, parents' house"
                    className={inputClass}
                    onChange={(event) => field.onChange(event.target.value)}
                  />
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
            <FormItem>
              <FormLabel className="font-medium text-slate-700">
                Province <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <Select
                  value={field.value}
                  onValueChange={(val) => {
                    field.onChange(val);
                    setValue(`${basePath}.district`, "");
                    setValue(`${basePath}.municipality`, "");
                    setValue(`${basePath}.area`, "");
                  }}
                >
                  <SelectTrigger className={selectTriggerClass}>
                    <SelectValue placeholder="Select province..." />
                  </SelectTrigger>
                  <SelectContent className={selectContentClass}>
                    {loading.provinces ? (
                      <div className="px-2 py-1 text-sm text-gray-500">
                        Loading provinces...
                      </div>
                    ) : provinces.length > 0 ? (
                      provinces.map((province) => (
                        <SelectItem
                          className={selectItemClass}
                          key={province._id || province.id}
                          value={province._id || province.id}
                        >
                          {province.name}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="px-2 py-1 text-sm text-gray-500">
                        No provinces available
                      </div>
                    )}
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
            <FormItem>
              <FormLabel className="font-medium text-slate-700">
                District <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <Select
                  value={field.value}
                  onValueChange={(val) => {
                    field.onChange(val);
                    setValue(`${basePath}.municipality`, "");
                    setValue(`${basePath}.area`, "");
                  }}
                  disabled={!currentProvince}
                >
                  <SelectTrigger className={selectTriggerClass}>
                    <SelectValue
                      placeholder={
                        currentProvince
                          ? "Select district..."
                          : "Select province first..."
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className={selectContentClass}>
                    {loading.districts ? (
                      <div className="px-2 py-1 text-sm text-gray-500">
                        Loading districts...
                      </div>
                    ) : districts.length > 0 ? (
                      districts.map((district) => (
                        <SelectItem
                          className={selectItemClass}
                          key={district._id || district.id || district}
                          value={district._id || district.id || district}
                        >
                          {district.name || district}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="px-2 py-1 text-sm text-gray-500">
                        No districts available
                      </div>
                    )}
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
            <FormItem>
              <FormLabel className="font-medium text-slate-700">
                Municipality <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <Select
                  value={field.value}
                  onValueChange={(val) => {
                    field.onChange(val);
                    setValue(`${basePath}.area`, "");
                  }}
                  disabled={!currentDistrict}
                >
                  <SelectTrigger className={selectTriggerClass}>
                    <SelectValue
                      placeholder={
                        currentDistrict
                          ? "Select municipality..."
                          : "Select district first..."
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className={selectContentClass}>
                    {loading.municipalities ? (
                      <div className="px-2 py-1 text-sm text-gray-500">
                        Loading municipalities...
                      </div>
                    ) : municipalities.length > 0 ? (
                      municipalities.map((municipality) => (
                        <SelectItem
                          className={selectItemClass}
                          key={
                            municipality._id || municipality.id || municipality
                          }
                          value={
                            municipality._id || municipality.id || municipality
                          }
                        >
                          {municipality.name || municipality}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="px-2 py-1 text-sm text-gray-500">
                        No municipalities available
                      </div>
                    )}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {/* Delivery location details */}
        {/* Postal Code */}
        <FormField
          control={control}
          name={`${basePath}.postalCode`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-medium text-slate-700">
                Postal Code
              </FormLabel>
              <FormControl>
                <Input
                  placeholder="Postal code"
                  {...field}
                  className={inputClass}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {/* Area */}
        <FormField
          control={control}
          name={`${basePath}.area`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-medium text-slate-700">
                Area <span className="text-red-500">*</span>
              </FormLabel>
              <FormControl>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!currentCity}
                >
                  <SelectTrigger className={selectTriggerClass}>
                    <SelectValue
                      placeholder={
                        currentCity
                          ? "Select area"
                          : "Select municipality first..."
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className={selectContentClass}>
                    {loading.areas ? (
                      <div className="px-2 py-1 text-sm text-gray-500">
                        Loading areas...
                      </div>
                    ) : areas.length > 0 ? (
                      areas.map((area) => (
                        <SelectItem
                          className={selectItemClass}
                          key={area}
                          value={area}
                        >
                          {area}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="px-2 py-1 text-sm text-gray-500">
                        No areas available
                      </div>
                    )}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`${basePath}.landmark`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="font-medium text-slate-700">
                Landmark <span className="text-red-500">*</span>
              </FormLabel>
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <FormControl>
                    <Input
                      placeholder="Near landmark"
                      {...field}
                      className={inputClass}
                    />
                  </FormControl>
                </div>
                {addressId && (
                  <label
                    className={`flex w-32 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium transition ${
                      isDefault
                        ? "text-emerald-700"
                        : "text-slate-600 hover:text-blue-700"
                    } ${isSettingDefault ? "cursor-wait opacity-70" : ""}`}
                  >
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={() => {
                        if (!isDefault && !isSettingDefault) onSetDefault?.();
                      }}
                      disabled={isSettingDefault}
                      className="h-4 w-4 rounded border-slate-300 text-[#223d7b] focus:ring-[#223d7b]"
                    />
                    {isSettingDefault ? "Setting..." : "Default address"}
                  </label>
                )}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Display formatted address preview */}
      {watch(`${basePath}.province`) &&
        watch(`${basePath}.district`) &&
        watch(`${basePath}.municipality`) && (
          <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50/70 p-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-blue-700">
              Address preview
            </p>
            <p className="text-sm leading-6 text-slate-800">
              {[
                watch(`${basePath}.landmark`) &&
                  `Near ${watch(`${basePath}.landmark`)}`,
                watch(`${basePath}.area`),
                getMunicipalityName(watch(`${basePath}.municipality`)),
                getDistrictName(watch(`${basePath}.district`)),
                getProvinceName(watch(`${basePath}.province`)),
              ]
                .filter(Boolean)
                .join(", ")}
              {watch(`${basePath}.postalCode`) &&
                ` - ${watch(`${basePath}.postalCode`)}`}
            </p>
          </div>
        )}
    </div>
  );
};

export default AddressSelector;
