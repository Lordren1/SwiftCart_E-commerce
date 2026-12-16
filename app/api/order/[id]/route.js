import dbConnection from "@/config/mongodb";
import Order from "@/models/Order";
import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { connection, NextResponse } from "next/server";




export async function GET(req, { params }) {
  await connection();

  try {
    // Authenticate the user
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    // Connect to MongoDB
    await dbConnection();

    // Get the order ID from the URL
    const { id } = await params;

    // Validate the order ID
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID."},
        { status: 400 }
      );
    }

    // Find the order belonging to this user
    const order = await Order.findOne({
      _id: id,
      userId,
    }).lean();

    // If the order doesn't exist or doesn't belong to the user
    if (!order) {
      return NextResponse.json(
        { success: false, message: "Order not found."},
        { status: 404 }
      );
    }

    // Return the order
    return NextResponse.json(
      { success: true, order },
      { status: 200 }
    );

  } catch (error) {
    console.error("Fetch order details error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrive order details." },
      { status: 500 }
    );
    
  }

}