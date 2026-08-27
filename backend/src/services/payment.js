import asyncHandler from "express-async-handler";
import { generateConnectIPSToken, generateUniqueTXNID, getConnectIPSBasicAuthentication } from "../utils/paymentHelper.js";
import { HTTP400Error, HTTP404Error, HTTP422Error, HTTP502Error } from "../errors/httpErrors.js";
import { Order } from "../model/order.js";
import { CustomerPayment } from "../model/customerPayment.js";
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, CANCELLATION_STATUS } from "../utils/ORDER_STATUS.constants.js";
import { parseDate } from "../utils/date.js"
import { rupeesToPaisa } from "./paymentAmount.js";


// At the top of your file
const {
    MERCHANTID,
    APPID,
    APPNAME,
    CONNECTIPS_BASE_URL,
} = process.env;

const generateParticulars = (order) => {
    return order.orderId;
}


// Route handler
export const createOrderPaymentService = asyncHandler(async (req, res) => {
    // Transaction data from query or default
    const {
        // make TXNID unique
        TXNCRNCY = 'NPR',
        // TXNAMT = '0',
        REMARKS = 'REMARKS-01',
        // PARTICULARS = '',
    } = req.query;
    const { orderId } = req.params;
    const order = await Order.findOne({ orderId })
        .populate({
            path: "vendorOrders",
            populate: {
                path: "items.product",
                select: "name sku price variants"
            }
        })
        .populate("customerPayments");

    if (!order) {
        throw new HTTP404Error("Order not found");
    }

    // Find the specific CustomerPayment that:
    // 1. Has method = CONNECT_IPS
    // 2. Has status = PENDING or INITIATED
    // 3. Doesn't have a txnId yet (not already processed)
    let primaryPayment = order.customerPayments?.find(payment =>
        payment.method === PAYMENT_METHOD.CONNECT_IPS.value &&
        (payment.status === PAYMENT_STATUS.PENDING.value || payment.status === PAYMENT_STATUS.INITIATED.value) &&
        !payment.txnId
    );

    if (!primaryPayment) {
        // Fallback: Create a new ConnectIPS payment if none found
        primaryPayment = await CustomerPayment.create({
            orderId: order._id,
            method: PAYMENT_METHOD.CONNECT_IPS.value,
            status: PAYMENT_STATUS.INITIATED.value,
            amount: order.totalAmount,
            currency: 'NPR',
        });

        order.customerPayments.push(primaryPayment._id);
        await order.save();
    }

    // Mark other INITIATED payments for this order as FAILED (abandoned)
    await CustomerPayment.updateMany(
        {
            orderId: order._id,
            status: PAYMENT_STATUS.INITIATED.value,
            _id: { $ne: primaryPayment._id }
        },
        { $set: { status: PAYMENT_STATUS.FAILED.value } }
    );
    if (primaryPayment.status !== PAYMENT_STATUS.PENDING.value && primaryPayment.status !== PAYMENT_STATUS.INITIATED.value) {
        throw new HTTP422Error("Illegal Payment status to create payment ")
    }
    // ConnectIPS expects its gateway amount in paisa (NPR 1 = 100 paisa).
    // Database order/payment amounts remain in rupees.
    const TXNAMT = rupeesToPaisa(order.totalAmount);
    const PARTICULARS = generateParticulars(order);
    if (Number.parseFloat(TXNAMT) <= 0) {
        throw new HTTP422Error("Transaction amount has to be positive.");
    }


    const TXNID = generateUniqueTXNID();
    const REFERENCEID = `REF-${orderId}`;
    // TXNDATE is current date in DD-MM-YYYY
    const TXNDATE = parseDate(new Date());

    // Save TXNID to CustomerPayment record
    await CustomerPayment.findByIdAndUpdate(primaryPayment._id, {
        txnId: TXNID
    });

    // Construct transaction string for token
    const txnString = `MERCHANTID=${MERCHANTID},APPID=${APPID},APPNAME=${APPNAME},TXNID=${TXNID},TXNDATE=${TXNDATE},TXNCRNCY=${TXNCRNCY},TXNAMT=${TXNAMT},REFERENCEID=${REFERENCEID},REMARKS=${REMARKS},PARTICULARS=${PARTICULARS},TOKEN=TOKEN`;


    // Generate token
    const TOKEN = generateConnectIPSToken(txnString);


    // Generate HTML form for auto-submit
    const formHtml = `
            <form id="connectIPSForm" 
                action="https://${CONNECTIPS_BASE_URL}/connectipswebgw/loginpage" 
                method="POST"
            >
                <input type="hidden" name="MERCHANTID" value="${MERCHANTID}" />
                <input type="hidden" name="APPID" value="${APPID}" />
                <input type="hidden" name="APPNAME" value="${APPNAME}" />
                <input type="hidden" name="TXNID" value="${TXNID}" />
                <input type="hidden" name="TXNDATE" value="${TXNDATE}" />
                <input type="hidden" name="TXNCRNCY" value="${TXNCRNCY}" />
                <input type="hidden" name="TXNAMT" value="${TXNAMT}" />
                <input type="hidden" name="REFERENCEID" value="${REFERENCEID}" />
                <input type="hidden" name="REMARKS" value="${REMARKS}" />
                <input type="hidden" name="PARTICULARS" value="${PARTICULARS}" />
                <input type="hidden" name="TOKEN" value="${TOKEN}" />
            </form>
            <script>
    window.history.replaceState({}, '', window.location.pathname);
    document.getElementById('connectIPSForm').submit();
  </script>
`;
    console.log(formHtml);
    res.send(formHtml);
});

