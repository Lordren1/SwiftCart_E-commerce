
"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import axios from "axios";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import toast from "react-hot-toast";

const AppContext = createContext(null);

export const useAppContext = () => {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useAppContext must be used within an AppContextProvider");
  }

  return context;
};

export default function AppContextProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [isSeller, setIsSeller] = useState(false);
  const [cartItems, setCartItems] = useState({});
  const [cartLoading, setCartLoading] = useState(true);

  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();

  const router = useRouter();
  const currency = process.env.NEXT_PUBLIC_CURRENCY || "$";

  // Fetch actual products from MongoDB through the API.
  const getProducts = useCallback(async () => {
    try {
      setProductsLoading(true);

      const { data } = await axios.get("/api/products");

      if (data.success) {
        setProducts(data.products || []);
      } else {
        throw new Error(data.message || "Unable to fetch products.");
      }
    } catch (error) {
      console.error("Product fetching error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to load products."
      );
    } finally {
      setProductsLoading(false);
    }
  }, []);

  // Fetch the authenticated user's profile from the database.
  const fetchUser = useCallback(async () => {
    try {
      const token = await getToken();

      const { data } = await axios.get("/api/user/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (data.success) {
        const currentUser = data.user;

        setUserData(currentUser);
        setCartItems(currentUser.cartItems || {});

        setIsSeller(
          currentUser.role === "admin" ||
            (currentUser.role === "seller" )
        );
      } else {
        throw new Error(data.message || "Failed to fetch user profile.");
      }
    } catch (error) {
      console.error("User profile error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch user profile."
      );
    }
  }, [getToken]);

  // Add a product variant to the cart.
  const addToCart = async (itemId, size, quantity = 1) => {
    if (!user) {
      toast.error("Please sign in to add products to your cart.");
      return;
    }

    const updatedCart = structuredClone(cartItems);

    if (!updatedCart[itemId]) {
      updatedCart[itemId] = {};
    }

    updatedCart[itemId][size] = 
      (updatedCart[itemId][size] || 0) + quantity;

    setCartItems(updatedCart);

    await saveCart(updatedCart);

    /* setCartItems((prevCartItems) => {
      const cartData = structuredClone(prevCartItems);

      if (!cartData[itemId]) {
        cartData[itemId] = {};
      }

      cartData[itemId][size] =
        (cartData[itemId][size] || 0) + quantity;

      return cartData;
    }); */
  };

  // Save the customer's cart to MongoDB.
  const saveCart = useCallback(
    async (updatedCart) => {
      if (!user) return false;

      try {
        const token = await getToken();

        const { data } = await axios.post(
          "/api/cart/update",
          { cartItems: updatedCart },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!data.success) {
          throw new Error(data.message || "Unable to save cart.");
        }

        return true;
      } catch (error) {
        console.error("Cart saving error:", error);

        toast.error(
          error.response?.data?.message ||
            error.message ||
            "Failed to save your cart."
        );

        return false;
      }
    },
    [user, getToken]
  );

  // Calculate the total quantity of items in the cart.
  const getCartCount = () => {
    let totalCount = 0;

    for (const itemId in cartItems) {
      for (const size in cartItems[itemId]) {
        totalCount += cartItems[itemId][size];
      }
    }

    return totalCount;
  };

  // Update or remove a specific product size from the cart.
  const updateCartQuantity = async (itemId, size, quantity) => {

    if (!user) return;

    const updatedCart = structuredClone(cartItems);
    
    if (updatedCart[itemId]) {
      if (quantity <= 0) {
        delete updatedCart[itemId][size];

        if (Object.keys(updatedCart[itemId]).length === 0) {
          delete updatedCart[itemId];
        }
      } else {
        updatedCart[itemId][size] = quantity;
      }
    }

      setCartItems(updatedCart);

      await saveCart(updatedCart);
    
  };

  // Calculate the cart amount using current product prices.
  const getCartAmount = () => {
    let totalAmount = 0;

    for (const itemId in cartItems) {
      const itemInfo = products.find(
        (product) => product._id === itemId
      );

      if (itemInfo) {
        for (const size in cartItems[itemId]) {
          const quantity = cartItems[itemId][size];

          if (quantity > 0) {
            totalAmount += itemInfo.offerPrice * quantity;
          }
        }
      }
    }

    return Number(totalAmount.toFixed(2));
  };

  // Update a product in the local context state.
  const updateProduct = (productId, updatedProduct) => {
    setProducts((prevProducts) =>
      prevProducts.map((product) =>
        product._id === productId
          ? { ...product, ...updatedProduct, _id: product._id }
          : product
      )
    );
  };

  // Delete a product from MongoDB, then update local state.
  const deleteProduct = async (productId) => {
    try {
      const { data } = await axios.delete(
        `/api/products/${productId}`
      );

      if (!data.success) {
        throw new Error(data.message || "Unable to delete product.");
      }

      setProducts((prevProducts) =>
        prevProducts.filter((product) => product._id !== productId)
      );

      toast.success("Product deleted successfully.");
      return true;
    } catch (error) {
      console.error("Product deletion error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to delete product."
      );

      return false;
    }
  };

  // Load products independently of authentication.
  useEffect(() => {
    getProducts();
  }, [getProducts]);

  // Load the user profile when Clerk finishes loading the user.
  useEffect(() => {
    if (!isLoaded) return;

    if (user) {
      setCartLoading(true);

      fetchUser().finally(() => {
        setCartLoading(false);
      });
    } else {
      setUserData(null);
      setIsSeller(false);
      setCartItems({});
      setCartLoading(false);
    }
  }, [isLoaded, user?.id, fetchUser]);

  const value = {
    products,
    setProducts,
    productsLoading,
    getProducts,
    updateProduct,
    deleteProduct,

    userData,
    isSeller,
    setIsSeller,

    currency,
    router,

    cartItems,
    setCartItems,
    addToCart,
    saveCart,
    cartLoading,
    getCartCount,
    updateCartQuantity,
    getCartAmount,

    user,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}
