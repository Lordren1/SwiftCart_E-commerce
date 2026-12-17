"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useAppContext } from "@/context/AppContext";
import axios from "axios";
import toast from "react-hot-toast";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { useRouter } from "next/navigation";

export default function OrdersListContent() {
  const { getToken } = useAuth();
  const { currency } = useAppContext();
  const router = useRouter();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);

      const token = await getToken();

      const { data } = await axios.get("/api/order/list", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (data.success) {
        setOrders(data.orders || []);
      } else {
        throw new Error(data.message || "Unable to fetch orders.");
      }
    } catch (error) {
      console.error("Fetch orders error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to load orders."
      );
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Format date
  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Format amount
  const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  // Status Styling
  const getStatusStyle = (status) => {
    switch ( status?.toLowerCase()) {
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

  // Navigate to order details
  const viewOrder = (orderId) => {
    router.push(`/my-orders/${orderId}`);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 sm:px-6 lg:px-12 py-12">
      <div className="max-w-6xl mx-auto">

        {/* Page Header */}
        <div className="mb-10">
          <p className="text-cyan-600 text-sm font-semibold uppercase tracking-[0.2em] mb-2">
            Your Account
          </p>

          <h1 className="text-3xl md:text-4xl font-bold text-slate-900">
            My Orders
          </h1>

          <p className="text-slate-500 mt-2">
            View and keep track of your purchases.
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24">
            <Icon
              icon="line-md:loading-loop"
              className="text-cyan-500 text-4xl"
            />

            <p className="text-slate-500 mt-4">
              Loading your orders...
            </p>
          </div>
        )}

        {/* Empty Orders State */}
        {!loading && orders.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl px-6 py-16 text-center shadow-sm">
            <Icon
              icon="solar:bag-smile-linear"
              className="text-6xl text-slate-300 mx-auto"
            />

            <h2 className="text-xl font-semibold text-slate-800 mt-5">
              No orders yet
            </h2>

            <p className="text-slate-500 mt-2">
              Looks like you haven't made a purchase yet.
            </p>

            <Link
              href="/collections"
              className="inline-flex items-center gap-2 mt-6 bg-slate-900 text-white px-6 py-3 rounded-xl hover:bg-slate-700 transition"
            >
              Explore Products
              <Icon icon="solar:arrow-right-linear" />
            </Link>
          </div>
        )}

        {/* Orders List */}
        {!loading && orders.length > 0 && (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order._id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm"
              >
                {/* Order header */}
                <div className="p-5 sm:p-6 border-b border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                    <div className="space-y-2">
                      <p className="text-xs text-slate-400 uppercase tracking-wider">
                        Order ID
                      </p>

                      <p className="text-sm font-semibold text-slate-800 break-all">
                        {order._id}
                      </p>

                      <p className="text-sm text-slate-500">
                        Placed on {formatDate(order.createdAt || order.date)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold ${getStatusStyle(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>

                      <span className="text-sm font-medium text-slate-700">
                        {order.paymentType === "COD"
                          ? "Cash on Delivery"
                          : order.paymentType}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Order items */}
                <div className="p-5 sm:p-6">
                  <div className="space-y-5">
                    {order.items.map((item) => (
                      <div
                        key={item._id}
                        className="flex flex-col sm:flex-row gap-4"
                      >
                        {/* Product image */}
                        <div className="w-20 h-20 shrink-0 bg-slate-100 rounded-xl overflow-hidden flex items-center justify-center">
                          {item.product.images?.[0] ? (
                            <img
                              src={item.product.images[0]}
                              alt={item.product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Icon
                              icon="solar:gallery-linear"
                              className="text-slate-400 text-2xl"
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

                          <div className="flex flex-wrap gap-3 text-sm text-slate-600 mt-2">
                            <span>Size: {item.size}</span>
                            <span>Qty: {item.quantity}</span>
                          </div>

                          <p className="text-sm font-semibold text-slate-800 mt-2">
                            {currency}
                            {formatAmount(
                              item.product.offerPrice * item.quantity
                            )}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order footer */}
                <div className="bg-slate-50 border-t border-slate-200 p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">

                    <div>
                      <p className="text-sm text-slate-500">
                        Total Amount
                      </p>

                      <p className="text-xl font-bold text-slate-900 mt-1">
                        {currency}
                        {formatAmount(order.amount)}
                      </p>

                      <p className="text-xs text-slate-500 mt-1">
                        Payment: {order.isPaid ? "Paid" : "Pending"}
                      </p>
                    </div>

                    {/* View order button */}
                    <button
                      onClick={() => viewOrder(order._id)}
                      className="inline-flex items-center justify-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl hover:bg-slate-700 transition"
                    >
                      View Order
                      <Icon icon="solar:arrow-right-linear" className="text-lg" />
                    </button>

                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Continue Shopping */}
        {!loading && orders.length > 0 && (
          <div className="flex justify-center mt-10">
            <Link
              href="/collections"
              className="inline-flex items-center gap-2 border border-slate-300 text-slate-700 px-6 py-3 rounded-xl hover:bg-slate-100 transition"
            >
              <Icon icon="solar:arrow-left-linear" />
              Continue Shopping
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
