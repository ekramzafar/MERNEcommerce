
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useSnackbar } from "notistack";
import MetaData from "../Layouts/MetaData";
import PriceSidebar from "./PriceSidebar";
import Stepper from "./Stepper";
import { emptyCart } from "../../actions/cartAction";

const Payment = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();

    const { shippingInfo, cartItems } = useSelector(
        (state) => state.cart
    );

    const { user } = useSelector((state) => state.user);

    const [loading, setLoading] = useState(false);
    const [paymentStatus, setPaymentStatus] = useState("idle");
    const [paymentMethod, setPaymentMethod] = useState("demo");

    const totalPrice = cartItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const handlePayment = async (e) => {
        e.preventDefault();

        if (loading) return;

        if (!user || !user._id) {
            enqueueSnackbar("Please login before payment.", {
                variant: "error"
            });
            navigate("/login");
            return;
        }

        if (!cartItems || cartItems.length === 0) {
            enqueueSnackbar("Your cart is empty.", {
                variant: "warning"
            });
            navigate("/cart");
            return;
        }

        if (!shippingInfo || !shippingInfo.address) {
            enqueueSnackbar("Please add delivery address.", {
                variant: "error"
            });
            navigate("/shipping");
            return;
        }

        setLoading(true);
        setPaymentStatus("processing");

        try {
            // Simulate a payment gateway processing delay.
            await new Promise((resolve) => setTimeout(resolve, 1500));

            // This is a DEMO transaction.
            // No real money is collected.
            const demoTransactionId =
                "DEMO-TXN-" + Date.now();

            const orderData = {
                shippingInfo: shippingInfo,

                orderItems: cartItems.map((item) => ({
                    name: item.name,
                    price: item.price,
                    quantity: item.quantity,
                    image: item.image,
                    product: item.product
                })),

                paymentInfo: {
                    id: demoTransactionId,
                    status: "SUCCESS (DEMO)"
                },

                totalPrice: totalPrice
            };

            // Create order in MongoDB through authenticated API.
            const response = await axios.post(
                "/api/v1/order/new",
                orderData,
                {
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            );

            if (!response.data || !response.data.success) {
                throw new Error("Order creation failed.");
            }

            // Clear cart only after successful order creation.
            await dispatch(emptyCart());

            setPaymentStatus("success");

            enqueueSnackbar(
                "Demo payment successful! Order placed.",
                { variant: "success" }
            );

            navigate("/orders/success");

        } catch (error) {
            console.error("Demo payment error:", error);

            setPaymentStatus("failed");

            const message =
                error.response?.data?.message ||
                error.message ||
                "Demo payment failed.";

            enqueueSnackbar(message, {
                variant: "error"
            });

            setLoading(false);
        }
    };

    return (
        <>
            <MetaData title="Flipkart: Demo Payment Gateway" />

            <main className="w-full mt-20">

                <div className="flex flex-col sm:flex-row gap-3.5 w-full sm:w-11/12 mt-0 sm:mt-4 m-auto sm:mb-7">

                    <div className="flex-1">

                        <Stepper activeStep={3}>
                            <div className="w-full bg-white">

                                <div className="px-6 py-5">

                                    <div className="border border-green-300 bg-green-50 rounded-md p-4 mb-5">
                                        <h2 className="text-lg font-semibold text-green-800">
                                            Flipkart Demo Payment Gateway
                                        </h2>

                                        <p className="text-sm text-green-700 mt-1">
                                            Test payment environment.
                                            No real money will be deducted.
                                        </p>
                                    </div>

                                    <h3 className="font-semibold text-lg mb-4">
                                        Select Payment Method
                                    </h3>

                                    <label className="flex items-center gap-3 border rounded-md p-4 cursor-pointer mb-4">
                                        <input
                                            type="radio"
                                            name="payment"
                                            value="demo"
                                            checked={paymentMethod === "demo"}
                                            onChange={() => setPaymentMethod("demo")}
                                        />

                                        <div>
                                            <p className="font-medium">
                                                Demo UPI / Test Payment
                                            </p>

                                            <p className="text-sm text-gray-500">
                                                Simulated successful payment
                                            </p>
                                        </div>
                                    </label>

                                    <div className="bg-gray-50 border rounded-md p-4 mb-5">
                                        <p className="font-medium">
                                            Transaction Details
                                        </p>

                                        <div className="flex justify-between mt-3 text-sm">
                                            <span>Customer</span>
                                            <span>{user?.name || "Customer"}</span>
                                        </div>

                                        <div className="flex justify-between mt-2 text-sm">
                                            <span>Email</span>
                                            <span>{user?.email || ""}</span>
                                        </div>

                                        <div className="flex justify-between mt-2 text-sm">
                                            <span>Payment Amount</span>
                                            <span className="font-semibold">
                                                ₹{totalPrice.toLocaleString("en-IN")}
                                            </span>
                                        </div>

                                        <div className="flex justify-between mt-2 text-sm">
                                            <span>Payment Mode</span>
                                            <span>DEMO</span>
                                        </div>
                                    </div>

                                    {paymentStatus === "processing" && (
                                        <div className="bg-blue-50 text-blue-700 p-3 rounded mb-4">
                                            Processing your demo payment...
                                            Please wait.
                                        </div>
                                    )}

                                    {paymentStatus === "failed" && (
                                        <div className="bg-red-50 text-red-700 p-3 rounded mb-4">
                                            Payment failed. Your cart has not been cleared.
                                            You can try again.
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        onClick={handlePayment}
                                        disabled={loading || cartItems.length === 0}
                                        className={`w-full sm:w-1/2 py-3 font-semibold text-white rounded shadow ${
                                            loading
                                                ? "bg-gray-400 cursor-not-allowed"
                                                : "bg-primary-orange hover:shadow-lg"
                                        }`}
                                    >
                                        {loading
                                            ? "PROCESSING..."
                                            : `PAY ₹${totalPrice.toLocaleString("en-IN")}`}
                                    </button>

                                    <p className="text-xs text-gray-500 mt-3">
                                        Demo only. No actual payment gateway or
                                        bank transaction is involved.
                                    </p>

                                </div>

                            </div>
                        </Stepper>

                    </div>

                    <PriceSidebar cartItems={cartItems} />

                </div>

            </main>
        </>
    );
};

export default Payment;
