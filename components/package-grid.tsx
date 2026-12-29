"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { motion } from "framer-motion";
import {
  CATEGORY_DEFAULT_IMAGES,
  DEFAULT_PACKAGES,
  isSafeImageUrl,
  type PackageTier,
  type TravelPackageDTO,
} from "@/lib/package-constants";

function getFallbackPackages(tier: string): TravelPackageDTO[] {
  return DEFAULT_PACKAGES.filter((pkg) => pkg.tier === tier).map((pkg, idx) => ({
    ...pkg,
    _id: `fallback-${tier}-${idx}`,
  }));
}

export function PackageGrid({
  title,
  tier,
  initialPackages,
}: {
  title: string;
  tier: string;
  initialPackages?: TravelPackageDTO[];
}) {
  const [packages, setPackages] = useState<TravelPackageDTO[]>(() =>
    initialPackages !== undefined ? initialPackages : getFallbackPackages(tier)
  );
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (initialPackages !== undefined) {
      setPackages(initialPackages);
    }
  }, [initialPackages]);

  useEffect(() => {
    let cancelled = false;
    const isKnownTier = tier in CATEGORY_DEFAULT_IMAGES;
    if (!isKnownTier) return;

    fetch(`/api/packages?tier=${encodeURIComponent(tier)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          !cancelled &&
          data?.source === "mongodb" &&
          Array.isArray(data.packages)
        ) {
          setPackages(data.packages);
        }
      })
      .catch(() => {
        // Keep current packages if API or DB is unavailable
      });

    return () => {
      cancelled = true;
    };
  }, [tier]);

  const defaultImage =
    CATEGORY_DEFAULT_IMAGES[tier as PackageTier] || "/4.jpg";

  if (packages.length === 0) {
    return null;
  }

  return (
    <section className="py-14 md:py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-3xl md:text-4xl font-semibold text-black text-center mb-10"
        >
          {title}
        </motion.h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {packages.map((pkg, index) => {
            const cardKey = pkg._id || `${tier}-${index}`;
            const safeSrc =
              !failedImages[cardKey] && isSafeImageUrl(pkg.imageUrl)
                ? pkg.imageUrl
                : defaultImage;

            const enquiryMessage = `Assalamu Alaikum, I would like to enquire about the ${pkg.nights} package (${pkg.hotel}) priced at ${pkg.price}.`;
            const whatsappHref = `https://wa.me/442033556230?text=${encodeURIComponent(enquiryMessage)}`;

            return (
              <motion.article
                key={cardKey}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{ y: -6 }}
                className="flex flex-col bg-[#0f2f24] rounded-2xl overflow-hidden border border-[#c9a24d]/30 shadow-lg"
              >
                {/* Image */}
                <div className="h-44 md:h-48 overflow-hidden bg-[#0b231b]">
                  <img
                    src={safeSrc}
                    alt={`${pkg.nights} – ${pkg.hotel}`}
                    onError={() =>
                      setFailedImages((prev) =>
                        prev[cardKey] ? prev : { ...prev, [cardKey]: true }
                      )
                    }
                    className="w-full h-full object-cover scale-105"
                  />
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="text-xl font-semibold text-white mb-1">
                    {pkg.nights}
                  </h3>

                  <p className="text-sm font-medium text-[#c9a24d] mb-4">
                    {pkg.hotel}
                  </p>

                  <ul className="space-y-2 mb-6 flex-1">
                    {pkg.amenities.map((amenity, i) => (
                      <li
                        key={i}
                        className="text-sm text-white/80 flex items-start gap-2"
                      >
                        <Check
                          size={16}
                          aria-hidden="true"
                          className="text-[#c9a24d] mt-0.5 shrink-0"
                        />
                        <span>{amenity}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-4 border-t border-white/15 mb-4">
                    <p className="text-xl font-semibold text-white tabular-nums">
                      {pkg.price}
                    </p>
                  </div>

                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button className="w-full h-11 rounded-full bg-[#c9a24d] text-black font-semibold hover:bg-white transition">
                      Enquire Now
                    </Button>
                  </a>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