export const verifyOrderPaymentService = asyncHandler(async (req, res) => {
    // Receives txnid (transactionId)
    const { txnid } = req.query;
    if (!txnid) {
        throw new HTTP400Error("Missing txnid");
    }

    // Find payment by txnId - this gives us the orderId directly
    const payment = await CustomerPayment.findOne({ txnId: txnid }).populate("orderId");
    if (!payment) {
        throw new HTTP404Error("Payment not found for txnId")
    }

    // txnAmount is payment.amount if method is CONNECT_IPS
    const txnAmount = (payment.method === PAYMENT_METHOD.CONNECT_IPS.value)
        ? rupeesToPaisa(payment.amount)
        : 0;

    // Call ConnectIPS API to get transaction details
    const tokenString = `MERCHANTID=${MERCHANTID},APPID=${APPID},REFERENCEID=${txnid},TXNAMT=${txnAmount}`;
    const token = generateConnectIPSToken(tokenString);
    const data = {
        merchantId: MERCHANTID,
        appId: APPID,
        referenceId: txnid,
        txnAmt: txnAmount,
        token: token
    };

    const authHeader = getConnectIPSBasicAuthentication();
    const response = await fetch(`https://${CONNECTIPS_BASE_URL}/connectipswebws/api/creditor/gettxndetail`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": authHeader
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        throw new HTTP502Error(`ConnectIPS API error: ${response.status}`);
    }

    const result = await response.json();

    // Check if transaction was successful
    if (result.status !== "SUCCESS") {
        // Update payment status to FAILED
        await CustomerPayment.findByIdAndUpdate(payment._id, {
            status: PAYMENT_STATUS.FAILED.value
        });
        throw new HTTP400Error(`Payment failed: ${result.statusDesc || result.status}`);
    }

    if (Number(result.txnAmt) !== txnAmount) {
        throw new HTTP400Error("Payment amount returned by ConnectIPS does not match the order amount");
    }

    // Find order using payment.orderId (already have it from payment)
    const order = await Order.findById(payment.orderId)
        .populate("customerPayments")
        .populate("vendorOrders");

    if (!order) {
        throw new HTTP404Error("Order not found");
    }

    // If order is cancelled, ignore the whole process
    if (order.status === ORDER_STATUS.CANCELLED?.value) {
        return res.json({ message: "Order is cancelled. No action taken.", orderId: order.orderId });
    }

    // Get paid amount from ConnectIPS response
    const paidAmount = payment.amount;

    // Update CustomerPayment status to COMPLETED
    await CustomerPayment.findByIdAndUpdate(payment._id, {
        status: PAYMENT_STATUS.COMPLETED.value,
        paidDate: new Date()
    });

    // Update order status and totalPaid
    order.status = ORDER_STATUS.CONFIRMED.value;
    order.totalPaid = Number(paidAmount);

    // Helper function to check if item is cancelled
    const isItemCancelled = (item) => {
        return item.cancellation?.status === CANCELLATION_STATUS.COMPLETED.value;
    };

    // Update all order items' paymentStatus to COMPLETED, except cancelled items
    for (const vendorOrder of order.vendorOrders || []) {
        for (const item of vendorOrder.items || []) {
            if (isItemCancelled(item)) {
                continue;
            }
            item.paymentStatus = PAYMENT_STATUS.COMPLETED.value;
        }
        await vendorOrder.save();
    }

    await order.save();
    return res.json({ message: "Order payment verified and updated", data: order.orderId });
})

