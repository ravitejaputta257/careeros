import {
  createItemHandlers,
  experienceSectionConfig,
} from "@/server/profile/profile-section-routes";

export const dynamic = "force-dynamic";

export const { GET, PATCH, DELETE } = createItemHandlers(experienceSectionConfig);
