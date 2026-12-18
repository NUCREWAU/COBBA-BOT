"use client";

import { useRouter } from "next/navigation";

export function TemplateSwitcher({
  templates,
  currentId,
}: {
  templates: { id: string; name: string }[];
  currentId?: string;
}) {
  const router = useRouter();
  if (templates.length === 0) return null;
  return (
    <label className="template-switcher">
      Template Library
      <select
        value={currentId ?? ""}
        onChange={(event) => {
          if (event.target.value) router.push(`/app/setup/${event.target.value}`);
        }}
      >
        <option value="" disabled>Choose a saved template</option>
        {templates.map((template) => (
          <option key={template.id} value={template.id}>{template.name}</option>
        ))}
      </select>
    </label>
  );
}
