"use client";

import { Mail, Phone, Instagram, Facebook, Menu, X } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/components/site-settings-provider";
import { toTelHref } from "@/lib/site-settings";
import { isSafeImageUrl } from "@/lib/package-constants";

import { motion, AnimatePresence } from "framer-motion";

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { settings } = useSiteSettings();

  const logoSrc = isSafeImageUrl(settings.logoUrl) ? settings.logoUrl : "/logo.jpeg";
  const whatsappHref = `https://wa.me/${settings.whatsappNumber}`;

  const navItems = [
    { label: "Home", href: "/" },
    { label: "Umrah Packages", href: "/umrah-packages" },
    { label: "Hajj Packages", href: "/hajj-packages" },
    { label: "Halal Tours", href: "/halal-tours" },
    { label: "Ziyarats", href: "/ziyarats" },
    { label: "Hajj Guide", href: "/guide" },
    { label: "Blog", href: "/blogs" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  return (
    <header className="w-full sticky top-0 z-50 shadow-sm bg-white">
      {/* Top Bar */}
      <div className="bg-[#0f2f24] text-white/90 py-2 md:py-3 text-xs md:text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-0">
          {/* Contact Info */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
            <a
              href={toTelHref(settings.phone)}
              className="flex items-center gap-2 hover:opacity-80 transition"
            >
              <Phone size={16} /> {settings.phone}
            </a>
            <a
              href={`mailto:${settings.email}`}
              className="flex items-center gap-2 hover:opacity-80 transition truncate max-w-[260px]"
            >
              <Mail size={16} className="shrink-0" />{" "}
              <span className="truncate">{settings.email}</span>
            </a>
          </div>

          {/* Social Icons */}
          <div className="flex items-center gap-4 mt-1 md:mt-0">
            <a
              href="https://www.instagram.com/almumintravelsuk"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${settings.siteName} on Instagram`}
              className="hover:text-[#c9a24d] transition"
            >
              <Instagram size={16} />
            </a>
            <a
              href="https://www.facebook.com/share/1KJXwzAdDr/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${settings.siteName} on Facebook`}
              className="hover:text-[#c9a24d] transition"
            >
              <Facebook size={16} />
            </a>
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <nav className="bg-white border-b border-[#c9a24d]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <img
              src={logoSrc}
              alt={`${settings.siteName} Logo`}
              className="h-10 md:h-12 w-auto object-contain rounded"
            />
            <span className="text-lg sm:text-xl font-bold text-[#0f2f24] whitespace-nowrap">
              {settings.siteName}
            </span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden lg:flex items-center gap-0.5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-3 py-2 text-sm text-[#0f2f24] hover:text-[#c9a24d] hover:bg-[#c9a24d]/10 rounded transition whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              <Button className="ml-3 bg-[#c9a24d] hover:bg-[#ffd95b] text-black text-sm h-9 rounded-full px-5 transition whitespace-nowrap">
                Get Quote
              </Button>
            </a>
          </div>

          {/* Mobile/Tablet Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 text-[#0f2f24]"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile/Tablet Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="lg:hidden overflow-hidden border-t border-[#c9a24d]/20 bg-white"
            >
              <div className="px-4 py-3 space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block px-3 py-2 text-sm text-[#0f2f24] hover:text-[#c9a24d] hover:bg-[#c9a24d]/10 rounded transition"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                ))}
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block pt-2"
                >
                  <Button className="w-full bg-[#c9a24d] hover:bg-[#ffd95b] text-black text-sm h-10 rounded-full transition">
                    Get Quote
                  </Button>
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
