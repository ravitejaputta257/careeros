import {
  createCollectionHandlers,
  experienceSectionConfig,
} from "@/server/profile/profile-section-routes";

export const dynamic = "force-dynamic";

export const { GET, POST } = createCollectionHandlers(experienceSectionConfig);
