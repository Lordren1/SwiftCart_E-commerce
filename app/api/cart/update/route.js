
import { auth } from "@clerk/nextjs/server";
import { connection, NextResponse } from "next/server";
import mongoose from "mongoose";

import dbConnection from "@/config/mongodb";
import User from "@/models/User";

export async function POST(request) {
  await connection();

  try {
    // 1. Confirm that the customer is authenticated.
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 }
      );
    }

    // 2. Connect to MongoDB.
    await dbConnection();

    // 3. Receive the updated cart from the frontend.
    const { cartItems } = await request.json();

    // 4. Validate the cart structure.
    if (
      !cartItems ||
      typeof cartItems !== "object" ||
      Array.isArray(cartItems)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid cart data.",
        },
        { status: 400 }
      );
    }

    // 5. Validate each product and its size quantities.
    const sanitizedCart = {};

    for (const [productId, sizes] of Object.entries(cartItems)) {
      if (
        !mongoose.isValidObjectId(productId) ||
        !sizes ||
        typeof sizes !== "object" ||
        Array.isArray(sizes)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid product or size information.",
          },
          { status: 400 }
        );
      }

      const validSizes = {};

      for (const [size, quantity] of Object.entries(sizes)) {
        if (
          !size.trim() ||
          !Number.isSafeInteger(quantity) ||
          quantity < 1
        ) {
          return NextResponse.json(
            {
              success: false,
              message: "Invalid cart quantity.",
            },
            { status: 400 }
          );
        }

        validSizes[size] = quantity;
      }

      if (Object.keys(validSizes).length > 0) {
        sanitizedCart[productId] = validSizes;
      }
    }

    // 6. Save the cart to the authenticated customer's document.
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          cartItems: sanitizedCart,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedUser) {
      return NextResponse.json(
        {
          success: false,
          message: "Customer account not found.",
        },
        { status: 404 }
      );
    }

    // 7. Return a successful response.
    return NextResponse.json({
      success: true,
      message: "Cart saved successfully.",
      cartItems: updatedUser.cartItems,
    });
  } catch (error) {
    console.error("Cart update error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update cart.",
      },
      { status: 500 }
    );
  }
}
