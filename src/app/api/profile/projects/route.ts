import {
  createCollectionHandlers,
  projectSectionConfig,
} from "@/server/profile/profile-section-routes";

export const dynamic = "force-dynamic";

export const { GET, POST } = createCollectionHandlers(projectSectionConfig);
