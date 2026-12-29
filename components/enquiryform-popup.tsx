"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { EnquiryForm } from "@/components/enquiry-form";

export function EnquiryPopup() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isAdmin) return;
    const timer = setTimeout(() => {
      setOpen(true);
    }, 1200);

    return () => clearTimeout(timer);
  }, [isAdmin]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (isAdmin || !open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Free quote enquiry form"
    >
      <div
        className="relative w-full max-w-3xl animate-fade-in 
                      bg-white rounded-lg shadow-lg 
                      max-h-[90vh] md:max-h-[80vh] overflow-auto"
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close quote modal"
          className="absolute top-2 right-2 z-10 bg-white text-black w-9 h-9 rounded-full shadow-lg hover:bg-red-500 hover:text-white transition"
        >
          ✕
        </button>

        <EnquiryForm />
      </div>
    </div>
  );
}
