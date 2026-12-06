"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { saveProfileAction } from "@/features/profile/profile-actions";
import { PROFILE_PRIVACIES } from "@/features/profile/constants";
import {
  profileFormSchema,
  type ProfileFormValues,
} from "@/features/profile/schemas";
import { humanizeEnum } from "@/lib/format";

const DEFAULT_VALUES: ProfileFormValues = {
  headline: "",
  summary: "",
  location: "",
  website: "",
  linkedinUrl: "",
  githubUrl: "",
  privacy: "PRIVATE",
};

export function ProfileBasicsForm({ values }: { values: ProfileFormValues }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { ...DEFAULT_VALUES, ...values },
  });

  const onSubmit = form.handleSubmit(async (input) => {
    setFormError(null);
    const result = await saveProfileAction(input);

    if (!result.ok) {
      setFormError(result.error);
      toast.error(result.error);
      return;
    }

    toast.success("Profile saved.");
    form.reset(input);
    router.refresh();
  });

  const errors = form.formState.errors;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError ? (
        <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {formError}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Headline"
          htmlFor="profile-headline"
          error={errors.headline?.message}
          className="sm:col-span-2"
        >
          <Input
            id="profile-headline"
            placeholder="Final-year computer science student"
            aria-invalid={Boolean(errors.headline)}
            aria-describedby={errors.headline ? "profile-headline-error" : undefined}
            {...form.register("headline")}
          />
        </FormField>

        <FormField
          label="Summary"
          htmlFor="profile-summary"
          error={errors.summary?.message}
          className="sm:col-span-2"
        >
          <Textarea
            id="profile-summary"
            rows={4}
            placeholder="A short, factual summary of your background and goals."
            aria-invalid={Boolean(errors.summary)}
            aria-describedby={errors.summary ? "profile-summary-error" : undefined}
            {...form.register("summary")}
          />
        </FormField>

        <FormField label="Location" htmlFor="profile-location" error={errors.location?.message}>
          <Input
            id="profile-location"
            placeholder="Bengaluru, India"
            aria-invalid={Boolean(errors.location)}
            aria-describedby={errors.location ? "profile-location-error" : undefined}
            {...form.register("location")}
          />
        </FormField>

        <FormField label="Privacy" htmlFor="profile-privacy" error={errors.privacy?.message}>
          <Select id="profile-privacy" {...form.register("privacy")}>
            {PROFILE_PRIVACIES.map((privacy) => (
              <option key={privacy} value={privacy}>
                {humanizeEnum(privacy)}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Website" htmlFor="profile-website" error={errors.website?.message}>
          <Input
            id="profile-website"
            type="url"
            placeholder="https://..."
            aria-invalid={Boolean(errors.website)}
            aria-describedby={errors.website ? "profile-website-error" : undefined}
            {...form.register("website")}
          />
        </FormField>

        <FormField label="LinkedIn" htmlFor="profile-linkedin" error={errors.linkedinUrl?.message}>
          <Input
            id="profile-linkedin"
            type="url"
            placeholder="https://linkedin.com/in/..."
            aria-invalid={Boolean(errors.linkedinUrl)}
            aria-describedby={errors.linkedinUrl ? "profile-linkedin-error" : undefined}
            {...form.register("linkedinUrl")}
          />
        </FormField>

        <FormField label="GitHub" htmlFor="profile-github" error={errors.githubUrl?.message}>
          <Input
            id="profile-github"
            type="url"
            placeholder="https://github.com/..."
            aria-invalid={Boolean(errors.githubUrl)}
            aria-describedby={errors.githubUrl ? "profile-github-error" : undefined}
            {...form.register("githubUrl")}
          />
        </FormField>
      </div>

      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving..." : "Save profile"}
      </Button>
    </form>
  );
}
