import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import API from "../../api";
import Loader from "../ui/Loader";
import { clearStoredCartCode } from "../../GenerateCardCode";

const MAX_POLL_ATTEMPTS = 10;
const POLL_INTERVAL_MS = 3000;
const RECONCILE_AFTER_ATTEMPT = 3;

const isConfirmedOrder = (orderData) =>
  Boolean(
    orderData?.is_payment_confirmed ||
      orderData?.payment_status === "completed" ||
      orderData?.payment_status === "refund_pending" ||
      orderData?.payment_status === "refunded"
  );

const isFailedOrder = (orderData) =>
  orderData?.payment_status === "failed" ||
  orderData?.payment_status === "cancelled" ||
  orderData?.payment_state === "FAILED";

const OrderConfirmation = ({ setNumCartItems }) => {
  const { orderId } = useParams();
  const queryClient = useQueryClient();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPolling, setIsPolling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const reconciledRef = useRef(false);
  const cartClearedRef = useRef(false);

  const finalizeConfirmedCart = useCallback(() => {
    if (cartClearedRef.current) return;
    cartClearedRef.current = true;
    clearStoredCartCode();
    queryClient.removeQueries({ queryKey: ["cartItems"] });
    if (typeof setNumCartItems === "function") {
      setNumCartItems(0);
    }
  }, [queryClient, setNumCartItems]);

  const fetchOrder = useCallback(async () => {
    const response = await API.get(`order/${orderId}/`);
    return response.data;
  }, [orderId]);

  const reconcileOrder = useCallback(async () => {
    const response = await API.post(`order/${orderId}/reconcile/`);
    return response.data?.order || null;
  }, [orderId]);

  useEffect(() => {
    let cancelled = false;
    let timeoutId = null;

    const handleConfirmedSideEffects = (data) => {
      if (isConfirmedOrder(data)) {
        finalizeConfirmedCart();
      }
    };

    const pollStatus = async (attempt = 0) => {
      try {
        let data;
        if (attempt >= RECONCILE_AFTER_ATTEMPT && !reconciledRef.current) {
          reconciledRef.current = true;
          data = await reconcileOrder();
        } else {
          data = await fetchOrder();
        }

        if (cancelled) return;
        setOrder(data);
        setLoading(false);
        setError(null);
        handleConfirmedSideEffects(data);

        if (isConfirmedOrder(data) || isFailedOrder(data)) {
          setIsPolling(false);
          return;
        }

        if (attempt + 1 < MAX_POLL_ATTEMPTS) {
          setIsPolling(true);
          timeoutId = setTimeout(() => pollStatus(attempt + 1), POLL_INTERVAL_MS);
        } else {
          setIsPolling(false);
        }
      } catch {
        if (cancelled) return;
        if (attempt === 0) {
          setError("Failed to fetch order details.");
          setLoading(false);
        }
        setIsPolling(false);
      }
    };

    pollStatus(0);

    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [fetchOrder, reconcileOrder, finalizeConfirmedCart]);

  const handleManualCheck = async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const data = await reconcileOrder();
      if (data) {
        setOrder(data);
        if (isConfirmedOrder(data)) {
          finalizeConfirmedCart();
        }
      }
    } catch {
      try {
        const fallback = await fetchOrder();
        setOrder(fallback);
      } catch {
        setError("Unable to refresh payment status right now.");
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  if (loading) return <Loader />;
  if (error && !order) return <Loader text={error} />;

  const confirmed = isConfirmedOrder(order);
  const failed = isFailedOrder(order);
  const refundPending = order?.payment_status === "refund_pending";
  const refunded = order?.payment_status === "refunded";

  if (failed) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
        <h1 className="text-[#183028] text-3xl lg:text-4xl font-semibold">
          Payment Not Completed
        </h1>
        <div className="border-t border-b border-gray-300 md:border w-full md:w-2/3 mt-10">
          <div className="p-10 flex flex-col items-center justify-center tracking-wide text-center space-y-4">
            <p>
              We could not confirm your payment for order{" "}
              <span className="font-semibold">{order?.order_id}</span>.
            </p>
            <p className="text-sm text-gray-600">
              If any amount was deducted, it will be automatically reversed or reconciled shortly.
            </p>
            <div className="flex gap-4 pt-2">
              <Link
                to="/cart"
                className="bg-[#DB2961]/20 text-[#DB2961] hover:bg-[#183028]/40 hover:text-white px-6 py-2 transition"
              >
                Return to Cart
              </Link>
              <button
                type="button"
                onClick={handleManualCheck}
                disabled={isRefreshing}
                className="border border-[#183028] text-[#183028] px-6 py-2 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
              >
                {isRefreshing ? "Checking..." : "Check Status"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!confirmed) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
        <h1 className="text-[#183028] text-3xl lg:text-4xl font-semibold">
          Confirming Your Payment
        </h1>
        <div className="border-t border-b border-[#DB2961] md:border w-full md:w-2/3 mt-10">
          <div className="p-10 flex flex-col items-center justify-center tracking-wide text-center space-y-4">
            <p>
              We have received your checkout details for order{" "}
              <span className="font-semibold">{order?.order_id}</span>.
            </p>
            <p className="text-sm text-gray-600">
              Waiting for authoritative payment confirmation from Razorpay. Please do not place a duplicate order.
            </p>
            {isPolling ? (
              <p className="text-xs text-gray-500">Checking payment status automatically...</p>
            ) : (
              <button
                type="button"
                onClick={handleManualCheck}
                disabled={isRefreshing}
                className="bg-[#DB2961]/20 text-[#DB2961] hover:bg-[#183028]/40 hover:text-white px-6 py-2 transition cursor-pointer disabled:opacity-50"
              >
                {isRefreshing ? "Checking..." : "Check Payment Status"}
              </button>
            )}
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
      <h1 className="text-[#DB2961] text-3xl lg:text-5xl">
        {refunded ? "Order Refunded" : "Thank You!"}
      </h1>
      <div className="border-t border-b border-[#DB2961] md:border w-full md:w-2/3 mt-12 md:mt-10">
        <div className="p-10 flex flex-col items-center justify-center tracking-wide text-center space-y-3">
          {refunded ? (
            <>
              <p>Your payment for order {order?.order_id} has been refunded.</p>
              <p className="text-sm text-gray-600">
                Please contact support if you have any questions about your refund.
              </p>
            </>
          ) : (
            <>
              <p>Thank you! We&apos;ve confirmed your payment and received your order.</p>
              <p>Your order number is {order?.order_id}.</p>
              {refundPending && (
                <p className="text-sm text-amber-700">
                  A refund has been initiated for this order and is currently being processed.
                </p>
              )}
              <p>You will receive an email with tracking details once your order has been shipped.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmation;
