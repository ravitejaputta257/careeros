import { createItemHandlers, projectSectionConfig } from "@/server/profile/profile-section-routes";

export const dynamic = "force-dynamic";

export const { GET, PATCH, DELETE } = createItemHandlers(projectSectionConfig);
