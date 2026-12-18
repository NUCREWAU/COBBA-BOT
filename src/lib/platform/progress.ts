export type ChecklistItem = {
  id: string;
  section_label: string;
  section_order: number;
  item_order: number;
  title: string;
  actor: string;
  requires_document: boolean;
  kind: string;
  status: string;
  note: string | null;
  sent_at?: string | null;
  viewed_at?: string | null;
  enabled?: boolean | null;
};

export function itemOn(item: { enabled?: boolean | null }) {
  return item.enabled !== false;
}

export function percentFromStatuses(statuses: string[]) {
  if (statuses.length === 0) return 0;
  const done = statuses.filter((status) => status === "done" || status === "na").length;
  return Math.round((done / statuses.length) * 100);
}

export function boardFromItems(items: ChecklistItem[]) {
  const ordered = [...items].sort(
    (a, b) => a.section_order - b.section_order || a.item_order - b.item_order || a.title.localeCompare(b.title),
  );
  const counted = ordered.filter((item) => itemOn(item));
  const total = counted.length;
  const done = counted.filter((item) => item.status === "done" || item.status === "na").length;
  const active = counted.find((item) => item.status !== "done" && item.status !== "na") ?? null;
  const needsYou = counted.filter((item) => item.status === "needs_you");
  const groups: { label: string; order: number; items: ChecklistItem[] }[] = [];
  for (const item of ordered) {
    const last = groups[groups.length - 1];
    if (!last || last.order !== item.section_order || last.label !== item.section_label) {
      groups.push({ label: item.section_label, order: item.section_order, items: [item] });
    } else {
      last.items.push(item);
    }
  }
  return {
    total,
    done,
    percent: percentFromStatuses(counted.map((item) => item.status)),
    active,
    needsYou,
    groups,
  };
}

export function rowLabel(item: ChecklistItem, activeId: string | null) {
  if (item.status === "done") return "Done";
  if (item.status === "na") return "N/A";
  if (item.status === "needs_you") return "Needs you";
  if (item.status === "sent") return "Sent";
  if (item.status === "viewed") return "Viewed";
  if (item.status === "in_progress") return "In progress";
  if (item.id === activeId) return "Queued";
  return "Queued";
}
