"use client";

import { SiteHeader } from "@/components/public/site-header";
import { HeroSection } from "@/components/public/hero-section";
import { ProductDiscoverySection } from "@/components/public/product-discovery-section";
import { ExportTicker } from "@/components/public/export-ticker";
import { ContainerSection } from "@/components/public/container-section";
import { SpecPreviewSection } from "@/components/public/spec-preview-section";
import { QualitySection } from "@/components/public/quality-section";
import { SourcingTimelineSection } from "@/components/public/sourcing-timeline-section";
import { TrackDemoSection } from "@/components/public/track-demo-section";
import { PackagingSection } from "@/components/public/packaging-section";
import { CompanyLegalitySection } from "@/components/public/company-legality-section";
import {
  ProjectGallerySection,
  PublicGalleryItem,
} from "@/components/public/project-gallery-section";
import {
  InsightsFaqSection,
  PublicArticleCard,
} from "@/components/public/insights-faq-section";
import { RfqSection } from "@/components/public/rfq-section";
import { SiteFooter } from "@/components/public/site-footer";

interface HomeInteractiveViewProps {
  galleryItems: PublicGalleryItem[];
  articles: PublicArticleCard[];
}

export function HomeInteractiveView({
  galleryItems,
  articles,
}: HomeInteractiveViewProps) {
  return (
    <div className="site flex min-h-[100dvh] flex-col">
      <SiteHeader />

      <main className="flex-1">
        <HeroSection />
        <ExportTicker />
        <ProductDiscoverySection />
        <SpecPreviewSection />
        <ContainerSection />
        <QualitySection />
        <SourcingTimelineSection />
        <TrackDemoSection />
        <PackagingSection />
        <CompanyLegalitySection />
        <ProjectGallerySection items={galleryItems} mode="preview" />
        <InsightsFaqSection articles={articles} />
        <RfqSection />
      </main>

      <SiteFooter />
    </div>
  );
}
