import dbConnection from "@/config/mongodb";
import Address from "@/models/Address";
import { auth } from "@clerk/nextjs/server";
import { connection, NextResponse } from "next/server";



export async function GET() {
  await connection();

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Authentication required."},
        { status: 401 }
      );
    }

    await dbConnection();

    const addresses = await Address.find({ userId })
      .sort({ _id: -1 })
      .lean();

    return NextResponse.json(
      { success: true, addresses},
      { status: 200 },
    );

  } catch (error) {
    console.error("Fetch addresses error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to retrieve addresses."},
      { status: 500 },
    );
  }
  
}


export async function POST(request) {
  await connection();

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 },
      );
    }

    await dbConnection();

    const body = await request.json();

    const fields = [
      "completeName",
      "phone",
      "zipcode",
      "streetAddress",
      "city",
      "state",
      "country",
    ];

    const addressData = {};

    for (const field of fields) {
      if (
        typeof body[field] !== "string" || 
        !body[field].trim()
      ) {
        return NextResponse.json(
          { success: false, message: `${field} is required.`},
          { status: 400 }
        );
      }

      addressData[field] = body[field].trim();
    }

    const address = await Address.create({
      userId,
      ...addressData,
    });

    return NextResponse.json(
      { success: true, message: "Address saved successfully.", address},
      { status: 201 },
    );

  } catch (error) {
    console.error("Save address error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to save address."},
      { status: 500 },
    )
  }
}