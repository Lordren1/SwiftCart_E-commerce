import dbConnection from "@/config/mongodb";
import Address from "@/models/Address";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { connection, NextResponse } from "next/server";



export async function POST(req) {
  await connection();

  try {
    // Authenticate the customer.
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    // Conect to MongoDB.
    await dbConnection();

    // Receive checkout information.
    const body = await req.json();
    const { addressId, paymentType } = body;

    // Validate payment method.
    // Stripe will be implemented separately.
    if (paymentType !== "COD") {
      return NextResponse.json(
        { success: false, message: "Only Cash on Delivery is currently available." },
        { status: 400 }
      );
    }

    // Validate the address ID.
    if (!mongoose.isValidObjectId(addressId)) {
      return NextResponse.json(
        { success: false, message: "Invalid delivery address." },
        { status: 400 }
      );
    }

    // Confirm that the address belongs to this customer.
    const address = await Address.findOne({
      _id: addressId,
      userId,
    }).lean();

    if (!address) {
      return NextResponse.json(
        { success: false, message: "Delivery address not found." },
        { status: 404 }
      );
    }

    // Retrieve the customer's saved cart.
    const customer = await User.findById(userId).lean();

    if (!customer) {
      return NextResponse.json(
        { success: false, message: " Customer account not found." },
        { status: 404 }
      );
    }

    const cartItems = customer.cartItems || {};

    if (
      typeof cartItems !== "object" ||
      Array.isArray(cartItems) || 
      Object.keys(cartItems).length === 0 
    ) {
      return NextResponse.json(
        { success: false, message: "Your cart is empty." },
        { status: 400 }
      );
    }

    // VAlidate product IDs and retrieve products from MongDB.
    const productIds = Object.keys(cartItems);

    if (!productIds.every((id) => mongoose.isValidObjectId(id))) {
      return NextResponse.json(
        { success: false, message: "Invalid product in cart." },
        { status: 400 }
      );
    }

    const products = await Product.find({
      _id: { $in: productIds },
    }).lean();

    const productMap = new Map(
      products.map((product) => [product._id.toString(), product])
    );


    // Validate cart products, sizes, and quantities.
    const orderItems = [];
    let subtotal = 0

    for (const [productId, sizeMap] of Object.entries(cartItems)) {
      const product = productMap.get(productId);

      if (!product) {
        return NextResponse.json(
          {
            success: false,
            message: "A product in your cart no longer exists.",
          },
          { status: 400 }
        );
      }

      if (product.inStock === false) {
        return NextResponse.json(
          { success: false, message: `${product.name} is currently out of stock.`},
          { status: 400 }
        );
      }

      if (
        !sizeMap ||
        typeof sizeMap !== "object" || 
        Array.isArray(sizeMap) ||
        Object.keys(sizeMap).length === 0
      ) {
        return NextResponse.json(
          { success: false, message: "Invalide cart size information." },
          { status: 400 }
        );
      }

      for (const [size, quantity] of Object.entries(sizeMap)) {
        // Validate the selected size.
        if (!product.sizes.includes(size)) {
          return NextResponse.json(
            { success: false, message: `Inavlid size selected for ${product.name}.`},
            { status: 400 }
          );
        }

        // Validate the quantity.
        if (!Number.isSafeInteger(quantity) || quantity < 1) {
          return NextResponse.json(
            { success: false, message: " Invalid product quantity." },
            { status: 400 }
          );
        }

        // Use the product price stored in MongoDB.
        const itemPrice = product.offerPrice;
        subtotal += itemPrice * quantity;

        // Create a product snapshot for the order.
        orderItems.push({
          product: {
            _id: product._id.toString(),
            name: product.name,
            category: product.category,
            subCategory: product.subCategory,
            price: product.price,
            offerPrice: product.offerPrice,
            images: product.images,
          },
          quantity,
          size,
        });
      }

    }

    // Calculate tax and final amount.
    const tax = Number((subtotal * 0.02).toFixed(2));
    const amount = Number((subtotal + tax).toFixed(2));

    // Create the order.
    const order = await Order.create({
      userId,
      items: orderItems,
      amount,
      address: {
        completeName: address.completeName,
        phone: address.phone,
        zipcode: address.zipcode,
        city: address.city,
        state: address.state,
        country: address.country,
        streetAddress: address.streetAddress,
      },
      paymentType: "COD",
      isPaid: false,
    });

    // Clear the customer's cart after successful order creation.
    await User.findByIdAndUpdate(userId, {
      $set: {
        cartItems: {},
      },
    });

    // Return success.

    return NextResponse.json(
      { 
        success: true, 
        message: "Order placed successfuly.",
        orderId: order._id,
        amount: order.amount,
      },
      { status: 201 }
      
    );

  } catch (error) {
    console.eeror("Order creation error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to place your order."},
      { status: 500 }
    );
  }
}