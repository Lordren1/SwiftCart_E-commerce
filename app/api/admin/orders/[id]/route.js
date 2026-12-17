import dbConnection from "@/config/mongodb";
import Order from "@/models/Order";
import User from "@/models/User";
import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { connection, NextResponse } from "next/server";




const allowedStatuses = [
  "Order Placed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Returned",
];

export async function PATCH(request, { params }) {
  await connection();

  try {
    // Authenticate the administrator
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Authentication required."},
        { status: 401 }
      );
    }

    // Connect to MongoDB
    await dbConnection();

    // Verify administrator role
    const user = await User.findById(userId).select("role").lean();

    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "You are not authorized to update orders."},
        { status: 403 }
      );
    }

    // Retrieve order ID from URL
    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID" },
        { status: 400 }
      );
    }

    // Get the requested status
    const body = await request.json();
    const { status } = body;

    if (
      typeof status !== "string" || 
      !allowedStatuses.includes(status)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid order status." },
        { status: 400 }
      );
    }

    // Find the order
    const existingOrder = await Order.findById(id);

    if (!existingOrder) {
      return NextResponse.json(
        { success: false, message: "Order not found." },
        { status: 404 }
      );
    }

    // Update order status
    existingOrder.status = status;
    await existingOrder.save();

    // REturn update order
    return NextResponse.json(
      { 
        success: true,
        message: "Order status updated successfully.",
        order: existingOrder.toObject(),
      },
      { status: 200 }
    );
  }catch (error) {
    console.error("Update order stats error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update order status."},
      { status: 500 }
    );
    
  }
}