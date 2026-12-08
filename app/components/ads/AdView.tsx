"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicAd, SlotPayload } from "@/app/lib/ads";

/** Counts a view once, when at least half of the ad has been on screen. */
function useViewBeacon(adIds: number[]) {
  const ref = useRef<HTMLDivElement>(null);
  const key = adIds.join(",");
  useEffect(() => {
    const el = ref.current;
    if (!el || !key) return;
    let sent = false;
    const send = () => {
      if (sent) return;
      sent = true;
      const body = JSON.stringify({ ids: key.split(",").map(Number) });
      if (navigator.sendBeacon) navigator.sendBeacon("/api/ads/view", body);
      else fetch("/api/ads/view", { method: "POST", body, keepalive: true }).catch(() => {});
    };
    if (!("IntersectionObserver" in window)) {
      send();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          send();
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [key]);
  return ref;
}

function Label({ text }: { text: string }) {
  return (
    <p className="mb-1.5 text-[10px] font-semibold tracking-[.14em] uppercase text-ink-muted font-body">{text}</p>
  );
}

function AdLink({ ad, className, children }: { ad: PublicAd; className?: string; children: React.ReactNode }) {
  if (!ad.hasLink) return <div className={className}>{children}</div>;
  return (
    <a
      href={`/api/ads/click/${ad.id}`}
      target="_blank"
      rel="sponsored noopener"
      title={`Visit ${ad.advertiser}`}
      className={`block no-underline ${className ?? ""}`}
    >
      {children}
    </a>
  );
}

/** True on phone-sized screens. Starts false so the server and browser agree. */
function usePhone(enabled: boolean) {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [enabled]);
  return phone;
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  return reduce;
}

/**
 * Banners always sit in a fixed frame: 1200 × 250 on larger screens and,
 * when a mobile poster or video is uploaded, 600 × 300 on phones. Images or
 * videos of a different shape are fitted inside the frame instead of
 * stretching the page. Videos play muted on a loop, like a moving poster.
 */
function Banner({ ad, label }: { ad: PublicAd; label: string }) {
  const ref = useViewBeacon([ad.id]);
  const hasVideo = Boolean(ad.video || ad.videoMobile);
  const phone = usePhone(hasVideo);
  const reduceMotion = useReducedMotion();

  let media: React.ReactNode;
  let mobileFrame: boolean;
  if (!hasVideo) {
    mobileFrame = Boolean(ad.mobile);
    media = (
      <picture className="block w-full h-full">
        {ad.mobile && <source media="(max-width: 639px)" srcSet={ad.mobile} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ad.desktop} alt={ad.alt} loading="lazy" className="block object-contain w-full h-full" />
      </picture>
    );
  } else {
    // Pick what suits this screen: a phone gets the mobile video, then the mobile image.
    const useMobileVideo = phone && Boolean(ad.videoMobile);
    const useMobileImage = phone && !ad.videoMobile && Boolean(ad.mobile);
    const videoSrc = useMobileVideo ? ad.videoMobile : useMobileImage ? null : ad.video || ad.videoMobile;
    const poster = (phone && ad.mobile) || ad.desktop || undefined;
    mobileFrame = phone && (useMobileVideo || useMobileImage || (!ad.video && Boolean(ad.videoMobile)));
    media = videoSrc ? (
      <video
        key={videoSrc}
        src={videoSrc}
        poster={poster}
        autoPlay={!reduceMotion}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={ad.alt}
        className="block object-contain w-full h-full"
      />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={ad.mobile ?? ad.desktop} alt={ad.alt} loading="lazy" className="block object-contain w-full h-full" />
    );
  }

  const frame = hasVideo
    ? mobileFrame
      ? "aspect-[2/1]"
      : "aspect-[24/5]"
    : mobileFrame
      ? "aspect-[2/1] sm:aspect-[24/5]"
      : "aspect-[24/5]";

  return (
    <div ref={ref} className="w-full max-w-[1200px] mx-auto">
      <Label text={label} />
      <AdLink ad={ad} className="overflow-hidden rounded-xl">
        <div className={`w-full ${frame}`}>{media}</div>
      </AdLink>
    </div>
  );
}

function Showcase({ ads, label }: { ads: PublicAd[]; label: string }) {
  const ref = useViewBeacon(ads.map((a) => a.id));
  return (
    <div ref={ref}>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-[11px] font-bold tracking-[.16em] uppercase text-slate mb-2 font-body">{label}</p>
          <h2 className="text-2xl font-bold font-display sm:text-3xl text-green">Our Partners</h2>
        </div>
        <a href="/advertise" className="text-sm font-semibold no-underline text-leaf-dark font-body hover:underline">
          Partner with us →
        </a>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6">
        {ads.map((ad) => (
          <AdLink key={ad.id} ad={ad} className="group">
            <div className="w-full overflow-hidden bg-white border rounded-lg aspect-square border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ad.square || ""}
                alt={ad.alt}
                loading="lazy"
                className="object-contain w-full h-full transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <p className="mt-2 text-[11px] sm:text-xs font-bold leading-snug text-ink-dark font-display group-hover:text-green line-clamp-2">
              {ad.advertiser}
            </p>
          </AdLink>
        ))}
      </div>
    </div>
  );
}

/**
 * Renders one sponsor ad space from a payload decided on the server (or fetched for the footer).
 * Renders nothing when the space is empty, so there are no blank gaps.
 */
export default function AdView({
  payload,
  kind,
  className = "",
}: {
  payload: SlotPayload;
  kind: "banner" | "showcase";
  className?: string;
}) {
  if (payload.show === "none" || !payload.ads.length) return null;
  return (
    <div className={className}>
      {kind === "showcase" ? (
        <Showcase ads={payload.ads} label={payload.label} />
      ) : (
        <Banner ad={payload.ads[0]} label={payload.label} />
      )}
    </div>
  );
}
