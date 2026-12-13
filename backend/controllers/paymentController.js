
const asyncErrorHandler = require("../middlewares/asyncErrorHandler");
const paytm = require("paytmchecksum");
const https = require("https");
const Payment = require("../models/paymentModel");
const ErrorHandler = require("../utils/errorHandler");
const { v4: uuidv4 } = require("uuid");

// Paytm Staging configuration
const PAYTM_HOST = "securegw-stage.paytm.in";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

// Helper: Check required Paytm environment variables
const checkPaytmConfig = () => {
    const required = [
        "PAYTM_MID",
        "PAYTM_MERCHANT_KEY",
        "PAYTM_WEBSITE",
        "PAYTM_CHANNEL_ID",
        "PAYTM_INDUSTRY_TYPE",
        "PAYTM_CUST_ID",
        "PAYTM_CALLBACK_URL"
    ];

    const missing = required.filter(key => !process.env[key]);

    if (missing.length > 0) {
        throw new Error(
            `Missing Paytm configuration: ${missing.join(", ")}`
        );
    }

    if (!process.env.PAYTM_CALLBACK_URL.startsWith("https://")) {
        throw new Error("PAYTM_CALLBACK_URL must be a public HTTPS URL.");
    }
};

// PROCESS PAYMENT
exports.processPayment = asyncErrorHandler(async (req, res, next) => {

    checkPaytmConfig();

    const { amount, email, phoneNo } = req.body;

    if (!amount || Number(amount) <= 0 || !Number.isFinite(Number(amount))) {
        return next(new ErrorHandler("Invalid payment amount", 400));
    }

    if (!email || !phoneNo) {
        return next(new ErrorHandler("Email and phone number are required", 400));
    }

    const orderId = "OID" + uuidv4().replace(/-/g, "").substring(0, 20);

    const params = {
        MID: process.env.PAYTM_MID,
        WEBSITE: process.env.PAYTM_WEBSITE,
        CHANNEL_ID: process.env.PAYTM_CHANNEL_ID,
        INDUSTRY_TYPE_ID: process.env.PAYTM_INDUSTRY_TYPE,
        ORDER_ID: orderId,
        CUST_ID: process.env.PAYTM_CUST_ID,
        TXN_AMOUNT: Number(amount).toFixed(2),
        CALLBACK_URL: process.env.PAYTM_CALLBACK_URL,
        EMAIL: email,
        MOBILE_NO: String(phoneNo)
    };

    try {
        const checksum = await paytm.generateSignature(
            params,
            process.env.PAYTM_MERCHANT_KEY
        );

        const paytmParams = {
            ...params,
            CHECKSUMHASH: checksum
        };

        return res.status(200).json({
            success: true,
            paytmParams
        });

    } catch (error) {
        console.error("Paytm checksum generation failed:", error.message);

        return next(
            new ErrorHandler("Unable to initialize Paytm payment", 500)
        );
    }
});

// PAYTM CALLBACK
exports.paytmResponse = asyncErrorHandler(async (req, res, next) => {

    try {
        checkPaytmConfig();

        const callbackData = { ...req.body };
        const checksum = callbackData.CHECKSUMHASH;

        delete callbackData.CHECKSUMHASH;

        if (!checksum) {
            return res.status(400).send("Payment checksum missing");
        }

        const isVerified = paytm.verifySignature(
            callbackData,
            process.env.PAYTM_MERCHANT_KEY,
            checksum
        );

        if (!isVerified) {
            console.error("Paytm callback checksum verification failed");
            return res.status(400).send("Invalid payment signature");
        }

        const orderId = callbackData.ORDERID;

        if (!orderId) {
            return res.status(400).send("Order ID missing");
        }

        // Prepare Paytm transaction status request
        const statusBody = {
            mid: process.env.PAYTM_MID,
            orderId: orderId
        };

        const statusChecksum = await paytm.generateSignature(
            JSON.stringify(statusBody),
            process.env.PAYTM_MERCHANT_KEY
        );

        const requestBody = JSON.stringify({
            body: statusBody,
            head: {
                signature: statusChecksum
            }
        });

        const options = {
            hostname: PAYTM_HOST,
            port: 443,
            path: "/v3/order/status",
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(requestBody)
            }
        };

        const responseData = await new Promise((resolve, reject) => {

            const request = https.request(options, response => {
                let data = "";

                response.on("data", chunk => {
                    data += chunk;
                });

                response.on("end", () => {
                    try {
                        const parsed = JSON.parse(data);

                        if (response.statusCode < 200 || response.statusCode >= 300) {
                            return reject(
                                new Error(parsed.body?.resultInfo?.resultMsg || "Paytm status request failed")
                            );
                        }

                        resolve(parsed);
                    } catch (error) {
                        reject(new Error("Invalid Paytm status response"));
                    }
                });
            });

            request.on("error", reject);

            request.setTimeout(15000, () => {
                request.destroy(new Error("Paytm status request timed out"));
            });

            request.write(requestBody);
            request.end();
        });

        const paymentData = responseData.body;

        if (!paymentData || !paymentData.resultInfo) {
            throw new Error("Paytm transaction status is missing");
        }

        // Store verified transaction status
        const paymentRecord = {
            resultInfo: {
                resultStatus: paymentData.resultInfo.resultStatus || "UNKNOWN",
                resultCode: paymentData.resultInfo.resultCode || "UNKNOWN",
                resultMsg: paymentData.resultInfo.resultMsg || "No message"
            },
            txnId: paymentData.txnId || "NOT_AVAILABLE",
            bankTxnId: paymentData.bankTxnId || "NOT_AVAILABLE",
            orderId: paymentData.orderId || orderId,
            txnAmount: String(paymentData.txnAmount || callbackData.TXNAMOUNT || "0"),
            txnType: paymentData.txnType || "NOT_AVAILABLE",
            gatewayName: paymentData.gatewayName || "NOT_AVAILABLE",
            bankName: paymentData.bankName || "NOT_AVAILABLE",
            mid: paymentData.mid || process.env.PAYTM_MID,
            paymentMode: paymentData.paymentMode || "NOT_AVAILABLE",
            refundAmt: String(paymentData.refundAmt || "0"),
            txnDate: paymentData.txnDate || new Date().toISOString()
        };

        await Payment.findOneAndUpdate(
            { orderId: orderId },
            paymentRecord,
            {
                new: true,
                upsert: true,
                runValidators: true
            }
        );

        const status = paymentData.resultInfo.resultStatus;

        console.log(`Paytm transaction ${orderId}: ${status}`);

        return res.redirect(
            `${FRONTEND_URL}/payment/result?status=${encodeURIComponent(status)}&orderId=${encodeURIComponent(orderId)}`
        );

    } catch (error) {
        console.error("Paytm callback error:", error.message);

        return res.redirect(
            `${FRONTEND_URL}/payment/result?status=FAILED`
        );
    }
});

// GET PAYMENT STATUS
exports.getPaymentStatus = asyncErrorHandler(async (req, res, next) => {

    const payment = await Payment.findOne({
        orderId: req.params.id
    });

    if (!payment) {
        return next(
            new ErrorHandler("Payment Details Not Found", 404)
        );
    }

    const txn = {
        id: payment.txnId,
        status: payment.resultInfo.resultStatus,
        amount: payment.txnAmount,
        orderId: payment.orderId
    };

    res.status(200).json({
        success: true,
        txn
    });
});
