"use client";

/* import { useAppContext } from "@/context/AppContext"; */
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { useAppContext } from "@/context/AppContext";
import axios from "axios";
import toast from "react-hot-toast";
import Link from "next/link";
import { Icon } from "@iconify/react";

export default function OrdersListContent() {
  const { getToken } = useAuth();
  const { currency } = useAppContext();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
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
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };
const formatAmount = (amount) => Number(amount || 0).toFixed(2);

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
                {/* Order Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-100/70 border-b border-slate-200 px-5 sm:px-7 py-5">
                  <div className="flex flex-wrap gap-x-8 gap-y-3">
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider">
                        Order Date
                      </p>

                      <p className="font-semibold text-slate-800 mt-1">
                        {formatDate(order.createdAt || order.date)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider">
                        Order ID
                      </p>

                      <p className="font-medium text-slate-700 text-sm mt-1 break-all">
                        {order._id}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider">
                        Payment
                      </p>

                      <p className="font-semibold text-slate-800 mt-1">
                        {order.paymentType === "COD"
                          ? "Cash on Delivery"
                          : order.paymentType}
                      </p>
                    </div>
                  </div>

                  {/* Order Status */}
                  <span
                    className={`inline-flex items-center w-fit px-3 py-1.5 rounded-full text-xs font-semibold ${getStatusStyle(order.status)}`}
                  >
                    {order.status}
                  </span>
                </div>

                {/* Ordered Products */}
                <div className="p-5 sm:p-7 space-y-5">
                  {order.items?.map((item) => (
                    <div
                      key={item._id}
                      className="flex flex-col sm:flex-row gap-4 sm:gap-6"
                    >
                      {/* Product Image */}
                      <div className="w-24 h-28 sm:w-28 sm:h-32 bg-slate-100 rounded-xl overflow-hidden flex-shrink-0">
                        {item.product?.images?.[0] ? (
                          <img
                            src={item.product.images[0]}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Icon
                              icon="solar:gallery-linear"
                              className="text-3xl text-slate-300"
                            />
                          </div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 flex flex-col justify-center">
                        <h3 className="text-slate-800 font-semibold text-base sm:text-lg">
                          {item.product?.name || "Product"}
                        </h3>

                        <p className="text-sm text-slate-500 mt-1">
                          {item.product?.category} / {item.product?.subCategory}
                        </p>

                        <div className="flex flex-wrap gap-3 text-sm text-slate-600 mt-3">
                          <span className="bg-slate-100 px-3 py-1 rounded-lg">
                            Size: {item.size}
                          </span>

                          <span className="bg-slate-100 px-3 py-1 rounded-lg">
                            Qty: {item.quantity}
                          </span>
                        </div>

                        <p className="font-semibold text-slate-800 mt-3">
                          {currency}
                          {formatAmount(item.product?.offerPrice)}{" "}
                          <span className="text-slate-400 font-normal">
                            / item
                          </span>
                        </p>
                      </div>

                      {/* Product Line Total */}
                      <div className="sm:text-right flex sm:flex-col justify-between sm:justify-center items-center sm:items-end">
                        <p className="text-xs text-slate-400 sm:hidden">
                          Item Total
                        </p>

                        <p className="text-slate-900 font-bold text-lg">
                          {currency}
                          {formatAmount(
                            item.product?.offerPrice * item.quantity
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Order Footer */}
                <div className="border-t border-slate-200 px-5 sm:px-7 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  {/* Delivery Address */}
                  <div className="text-sm text-slate-500">
                    <div className="flex items-center gap-2 font-medium text-slate-700 mb-1">
                      <Icon
                        icon="solar:map-point-linear"
                        className="text-cyan-600 text-lg"
                      />
                      Delivery Address
                    </div>

                    <p>
                      {order.address?.streetAddress}, {order.address?.city},{" "}
                      {order.address?.state}, {order.address?.country}
                    </p>
                  </div>

                  {/* Total */}
                  <div className="sm:text-right">
                    <p className="text-sm text-slate-500">
                      Total Amount
                    </p>

                    <p className="text-xl font-bold text-cyan-600">
                      {currency}
                      {formatAmount(order.amount)}
                    </p>

                    <p className="text-xs text-slate-400 mt-1">
                      {order.isPaid ? "Paid" : "Payment pending"}
                    </p>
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
