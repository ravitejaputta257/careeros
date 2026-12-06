import { createItemHandlers, educationSectionConfig } from "@/server/profile/profile-section-routes";

export const dynamic = "force-dynamic";

export const { GET, PATCH, DELETE } = createItemHandlers(educationSectionConfig);
