"use client";

import { HomeInteractiveView } from "@/components/public/home-interactive-view";
import { seedState, useDemo } from "@/lib/demo/store";
import { publicArticles, publicGallery } from "@/lib/demo/views";

export default function HomePage() {
  const s = useDemo() ?? seedState;
  return <HomeInteractiveView galleryItems={publicGallery(s).slice(0, 12)} articles={publicArticles(s).slice(0, 6)} />;
}
