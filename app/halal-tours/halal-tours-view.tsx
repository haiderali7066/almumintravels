"use client";

import { motion } from "framer-motion";
import { PackageGrid } from "@/components/package-grid";
import { CTASection } from "@/components/cta-section";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import type { TravelPackageDTO } from "@/lib/package-constants";

export function HalalToursView({
  packages,
}: {
  packages: TravelPackageDTO[];
}) {
  return (
    <main className="w-full">
      <Header />

      {/* Hero Section */}
      <section className="relative py-12 md:py-24 px-4 overflow-hidden bg-[#0f2f24]">
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f2f24] via-[#0f2f24] to-black/90" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[120%] h-40 bg-gradient-to-t from-[#c9a24d]/20 to-transparent blur-3xl" />

        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-4xl md:text-6xl font-bold text-white text-balance"
          >
            Halal <span className="text-[#c9a24d]">Tours</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-lg md:text-xl text-white/85 text-balance max-w-3xl mx-auto"
          >
            Experience Umrah combined with premium halal travel destinations.
            Carefully planned packages, expert guidance, and complete peace of
            mind at every step.
          </motion.p>
        </div>
      </section>

      <PackageGrid
        title="Halal Umrah Combo Tours"
        tier="halal-tours"
        initialPackages={packages}
      />

      <CTASection />
      <Footer />
    </main>
  );
}
