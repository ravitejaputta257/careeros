import {
  certificationSectionConfig,
  createItemHandlers,
} from "@/server/profile/profile-section-routes";

export const dynamic = "force-dynamic";

export const { GET, PATCH, DELETE } = createItemHandlers(certificationSectionConfig);
