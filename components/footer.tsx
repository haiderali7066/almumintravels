"use client";

import Link from "next/link";
import { Mail, Phone, MapPin, Instagram, Facebook, MessageCircle } from "lucide-react";
import { useSiteSettings } from "@/components/site-settings-provider";
import { toTelHref } from "@/lib/site-settings";

export function Footer() {
  const { settings } = useSiteSettings();
  const whatsappHref = `https://wa.me/${settings.whatsappNumber}`;

  return (
    <footer className="bg-foreground text-background">
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* About */}
          <div>
            <h3 className="text-xl font-bold mb-4">{settings.siteName}</h3>
            <p className="text-sm text-background/70 leading-relaxed mb-4">
              Your trusted partner for Umrah and Hajj pilgrimages. Delivering
              excellence in Islamic travel since 2008.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-bold mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm text-background/70">
              {[
                ["Home", "/"],
                ["Umrah Packages", "/umrah-packages"],
                ["Hajj Packages", "/hajj-packages"],
                ["Guide", "/guide"],
                ["Blog", "/blogs"],
                ["Halal Tours", "/halal-tours"],
                ["Ziyarats", "/ziyarats"],
                ["About Us", "/about"],
                ["Contact", "/contact"],
                ["Admin Panel", "/admin"],
              ].map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="hover:text-background transition">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-bold mb-4">Contact Info</h4>
            <ul className="space-y-3 text-sm text-background/70">
              <li className="flex items-center gap-2">
                <Phone size={16} aria-hidden="true" />
                <a href={toTelHref(settings.phone)} className="hover:text-background">
                  {settings.phone}
                </a>
              </li>

              <li className="flex items-center gap-2">
                <Mail size={16} aria-hidden="true" />
                <a
                  href={`mailto:${settings.email}`}
                  className="hover:text-background break-all"
                >
                  {settings.email}
                </a>
              </li>

              <li className="flex items-center gap-2">
                <MessageCircle size={16} aria-hidden="true" />
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-background"
                >
                  WhatsApp Live Chat
                </a>
              </li>
            </ul>
          </div>

          {/* Offices & Payments */}
          <div>
            <h4 className="font-bold mb-4">Offices</h4>
            <div className="space-y-4 text-sm text-background/70 mb-6">
              <div className="flex gap-2">
                <MapPin size={16} aria-hidden="true" className="mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-background">Near London</p>
                  <p>{settings.address}</p>
                </div>
              </div>
            </div>

            {/* Payments */}
            <h4 className="font-bold mb-3">Payments Accepted</h4>
            <div className="flex flex-wrap gap-3 items-center">
              <img
                src="https://traveltoharam.co.uk/wp-content/uploads/2025/10/payment_icon-1-1-min-1.png"
                alt="Accepted payment methods"
                className="h-8 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        {/* Trust Logos */}
        <div className="border-t border-background/20 pt-6 mt-6 flex flex-wrap items-center justify-center gap-6">
          <a
            href="https://www.haj.gov.sa/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:opacity-80 transition"
          >
            <img
              src="https://pbs.twimg.com/profile_images/2051916051311411206/9XMDS808_400x400.jpg"
              alt="Saudi Ministry of Hajj"
              className="h-10 object-contain"
            />
          </a>

          <a
            href="https://www.umrah.gov.sa/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:opacity-80 transition"
          >
            <img
              src="https://ziyarateumrahtravel.co.uk/wp-content/uploads/2024/08/images-removebg-preview.png"
              alt="Saudi Ministry of Umrah"
              className="h-10 object-contain"
            />
          </a>
        </div>

        {/* Bottom */}
        <div className="border-t border-background/20 pt-8 flex flex-col md:flex-row items-center justify-between mt-6">
          <p className="text-sm text-background/60">
            © 2026 {settings.siteName}. All rights reserved. Developed by{" "}
            <a
              href="https://www.devntomsolutions.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-50 hover:text-background"
            >
              Devntom Solutions
            </a>
          </p>

          <div className="flex items-center gap-4 mt-4 md:mt-0">
            <a
              href="https://www.instagram.com/almumintravelsuk"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${settings.siteName} on Instagram`}
              className="hover:text-background"
            >
              <Instagram size={20} aria-hidden="true" />
            </a>
            <a
              href="https://www.facebook.com/share/1KJXwzAdDr/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${settings.siteName} on Facebook`}
              className="hover:text-background"
            >
              <Facebook size={20} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
