// routes/webhooks.js
import express from "express";
import { HTTP404Error, HTTP422Error } from "../errors/httpErrors.js";
import { LOGISTICS_STATUS, LOGISTICS_TO_ORDER_STATUS, NCM_ORDER_EVENT_TO_INTERNAL_STATUS, ORDER_STATUS } from "../utils/ORDER_STATUS.constants.js";
import { VendorOrder } from "../model/vendorOrder.js";
import { Order } from "../model/order.js";
import { deriveOrderStatusFromOrderId } from "../services/order/helpers.order.js";
import { NcmOrder } from "../model/ncmOrder.js";

const webhooks = express.Router();

webhooks.post('/ncm', async (req, res) => {
    try {
        const { order_id: ncmOrderId, status, event, test } = req.body;
        console.log("Received NCM webhook:", { ncmOrderId, status, event, test });
        if (test) return res.json({ status: 'success' });

        const newStatus = NCM_ORDER_EVENT_TO_INTERNAL_STATUS[event];
        if (!newStatus) return res.status(400).json({ error: `Unknown event type: ${event}` });
        const ncmOrderRecord = await NcmOrder.findOne({ ncmOrderId });
        if (!ncmOrderRecord) throw new HTTP404Error(`NCM order record with ID ${ncmOrderId} not found`);
        console.log(ncmOrderRecord)
        const mainOrderId = ncmOrderRecord.mainOrderId;
        const vendorOrderId = ncmOrderRecord.vendorOrderId;
        const vendorOrder = await VendorOrder.findOne({ _id: vendorOrderId }).populate("items");
        if (!vendorOrder) throw new HTTP404Error(`Vendor order with NCM order ID ${ncmOrderId} not found`);
        console.log("WEBHOOK", vendorOrder);
        const mainOrder = await Order.findById(mainOrderId);
        if (!mainOrder) throw new HTTP404Error(`Main order with ID ${mainOrderId} not found`);
        if (mainOrder.status === ORDER_STATUS.CANCELLED.value) {
            throw new HTTP422Error("Cannot update status of a cancelled order");
        }
        vendorOrder.items.forEach(item => {
            item.logisticsStatus = newStatus.value;
        });


        vendorOrder.status = LOGISTICS_TO_ORDER_STATUS[newStatus.value]; // this wont work!!!!

        await vendorOrder.save();
        mainOrder.status = await deriveOrderStatusFromOrderId(mainOrder._id);
        await mainOrder.save();
        console.log("WEBHOOK", mainOrder);
        res.json({ status: 'received' });
    } catch (error) {
        console.error('Webhook error:', error);
        res.status(500).json({ error: 'processing failed' });
    }
});

export default webhooks;