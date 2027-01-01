"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteInquiryButton({
  productId,
  inquiryId,
  name,
}: {
  productId: number;
  inquiryId: number;
  name: string;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    if (!window.confirm(`Delete the enquiry from ${name}? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}/inquiries?inquiryId=${inquiryId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      window.alert("Couldn't delete the enquiry. Please try again.");
      setDeleting(false);
    }
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={deleting}
      className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50 font-body"
    >
      {deleting ? "Deleting…" : "Delete"}
    </button>
  );
}
