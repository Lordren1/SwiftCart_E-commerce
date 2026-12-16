import dbConnection from "@/config/mongodb";
import User from "@/models/User";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";


// GET/api/user/profile | Private
// Fetch authenticated user's full profile information from the MongoDB 
export async function GET() {
  try {
    const {userId} = await auth();

    if (!userId) {
      return NextResponse.json({success: false, message: 'Unauthorized access'}, {status: 401})
    }
    await dbConnection();

    const user = await User.findById(userId).lean();

    if (!user) {
      return NextResponse.json({success: false, message: 'User not found'}, {status: 404});
    }

    return NextResponse.json({success: true, user}, {status: 200});

  }catch (error) {
    // Preserve Next.js internal control-flow signals
    unstable_rethrow(error);

    console.error('GET /api/user/profile error:', error);
    
    return NextResponse.json({success: false, message: 'Something went wrong while fetching the user profile'}, {status: 500});
  }
}