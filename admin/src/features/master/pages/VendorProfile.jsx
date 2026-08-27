import { Route } from "@/routes/(app)/master/vendors/$vendorId";
import React from "react";
import VendorProfileForm from "../components/Vendors/VendorProfileForm";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BoxIcon, HeartPlusIcon, Store, Users } from "lucide-react";
import VendorProfileUsers from "../components/Vendors/VendorProfileUsers";
import VendorProfileProducts from "../components/Vendors/VendorProfileProducts";
import VendorProfileFollowers from "../components/Vendors/VendorProfileFollowers";
const VendorProfile = () => {
  const { vendorId } = Route.useLoaderData();
  return (
    <Tabs defaultValue="account" className="w-full p-8 dark:bg-gray-900">
      <TabsList className="mb-4 h-10 bg-gray-100 dark:bg-gray-800">
        <TabsTrigger 
          value="account" 
          className="px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white"
        >
          <Store className="w-4 h-4 mr-2" /> Vendor Details
        </TabsTrigger>
        <TabsTrigger 
          value="products" 
          className="px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white"
        >
          <BoxIcon className="w-4 h-4 mr-2" /> Products
        </TabsTrigger>
        <TabsTrigger 
          value="users" 
          className="px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white"
        >
          <Users className="w-4 h-4 mr-2" /> Users
        </TabsTrigger>
        <TabsTrigger 
          value="followers" 
          className="px-4 py-2 data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white"
        >
          <HeartPlusIcon className="w-4 h-4 mr-2" /> Followers
        </TabsTrigger>
      </TabsList>
      <TabsContent value="account" className="dark:text-gray-200">
        <VendorProfileForm vendorId={vendorId} />
      </TabsContent>
      <TabsContent value="products" className="dark:text-gray-200">
        <VendorProfileProducts vendorId={vendorId} />
      </TabsContent>
      <TabsContent value="users" className="dark:text-gray-200">
        <VendorProfileUsers vendorId={vendorId} />
      </TabsContent>
      <TabsContent value="followers" className="dark:text-gray-200">
        <VendorProfileFollowers vendorId={vendorId} />
      </TabsContent>
    </Tabs>
  );
};

export default VendorProfile;