export const createPaymentService = asyncHandler(async (req, res) => {
    // Transaction data from query or default
    const {
        // make TXNID unique
        TXNCRNCY = 'NPR',
        TXNAMT = '500',
        REMARKS = 'REMARKS',
        PARTICULARS = 'PARTICULARS',
    } = req.query;

    if (Number.parseFloat(TXNAMT) <= 0) {
        throw new HTTP422Error("Transaction amount has to be positive.");
    }


    const TXNID = generateUniqueTXNID();
    const REFERENCEID = `REF-${Date.now()}`;
    // TXNDATE is current date in DD-MM-YYYY
    const TXNDATE = parseDate(new Date());

    // Construct transaction string for token
    const txnString = `MERCHANTID=${MERCHANTID},APPID=${APPID},APPNAME=${APPNAME},TXNID=${TXNID},TXNDATE=${TXNDATE},TXNCRNCY=${TXNCRNCY},TXNAMT=${TXNAMT},REFERENCEID=${REFERENCEID},REMARKS=${REMARKS},PARTICULARS=${PARTICULARS},TOKEN=TOKEN`;


    // Generate token
    const TOKEN = generateConnectIPSToken(txnString);


    // Generate HTML form for auto-submit
    const formHtml = `
            <form id="connectIPSForm" 
                action="https://${CONNECTIPS_BASE_URL}/connectipswebgw/loginpage" 
                method="POST"
            >
                <input type="hidden" name="MERCHANTID" value="${MERCHANTID}" />
                <input type="hidden" name="APPID" value="${APPID}" />
                <input type="hidden" name="APPNAME" value="${APPNAME}" />
                <input type="hidden" name="TXNID" value="${TXNID}" />
                <input type="hidden" name="TXNDATE" value="${TXNDATE}" />
                <input type="hidden" name="TXNCRNCY" value="${TXNCRNCY}" />
                <input type="hidden" name="TXNAMT" value="${TXNAMT}" />
                <input type="hidden" name="REFERENCEID" value="${REFERENCEID}" />
                <input type="hidden" name="REMARKS" value="${REMARKS}" />
                <input type="hidden" name="PARTICULARS" value="${PARTICULARS}" />
                <input type="hidden" name="TOKEN" value="${TOKEN}" />
            </form>
            <script>
    window.history.replaceState({}, '', window.location.pathname);
    document.getElementById('connectIPSForm').submit();
  </script>
`;
    console.log(formHtml);
    res.send(formHtml);
});

export const validatePayment = asyncHandler(async (req, res) => {

    const {
        TXNID,
        TXNAMT,
    } = req.query;
    const tokenString = `MERCHANTID=${MERCHANTID},APPID=${APPID},REFERENCEID=${TXNID},TXNAMT=${TXNAMT}`;

    const signedToken = generateConnectIPSToken(tokenString)

    const data = {
        "merchantId": Number(MERCHANTID),
        "appId": APPID,
        "referenceId": TXNID,
        "txnAmt": Number(TXNAMT),
        "token": signedToken
    }

    const authHeader = getConnectIPSBasicAuthentication();

    const response = await fetch(`https://${CONNECTIPS_BASE_URL}/connectipswebws/api/creditor/validatetxn`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "authorization": authHeader
        },
        body: JSON.stringify(data),
    });
    if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
    }
    const result = await response.json();
    return res.json(result).status(200);
})

export const getTransactionDetails = asyncHandler(async (req, res) => {
    const {
        TXNID,
        TXNAMT,
    } = req.query;

    if (!TXNID || !TXNAMT) throw new HTTP422Error("Invalid Query Params");

    const TXNAMT_INT = Number.parseInt(TXNAMT);
    // Correct token string for gettxndetail
    const tokenString = `MERCHANTID=${MERCHANTID},APPID=${APPID},REFERENCEID=${TXNID},TXNAMT=${TXNAMT}`;


    // Generate token
    const token = generateConnectIPSToken(tokenString);

    // Build request payload
    const data = {
        merchantId: MERCHANTID,
        appId: APPID,
        referenceId: TXNID,
        txnAmt: TXNAMT_INT,
        token: token
    };

    // Basic Auth header
    const authHeader = getConnectIPSBasicAuthentication();
    const response = await fetch(`https://${CONNECTIPS_BASE_URL}/connectipswebws/api/creditor/gettxndetail`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": authHeader
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const result = await response.json();

    return res.status(200).json(result);
});
