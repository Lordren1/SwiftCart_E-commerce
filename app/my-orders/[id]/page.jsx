"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useAppContext } from "@/context/AppContext";
import axios from "axios";
import toast from "react-hot-toast";
import { Icon } from "@iconify/react";

export default function OrderDetails() {
  const { id } = useParams();
  const router = useRouter();
  const { getToken } = useAuth();
  const { currency } = useAppContext();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch a single order
  const fetchOrder = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = await getToken();

      const { data } = await axios.get(`/api/order/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to fetch order.");
      }

      setOrder(data.order);
    } catch (err) {
      console.error("Fetch order details error:", err);

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to load order details.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [getToken, id]);

  useEffect(() => {
    if (id) fetchOrder();
  }, [id, fetchOrder]);

  // Format date
  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Format currency
  const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Calculate order subtotal
  const subtotal =
    order?.items?.reduce((total, item) => {
      return total + item.product.offerPrice * item.quantity;
    }, 0) || 0;

  // The order amount already includes the 2% tax
  const tax = order ? Number((order.amount - subtotal).toFixed(2)) : 0;

  // Order progress stages
  const orderStages = [
    "Order Placed",
    "Processing",
    "Shipped",
    "Delivered",
  ];

  const currentStage = orderStages.indexOf(order?.status);

  // Status styling
  const getStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case "order placed":
        return "bg-blue-100 text-blue-700";
      case "processing":
        return "bg-amber-100 text-amber-700";
      case "shipped":
        return "bg-purple-100 text-purple-700";
      case "delivered":
        return "bg-green-100 text-green-700";
      case "cancelled":
        return "bg-red-100 text-red-700";
      case "returned":
        return "bg-slate-200 text-slate-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Loading state
  if (loading) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <Icon
          icon="line-md:loading-loop"
          className="text-cyan-500 text-5xl"
        />
        <p className="text-slate-500 mt-4">Loading order details...</p>
      </main>
    );
  }

  // Error state
  if (error || !order) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-16">
        <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <Icon
            icon="solar:danger-circle-linear"
            className="text-red-500 text-5xl mx-auto"
          />

          <h1 className="text-2xl font-bold text-slate-900 mt-4">
            Order not found
          </h1>

          <p className="text-slate-500 mt-2">
            {error || "We couldn't find this order."}
          </p>

          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <button
              onClick={fetchOrder}
              className="px-5 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-700 transition"
            >
              Try Again
            </button>

            <button
              onClick={() => router.push("/my-orders")}
              className="px-5 py-3 border border-slate-300 rounded-xl hover:bg-slate-100 transition"
            >
              Back to My Orders
            </button>
          </div>
        </div>
      </main>
    );
  }

  const isCancelled = order.status === "Cancelled";
  const isReturned = order.status === "Returned";
  const isSpecialStatus = isCancelled || isReturned;

  return (
    <main className="min-h-screen bg-slate-50 px-4 sm:px-6 lg:px-12 py-10">
      <div className="max-w-6xl mx-auto">

        {/* Back navigation */}
        <button
          onClick={() => router.push("/my-orders")}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-900 transition mb-8"
        >
          <Icon icon="solar:arrow-left-linear" className="text-xl" />
          Back to My Orders
        </button>

        {/* Order heading */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-cyan-600 text-sm font-semibold uppercase tracking-[0.2em]">
              Order Details
            </p>

            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mt-2">
              Your Order
            </h1>

            <p className="text-sm text-slate-500 mt-2 break-all">
              Order ID: {order._id}
            </p>

            <p className="text-sm text-slate-500 mt-1">
              Placed on {formatDate(order.createdAt || order.date)}
            </p>
          </div>

          <span
            className={`inline-flex w-fit items-center px-4 py-2 rounded-full text-sm font-semibold ${getStatusStyle(
              order.status
            )}`}
          >
            {order.status}
          </span>
        </div>

        {/* Order progress */}
        {!isSpecialStatus && (
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-sm mb-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-8">
              Order Progress
            </h2>

            <div className="flex items-start justify-between relative">
              {/* Progress line */}
              <div className="absolute top-5 left-[12%] right-[12%] h-1 bg-slate-200" />

              <div
                className="absolute top-5 left-[12%] h-1 bg-cyan-500 transition-all duration-500"
                style={{
                  width:
                    currentStage >= 0
                      ? `${(Math.max(currentStage, 0) / (orderStages.length - 1)) * 76}%`
                      : "0%",
                }}
              />

              {orderStages.map((stage, index) => {
                const completed = index <= currentStage;
                const active = index === currentStage;

                return (
                  <div
                    key={stage}
                    className="relative z-10 flex flex-col items-center w-1/4 text-center"
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition ${
                        completed
                          ? "bg-cyan-600 border-cyan-600 text-white"
                          : "bg-white border-slate-300 text-slate-400"
                      }`}
                    >
                      <Icon
                        icon={
                          completed
                            ? "solar:check-circle-bold"
                            : "solar:circle-linear"
                        }
                        className="text-xl"
                      />
                    </div>

                    <p
                      className={`text-xs sm:text-sm mt-3 ${
                        active
                          ? "text-cyan-700 font-semibold"
                          : completed
                            ? "text-slate-700 font-medium"
                            : "text-slate-400"
                      }`}
                    >
                      {stage}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Cancelled / Returned notice */}
        {isSpecialStatus && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm mb-8">
            <div className="flex items-start gap-3">
              <Icon
                icon={
                  isCancelled
                    ? "solar:close-circle-bold"
                    : "solar:restart-bold"
                }
                className={`text-3xl ${
                  isCancelled ? "text-red-500" : "text-slate-500"
                }`}
              />

              <div>
                <h2 className="font-semibold text-slate-900">
                  {isCancelled ? "Order Cancelled" : "Order Returned"}
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  {isCancelled
                    ? "This order has been cancelled."
                    : "This order has been marked as returned."}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Main content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Order items */}
          <section className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                Items in Your Order
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                {order.items.length} item(s) in this order
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {order.items.map((item) => (
                <div
                  key={item._id}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row gap-4"
                >
                  {/* Product image */}
                  <div className="w-28 h-28 shrink-0 bg-slate-100 rounded-xl overflow-hidden flex items-center justify-center">
                    {item.product.images?.[0] ? (
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Icon
                        icon="solar:gallery-linear"
                        className="text-slate-400 text-3xl"
                      />
                    )}
                  </div>

                  {/* Product information */}
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-900">
                      {item.product.name}
                    </h3>

                    <p className="text-sm text-slate-500 mt-1">
                      {item.product.category} / {item.product.subCategory}
                    </p>

                    <div className="flex flex-wrap gap-3 text-sm text-slate-600 mt-3">
                      <span className="bg-slate-100 px-3 py-1 rounded-lg">
                        Size: {item.size}
                      </span>

                      <span className="bg-slate-100 px-3 py-1 rounded-lg">
                        Qty: {item.quantity}
                      </span>
                    </div>

                    <div className="flex flex-wrap justify-between items-center gap-2 mt-4">
                      <p className="text-sm text-slate-500">
                        {currency}
                        {formatAmount(item.product.offerPrice)} × {item.quantity}
                      </p>

                      <p className="font-semibold text-slate-900">
                        {currency}
                        {formatAmount(
                          item.product.offerPrice * item.quantity
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right sidebar */}
          <div className="space-y-6">

            {/* Payment and summary */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">
                Payment Summary
              </h2>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="text-slate-900">
                    {currency}
                    {formatAmount(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Tax</span>
                  <span className="text-slate-900">
                    {currency}
                    {formatAmount(tax)}
                  </span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Shipping</span>
                  <span className="text-green-600 font-medium">Free</span>
                </div>

                <div className="border-t border-slate-200 pt-4 flex justify-between gap-3">
                  <span className="font-semibold text-slate-900">
                    Total
                  </span>

                  <span className="font-bold text-lg text-slate-900">
                    {currency}
                    {formatAmount(order.amount)}
                  </span>
                </div>
              </div>

              {/* Payment information */}
              <div className="mt-6 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="flex justify-between items-center gap-3">
                  <div>
                    <p className="text-sm text-slate-500">Payment Method</p>
                    <p className="font-medium text-slate-900 mt-1">
                      {order.paymentType === "COD"
                        ? "Cash on Delivery"
                        : order.paymentType}
                    </p>
                  </div>

                  <Icon
                    icon="solar:wallet-money-linear"
                    className="text-2xl text-slate-500"
                  />
                </div>

                <div className="flex justify-between items-center gap-3 mt-4">
                  <div>
                    <p className="text-sm text-slate-500">Payment Status</p>
                    <p
                      className={`font-medium mt-1 ${
                        order.isPaid ? "text-green-600" : "text-amber-600"
                      }`}
                    >
                      {order.isPaid ? "Paid" : "Payment Pending"}
                    </p>
                  </div>

                  <Icon
                    icon={
                      order.isPaid
                        ? "solar:check-circle-bold"
                        : "solar:clock-circle-linear"
                    }
                    className={`text-2xl ${
                      order.isPaid ? "text-green-500" : "text-amber-500"
                    }`}
                  />
                </div>
              </div>
            </section>

            {/* Delivery address */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Icon
                  icon="solar:map-point-linear"
                  className="text-cyan-600 text-xl"
                />

                <h2 className="text-lg font-semibold text-slate-900">
                  Delivery Address
                </h2>
              </div>

              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p className="font-semibold text-slate-900">
                  {order.address.completeName}
                </p>

                <p>{order.address.streetAddress}</p>

                <p>
                  {order.address.city}, {order.address.state}
                </p>

                <p>
                  {order.address.country}
                  {order.address.zipcode
                      ? ` - ${order.address.zipcode}`
                      : ""}
                </p>

                <p className="pt-2">
                  <Icon
                    icon="solar:phone-linear"
                    className="inline text-base mr-1"
                  />
                  {order.address.phone}
                </p>
              </div>
            </section>
          </div>
        </div>

        {/* Bottom navigation */}
        <div className="flex flex-wrap justify-center gap-4 mt-10">
          <button
            onClick={() => router.push("/my-orders")}
            className="flex items-center gap-2 border border-slate-300 text-slate-700 px-6 py-3 rounded-xl hover:bg-slate-100 transition"
          >
            <Icon icon="solar:arrow-left-linear" />
            My Orders
          </button>

          <button
            onClick={() => router.push("/collections")}
            className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl hover:bg-slate-700 transition"
          >
            Continue Shopping
            <Icon icon="solar:arrow-right-linear" />
          </button>
        </div>
      </div>
    </main>
  );
}