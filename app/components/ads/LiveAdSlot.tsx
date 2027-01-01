"use client";

import { useEffect, useState } from "react";
import type { AdSlotKey, SlotPayload } from "@/app/lib/ads";
import AdView from "./AdView";

/**
 * An ad space that loads in the browser. Used on pages that are cached
 * (stories, forum posts) so a newly booked ad shows straight away.
 */
export default function LiveAdSlot({
  slot,
  kind = "banner",
  className = "",
}: {
  slot: AdSlotKey;
  kind?: "banner" | "showcase";
  className?: string;
}) {
  const [payload, setPayload] = useState<SlotPayload | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/ads/slot?slots=${slot}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json?.[slot]) setPayload(json[slot]);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slot]);

  if (!payload || payload.show === "none") return null;
  return <AdView payload={payload} kind={kind} className={className} />;
}
