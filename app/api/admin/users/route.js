
import { getCurrentUser } from "@/config/auth";
import dbConnection from "@/config/mongodb";
import User from "@/models/User";
import { NextResponse } from "next/server";
import { connection } from "next/server";



export async function GET(request) {
  
  // Ensure this operation runs during an actual request, not during prerendering.
  await connection();
  try {

    // Verify that the requester is an Administrator.
    const admin = await getCurrentUser();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Authentication required."},
        { status: 401 }
      );
    }

    if (admin.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    await dbConnection();

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() || "";
    const role = searchParams.get("role") || "";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(searchParams.get("limit")) || 10)
    );

    const filter = {};

    // Filter by role when a valid role is supplied.
    if (["customer", "seller", "admin"].includes(role)) {
      filter.role = role;
    }

    // Search by name or email.
    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const searchRegex = new RegExp(escapedSearch, "i");

      filter.$or = [
        { name: searchRegex },
        { email: searchRegex },
      ];
    }

    const totalUsers = await User.countDocuments(filter);

    const users = await User.find(filter)
      .select("_id name email imageUrl role createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return NextResponse.json({
      success: true,
      users,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        totalUsers,
        limit,
      },
    });

  } catch (error) {
    console.error("Admin users GET error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve users." },
      { status: 500 }
    );
  }
}