import {
  certificationSectionConfig,
  createCollectionHandlers,
} from "@/server/profile/profile-section-routes";

export const dynamic = "force-dynamic";

export const { GET, POST } = createCollectionHandlers(certificationSectionConfig);
