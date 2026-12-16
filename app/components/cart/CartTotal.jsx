"use client";


import { useAppContext } from "@/context/AppContext";
import axios from "axios";
import { useAuth } from "@clerk/nextjs";
import toast from "react-hot-toast";
import { useEffect, useState } from "react";

export default function CartTotal() {
  const {
  router,
  currency,
  getCartAmount,
  setCartItems,
  user,
  products,
  cartItems,
} = useAppContext();

  const { getToken } = useAuth();
  const [showAddress, setShowAddress] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [userAddresses, setUserAddresses] = useState([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [paymentType, setPaymentType] = useState("COD");

  const hasOutOfStockItems = Object.entries(cartItems).some(
    ([productId, sizeMap]) => {
      const product = products.find((item) => item._id === productId);

      if (!product || product.inStock === false) {
        return Object.values(sizeMap).some((quantity) => quantity > 0);
      }

      return false;
    }
  )

  const fetchUserAddresses = async () => {
    try {
      setAddressLoading(true);

      const token = await getToken();

      const { data } = await axios.get("/api/address", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (data.success) {
        setUserAddresses(data.addresses);

        if (data.addresses.length > 0) {
          setSelectedAddress(data.addresses[0]);
        } else {
          setSelectedAddress(null);
        }
      } else {
        toast.error(data.message || "Unable to retrieve addresses.");
      }

    } catch (error) {
      console.error("Fetch address error:", error);

      toast.error(error.response?.data?.message || "Failed to retrieve saved addresses.");
    } finally {
      setAddressLoading(false);
    }
    /* setUserAddresses(addressDummyData);

    if (addressDummyData.length > 0) {
      setSelectedAddress(addressDummyData[0]);
    } */
  };

  const handlePlaceOrder = async () => {
    // Confirm the customer is logged in.
    if (!user) {
      toast.error("Please sign in to place an order.");
      return;
    }

    // Confirm a deliver address has been selected.
    if (!selectedAddress) {
      toast.error("Please select a delivery address.");
      return;
    }

    // PRevent checkout with an empty cart.
    if (Object.keys(cartItems).length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    // Prevent checkout if products are unavailable.
    if (hasOutOfStockItems) {
      toast.error("Please resolve stock issues before checkout.");
      return;
    }

    // Stripe is not yet implemented.
    if (paymentType !== "COD") {
      toast.error("online payment is not available yet.");
      return;
    }

    try {
      setOrderLoading(true);

      // Get the Clerk authentication token.
      const token = await getToken();

      // Send checkout information to the backend.
      const { data } = await axios.post(
        "/api/order/create",
        {
          addressId: selectedAddress._id,
          paymentType,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Handle successful order creation.
      if (data.success) {
        setCartItems({});

        toast.success(data.message || "Order placed successfully!");

        console.log("Create Order ID:", data.orderId);
        console.log("Order Amount:", data.amount);

        router.push("/collections");
      } else {
        toast.error(data.message || "Unable to place your order.");
      }

    } catch (error) {
      console.error("Place order error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message || 
          "Something went wrong while placing yor order."
      );
      
    } finally {
      setOrderLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserAddresses();
    }
  }, [user]);

  return (
    <>
      <div className="w-full lg:w-[350px] bg-white border border-slate-500 rounded-3xl p-6 md:p-8 space-y-6 flex-shrink-0 text-slate-300 ">
        <h2 className="text-xl md:text-xl font-medium text-slate-500 tracking-tight">
          Order Summary
        </h2>
        <div className="h-px bg-slate-500" />

        <div className="space-y-4 mb-6">
          {/* Delivery Address Selector Card */}
          <div className="space-y-1">
            <p className="text-sm font-medium uppercase tracking-wider text-slate-500">
              Delivery Address
            </p>
            <div className="relative flex justify-between text-slate-500 items-start pt-1 gap-2">
              {addressLoading ? (
                <p className="text-gray-500 text-sm">
                  Loading addesses...
                </p>
              ) : selectedAddress ? (

                <div className="text-slate-300 text-sm font-medium leading-relaxed">
                  {/* <p>{selectedAddress.completeName}</p>
                  <p>{selectedAddress.phone}</p> */}
                  <p>
                  {selectedAddress.streetAddress}, {selectedAddress.city},{" "}
                  {selectedAddress.state}, {selectedAddress.country}
                  </p>
                </div>
              ) : (
                <p className="text-gray-500 text-sm font-mediun">
                  
                  No address found
                </p>
              )}

              <button
                onClick={() => setShowAddress(!showAddress)}
                className="text-cyan-400 text-xs hover:underline ml-1 cursor-pointer flex-shrink-0"
              >
                Change
              </button>

              {/* Dropdown Option Drawer Panel Overlay */}
              {showAddress && (
                <div className="absolute top-full left-0 mt-2 py-1 bg-slate-600 border-slate-500 rounded-xl overflow-hidden shadow-2xl z-30 text-sm w-full">
                  {userAddresses.map((address) => (
                    <p
                      key={address._id}
                      onClick={() => {
                        setSelectedAddress(address);
                        setShowAddress(false);
                      }}
                      className="text-slate-300 text-xs font-medium p-3 hover:bg-slate-800 transition cursor-pointer border-slate-600 last:border-0"
                    >
                      📍 {address.streetAddress}, {address.city},{" "}
                      {address.state}, {address.country}
                    </p>
                  ))}

                  <p
                    onClick={() => {
                      router.push("/add-address");
                      setShowAddress(false);
                    }}
                    className="text-cyan-400 font-bold text-center cursor-pointer p-3 border-t border-slate-800  hover:bg-cyan-400/5 transition text-xs hover:text-gray"
                  >
                    Add address
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Promo Codes Input Block */}
          <div className="space-y-1.5">
            <p className="text-sm font-medium uppercase tracking-tight text-slate-500 mt-3">
              Promo code
            </p>
            <input
              type="text"
              placeholder="Enter Promo Code..."
              className="w-full bg-slate-400 text-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-cyan-500 transition-colors placeholder:text-slate-600"
            />
          </div>

          <p className="text-sm font-medium uppercase tracking-tight text-slate-500 mt-3">
            Payment Method
          </p>

          <select
            value={paymentType}
            onChange={(e) => setPaymentType(e.target.value)}
            className="w-full bg-slate-400 border border-slate-300 tex-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-cyan-500 transition-color"
          >
            <option value="COD">Cash on Delivery</option>
            <option value="Stripe">Online Payment</option>
          </select>
        </div>

        <div className=" h-px bg-slate-500" />

        {/* Pricing Spreadsheet Cost Breakdown Rows */}
        <div className="text-sm text-slate-500 space-y-2">
          <p className="flex justify-between">
            <span>Price</span>
            <span className="font-semibold text-slate-400">
              {currency}
              {getCartAmount()}
            </span>
          </p>
          <p className="flex justify-between">
            <span>Shipping Fee</span>
            <span className="font-bold text-green-600">Free</span>
          </p>
          <p className="flex justify-between">
            <span>Tax (2%)</span>
            <span className="font-semibold text-slate-400">
              {currency}
              {(getCartAmount() * 0.02).toFixed(2)}
            </span>
          </p>
          <div className="h-px bg-slate-500 my-1" />
          <p className="flex justify-between text-lg font-extrabold text-slate-400 pt-1">
            <span>Total Amount:</span>
            <span className="text-lg text-cyan-400">
              {currency}
              {(getCartAmount() + getCartAmount() * 0.02).toFixed(2)}
            </span>
          </p>
        </div>

        {hasOutOfStockItems && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-600">
            Your cart contains out-of-stock products. Please reduce their
            quantities or remove them before placing your order.
          </p>
        )}

        {/* Checkout Submit Form Trigger Button */}
        <button 
          type="button"
          onClick={handlePlaceOrder}
          disabled={hasOutOfStockItems || orderLoading || !selectedAddress}
          className="w-full bg-brand-gradient hover:scale-[1.01] hover:brightness-110 text-slate-950 py-3.5 rounded-xl font-bold shadow-lg transition-all duration-300 transform cursor-pointer text-sm tracking-wide uppercase mt-6"
        >
         {hasOutOfStockItems 
            ? "Resolve Stock Issues" 
            : orderLoading
              ? " Placing Order..."
              : "Place Order"
          }
        </button>
      </div>
    </>
  );
}
