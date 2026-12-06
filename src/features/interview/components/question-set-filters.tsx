import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { INTERVIEW_DIFFICULTIES, INTERVIEW_DIFFICULTY_LABELS } from "@/features/interview/constants";
import { questionSetQueryHref } from "@/features/interview/query";
import type { InterviewQuestionSetListQueryValues } from "@/features/interview/schemas";
import type { InterviewFilterOptions } from "@/features/interview/types";

export function QuestionSetFilters({
  query,
  options,
}: {
  query: InterviewQuestionSetListQueryValues;
  options: InterviewFilterOptions;
}) {
  return (
    <form method="get" className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end">
      <div className="space-y-2">
        <Label htmlFor="interview-q">Search</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="interview-q"
            name="q"
            defaultValue={query.q}
            maxLength={120}
            placeholder="Question, topic, or set"
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="interview-role">Role</Label>
        <Select id="interview-role" name="role" defaultValue={query.role}>
          <option value="ALL">All roles</option>
          {options.roles.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="interview-topic">Topic</Label>
        <Select id="interview-topic" name="topic" defaultValue={query.topic}>
          <option value="ALL">All topics</option>
          {options.topics.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="interview-difficulty">Difficulty</Label>
        <Select id="interview-difficulty" name="difficulty" defaultValue={query.difficulty}>
          <option value="ALL">All difficulties</option>
          {INTERVIEW_DIFFICULTIES.map((difficulty) => (
            <option key={difficulty} value={difficulty}>
              {INTERVIEW_DIFFICULTY_LABELS[difficulty]}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit">Apply</Button>
        <Button asChild variant="ghost">
          <Link
            href={questionSetQueryHref(query, {
              q: "",
              role: "ALL",
              topic: "ALL",
              difficulty: "ALL",
              page: 1,
            })}
          >
            Reset
          </Link>
        </Button>
      </div>
    </form>
  );
}
