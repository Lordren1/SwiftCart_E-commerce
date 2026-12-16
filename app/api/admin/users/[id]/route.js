import { getCurrentUser } from "@/config/auth";
import dbConnection from "@/config/mongodb";
import User from "@/models/User";
import { NextResponse } from "next/server";



const allowedRoles = ["customer", "seller", "admin"];

export async function PATCH(request, { params }) {
  try {
    // verify administrator identity.
    const admin = await getCurrentUser();

    if (!admin) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 },
      );
    }

    if (admin.role !== "admin") {
      return NextResponse.json(
        { sccess: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    await dbConnection();

    // Nextjs 16 route params are asynchronous.
    const { id } = await params;

    const body = await request.json();
    const { role } = body;

    // Validate the requested role.
    if (!allowedRoles.includes(role)) {
      return NextResponse.json(
        { success: false, message: "Invalid user role." },
        { status: 400 }
      );
    }

    // Find the target user.
    const targetUser = await User.findById(id);

    if (!targetUser) {
      return NextResponse.json(
        { success: false, message: "User not found." },
        { status: 404 }
      );
    }

    // Prevent an administrator from removing their own admin access.
    if (
      String(admin._id) === String(targetUser._id) &&
      role !== 'admin'
    ) {
      return NextResponse.json(
        {success: false, message: "You cannot remove your own administartor role."},
        { status: 400 }
      );
    }

    // Prevent demotion of the last administrator.
    if (targetUser.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({
        role: "admin",
      });

      if (adminCount <= 1) {
        return NextResponse.json(
          { success: false, message: "You cannot demote the last adminitration."},
          { status: 400 }
        );
      }
    }

    // Update the user's role.
    targetUser.role = role;
    await targetUser.save();

    return NextResponse.json({
      success: true, 
      message: "User role updated successfully.",
      user: {
        _id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        imageUrl: targetUser.imageUrl,
        role: targetUser.role,
        createdAt: targetUser.createdAt,
      },
    });
  } catch (error) {
    console.error("Admin user PATCH error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update user role." },
      { status: 500 }
    );
  }
}