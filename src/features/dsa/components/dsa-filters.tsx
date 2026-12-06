import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  DSA_DIFFICULTIES,
  DSA_DIFFICULTY_LABELS,
  DSA_PLATFORMS,
  DSA_PLATFORM_LABELS,
  DSA_STATUSES,
  DSA_STATUS_LABELS,
} from "@/features/dsa/constants";
import type { DsaProblemListQueryValues } from "@/features/dsa/schemas";
import type { DsaTopicView } from "@/features/dsa/types";

export function DsaFilters({
  query,
  topics,
}: {
  query: DsaProblemListQueryValues;
  topics: DsaTopicView[];
}) {
  return (
    <form method="get" className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_auto] md:items-end">
      <div className="space-y-2">
        <Label htmlFor="dsa-q">Search</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="dsa-q"
            name="q"
            defaultValue={query.q}
            maxLength={120}
            placeholder="Title, ID, or pattern"
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dsa-platform">Platform</Label>
        <Select id="dsa-platform" name="platform" defaultValue={query.platform}>
          <option value="ALL">All platforms</option>
          {DSA_PLATFORMS.map((platform) => (
            <option key={platform} value={platform}>
              {DSA_PLATFORM_LABELS[platform]}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dsa-topic">Topic</Label>
        <Select id="dsa-topic" name="topic" defaultValue={query.topic}>
          <option value="ALL">All topics</option>
          {topics.map((topic) => (
            <option key={topic.id} value={topic.key}>
              {topic.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dsa-difficulty">Difficulty</Label>
        <Select id="dsa-difficulty" name="difficulty" defaultValue={query.difficulty}>
          <option value="ALL">All difficulties</option>
          {DSA_DIFFICULTIES.map((difficulty) => (
            <option key={difficulty} value={difficulty}>
              {DSA_DIFFICULTY_LABELS[difficulty]}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dsa-status">Status</Label>
        <Select id="dsa-status" name="status" defaultValue={query.status}>
          <option value="ALL">All states</option>
          {DSA_STATUSES.map((status) => (
            <option key={status} value={status}>
              {DSA_STATUS_LABELS[status]}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dsa-due">Revision</Label>
        <Select id="dsa-due" name="due" defaultValue={query.due}>
          <option value="ALL">All problems</option>
          <option value="DUE">Due only</option>
        </Select>
      </div>

      <div className="flex gap-2">
        <Button type="submit" size="sm">
          Apply
        </Button>
        <Button type="button" size="sm" variant="outline" asChild>
          <Link href="/dsa">Reset</Link>
        </Button>
      </div>
    </form>
  );
}
