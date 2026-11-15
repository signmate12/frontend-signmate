import { NextResponse } from "next/server";

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<ContactPayload>;
    const { name, email, subject, message } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ success: false, error: "Name is required" }, { status: 400 });
    }

    if (!email || typeof email !== "string" || !email.trim()) {
      return NextResponse.json({ success: false, error: "Email is required" }, { status: 400 });
    }

    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ success: false, error: "Please provide a valid email address" }, { status: 400 });
    }

    if (!subject || typeof subject !== "string" || !subject.trim()) {
      return NextResponse.json({ success: false, error: "Subject is required" }, { status: 400 });
    }

    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ success: false, error: "Message content is required" }, { status: 400 });
    }

    const submission: ContactPayload & { receivedAt: string } = {
      name: name.trim(),
      email: normalizedEmail,
      subject: subject.trim(),
      message: message.trim(),
      receivedAt: new Date().toISOString(),
    };

    const authHeader = request.headers.get("authorization");
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

    // Forward to backend identity service so it is stored in database and visible to admin
    try {
      const endpoint = authHeader ? `${apiUrl}/api/v1/contact` : `${apiUrl}/api/v1/contact/public`;
      const payload = authHeader
        ? { subject: submission.subject, message: submission.message }
        : { name: submission.name, email: submission.email, subject: submission.subject, message: submission.message };

      const backendRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (backendRes.ok) {
        const backendData = await backendRes.json().catch(() => null);
        return NextResponse.json(
          {
            success: true,
            message: "Thank you for reaching out! Your message has been received.",
            data: { ...submission, backendId: backendData?.data?.id },
          },
          { status: 200 }
        );
      }

      const errorData = await backendRes.json().catch(() => null);
      return NextResponse.json(
        {
          success: false,
          error:
            (errorData && (errorData.detail || errorData.message || errorData.error)) ||
            "Failed to deliver contact message",
        },
        { status: backendRes.status >= 400 ? backendRes.status : 502 }
      );
    } catch (err) {
      console.warn("[Contact Backend Forwarding Note]", err);
      return NextResponse.json(
        {
          success: false,
          error: "Contact service is temporarily unavailable. Please try again later.",
        },
        { status: 503 }
      );
    }
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
