"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export function SearchField() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  useEffect(() => {
    setValue(params.get("q") ?? "");
  }, [params]);
  return (
    <input
      className="portal-search"
      value={value}
      placeholder="Search candidates"
      aria-label="Search candidates"
      onChange={(event) => {
        const next = event.target.value;
        setValue(next);
        const query = new URLSearchParams(params.toString());
        if (next.trim()) query.set("q", next);
        else query.delete("q");
        const target = path === "/app" ? path : "/app";
        if (path !== "/app") {
          query.delete("c");
        }
        const nextQuery = query.toString();
        router.replace(nextQuery ? `${target}?${nextQuery}` : target);
      }}
    />
  );
}
