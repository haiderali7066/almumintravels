"use client"

import { ChevronDown } from "lucide-react"
import { useState } from "react"
import { faqs } from "@/lib/faqs"

function FAQItem({
  question,
  answer,
  index,
}: {
  question: string
  answer: string
  index: number
}) {
  const [isOpen, setIsOpen] = useState(false)
  const buttonId = `faq-btn-${index}`
  const panelId = `faq-panel-${index}`

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        id={buttonId}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-accent/30 transition"
      >
        <span className="font-semibold text-foreground text-left">{question}</span>
        <ChevronDown
          size={20}
          aria-hidden="true"
          className={`text-primary shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen && (
        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          className="px-6 py-4 bg-accent/20 text-muted-foreground border-t border-border"
        >
          {answer}
        </div>
      )}
    </div>
  )
}

export function FAQ() {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-3xl mx-auto px-4">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-12">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <FAQItem key={faq.question} index={index} question={faq.question} answer={faq.answer} />
          ))}
        </div>
      </div>
    </section>
  )
}
