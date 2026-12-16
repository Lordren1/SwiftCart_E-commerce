import dbConnection from "@/config/mongodb";
import Order from "@/models/Order";
import { auth } from "@clerk/nextjs/server";
import { connection, NextResponse } from "next/server";



export async function GET() {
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

    await dbConnection();

    // Retrieve only the authenticated user's orders.
    const orders = await Order.find({ userId })
      .sort({ createdAt: -1})
      .lean();

    // Return the orders.
    return NextResponse.json(
      { success: true, orders},
      { status: 200 }
    );

  } catch (error) {
    console.error("Fetch customer orders error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve your orders." },
      { status: 500 }
    );
  }
}