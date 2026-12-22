"use client";

import { InsightsDirectoryView } from "@/components/public/insights-directory-view";
import { ProjectGallerySection } from "@/components/public/project-gallery-section";
import { seedState, useDemo } from "@/lib/demo/store";
import { publicArticles, publicGallery } from "@/lib/demo/views";

export function DemoGallery() {
  return <ProjectGallerySection items={publicGallery(useDemo() ?? seedState)} mode="full" />;
}

export function DemoArticles() {
  return <InsightsDirectoryView articles={publicArticles(useDemo() ?? seedState)} />;
}
