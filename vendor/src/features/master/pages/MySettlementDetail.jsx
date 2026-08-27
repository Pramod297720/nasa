import React from "react";
import { useQuery } from "@tanstack/react-query";
import vendorSettlementService from "@/services/vendorSettlementService";
import { Route } from "@/routes/(app)/orders/my-settlements/$settlementId";

const MySettlementDetail = () => {
  const { settlementId } = Route.useParams();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["vendor-settlement", settlementId],
    queryFn: () =>
      vendorSettlementService.getVendorSettlementById(settlementId),
    enabled: !!settlementId,
  });

  if (isLoading) return <div>Loading...</div>;
  if (isError) return <div>Failed to load settlement</div>;

  const settlement = data?.settlement;

  if (!settlement) return <div>No data found</div>;

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold">Settlement Detail</h1>

      <div className="mt-4 space-y-2">
        <p>
          <b>ID:</b> {settlement._id}
        </p>

        <p>
          <b>Vendor:</b>{" "}
          {settlement.vendor?.name ||
            settlement.vendor?.id ||
            settlement.vendor?._id}
        </p>

        <p>
          <b>Order:</b> {settlement.order?.orderId}
        </p>

        <p>
          <b>Gross:</b> {settlement.grossAmount}
        </p>

        <p>
          <b>Net Payable:</b> {settlement.netPayableAmount}
        </p>

        <p>
          <b>Status:</b> {settlement.payoutStatus}
        </p>
      </div>
    </div>
  );
};

export default MySettlementDetail;
