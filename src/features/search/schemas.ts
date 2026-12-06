import { z } from "zod";
import {
  SEARCH_FILTERS,
  SEARCH_MAX_PAGE,
  SEARCH_MAX_QUERY_LENGTH,
  SEARCH_MIN_QUERY_LENGTH,
} from "@/features/search/constants";

export const globalSearchQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(SEARCH_MIN_QUERY_LENGTH, `Enter at least ${SEARCH_MIN_QUERY_LENGTH} characters`)
    .max(SEARCH_MAX_QUERY_LENGTH, `Use at most ${SEARCH_MAX_QUERY_LENGTH} characters`),
  type: z.enum(SEARCH_FILTERS).optional(),
  page: z.coerce.number().int().min(1).max(SEARCH_MAX_PAGE).optional(),
});

export type GlobalSearchQueryInput = z.infer<typeof globalSearchQuerySchema>;
