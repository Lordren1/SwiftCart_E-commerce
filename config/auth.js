import "server-only";

import { auth } from "@clerk/nextjs/server";
import dbConnection from "./mongodb";
import User from "@/models/User";
import { redirect } from "next/navigation";



// Get the currently authenticated user from MongoDB
export async function getCurrentUser() {
  const { userId } = await auth();

  if (!userId) {
    return null;
  }

  await dbConnection();

  const user = await User.findById(userId).lean();

  return user;

}

// Require an authenticated user
export async function requireUser() {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/");
  }

  return user;
}

// Require seller or admin privileges
export async function requireSeller() {
  const user = await requireUser();

  if (!["seller", "admin"].includes(user.role)) {
    redirect("/collections");
  }

  return user;
}


// Require admin privileges exclusively
export async function requireAdmin() {
const user = await requireUser();

if (user.role !== "admin") {
if (user.role === "seller") {
redirect("/seller");
}

redirect("/collections");

}

return user;
}