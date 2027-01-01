import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { BUYER_TYPES } from "@/app/lib/buyerTypes";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { name, email, phone, address, buyerType, message } = await req.json();

  if (!name?.trim() || !email?.trim() || !phone?.trim() || !address?.trim() || !message?.trim()) {
    return NextResponse.json(
      { error: "All fields are required." },
      { status: 400 },
    );
  }

  if (!BUYER_TYPES.includes(buyerType)) {
    return NextResponse.json({ error: "Please choose what you are." }, { status: 400 });
  }

  try {
    await prisma.productInquiry.create({
      data: {
        productId: Number(id),
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim().slice(0, 40),
        address: address.trim().slice(0, 255),
        buyerType,
        message: message.trim(),
      },
    });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
