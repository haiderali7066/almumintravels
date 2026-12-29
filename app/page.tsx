import { Header } from "@/components/header"
import { Hero } from "@/components/hero"
import { EnquiryForm } from "@/components/enquiry-form"
import { StatsSection } from "@/components/stats-section"
import { WhoWeAre } from "@/components/who-we-are"
import { PackageGrid } from "@/components/package-grid"
import { ImageTextSection } from "@/components/image-text-section"
import { WhyChooseUs } from "@/components/why-choose-us"
import { Testimonials } from "@/components/testimonials"
import { FAQ } from "@/components/faq"
import { CTASection } from "@/components/cta-section"
import { Footer } from "@/components/footer"
import { faqs } from "@/lib/faqs"
import { getActivePackagesServer } from "@/lib/packages-server"

export const dynamic = "force-dynamic"

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
}

export default async function Home() {
  const { packages } = await getActivePackagesServer()

  const fiveStar = packages.filter((p) => p.tier === "5-star")
  const fourStar = packages.filter((p) => p.tier === "4-star")
  const threeStar = packages.filter((p) => p.tier === "3-star")
  const hajj = packages.filter((p) => p.tier === "hajj")

  return (
    <main className="w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Header />
      <Hero />
      <EnquiryForm />
      <StatsSection />
      <WhoWeAre />
      <PackageGrid
        title="5-Star Umrah Packages"
        tier="5-star"
        initialPackages={fiveStar}
      />
      <PackageGrid
        title="4-Star Umrah Packages"
        tier="4-star"
        initialPackages={fourStar}
      />
      <PackageGrid
        title="3-Star Umrah Packages"
        tier="3-star"
        initialPackages={threeStar}
      />
      <ImageTextSection />
      <PackageGrid
        title="5-Star Hajj Packages"
        tier="hajj"
        initialPackages={hajj}
      />
      <WhyChooseUs />
      <Testimonials />
      <FAQ />
      <CTASection />
      <Footer />
    </main>
  )
}
