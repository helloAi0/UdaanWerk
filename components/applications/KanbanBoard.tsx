"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { LayoutGrid, List, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE6_COPY } from "@/lib/copy/milestone6";
import type {
  ApplicationStatus,
  Database,
} from "@/lib/supabase/database.types";
import {
  createApplication,
  deleteApplication,
  updateApplicationStatus,
} from "@/app/(app)/applications/actions";

type ApplicationRow = Database["public"]["Tables"]["applications"]["Row"];

const STATUSES: ApplicationStatus[] = [
  "saved",
  "applied",
  "interviewing",
  "offer",
  "rejected",
  "ghosted",
];

function KanbanColumn({
  status,
  items,
  onStatusChange,
  onDelete,
}: {
  status: ApplicationStatus;
  items: ApplicationRow[];
  onStatusChange: (id: string, next: ApplicationStatus) => void;
  onDelete: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const copy = MILESTONE6_COPY.applications;

  return (
    <div
      ref={setNodeRef}
      aria-label={copy.statuses[status]}
      className={`flex min-h-[260px] flex-col rounded-[16px] border p-3 transition-colors ${
        isOver ? "border-brand bg-brand/5" : "border-border bg-surface-alt/60"
      }`}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-xs font-bold uppercase tracking-wide text-ink">
          {copy.statuses[status]}
        </h2>
        <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted">
          {items.length}
        </span>
      </div>
      <div className="space-y-2.5">
        {items.map((item) => (
          <ApplicationCard
            key={item.id}
            item={item}
            onStatusChange={onStatusChange}
            onDelete={onDelete}
          />
        ))}
      </div>
    </div>
  );
}

function ApplicationCard({
  item,
  onStatusChange,
  onDelete,
}: {
  item: ApplicationRow;
  onStatusChange: (id: string, next: ApplicationStatus) => void;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: item.id,
      data: { status: item.status },
    });
  const copy = MILESTONE6_COPY.applications;

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  const handleKeyMove = (e: React.KeyboardEvent) => {
    const idx = STATUSES.indexOf(item.status);
    if (e.key === "ArrowRight" && idx < STATUSES.length - 1) {
      e.preventDefault();
      onStatusChange(item.id, STATUSES[idx + 1]!);
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      onStatusChange(item.id, STATUSES[idx - 1]!);
    }
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      onKeyDown={handleKeyMove}
      {...attributes}
      {...listeners}
      className={`rounded-[12px] border border-border bg-surface p-3 shadow-[var(--shadow-card)] focus:border-brand focus:outline-none ${
        isDragging ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{item.role}</p>
          <p className="truncate text-xs text-muted">{item.company}</p>
        </div>
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          aria-label={copy.deleteAria(item.company, item.role)}
          className="rounded p-1 text-muted hover:text-accent-600"
        >
          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
        <select
          aria-label={`Status for ${item.role}`}
          value={item.status}
          onChange={(e) =>
            onStatusChange(item.id, e.target.value as ApplicationStatus)
          }
          className="rounded-full border border-border bg-surface-alt px-2 py-0.5 text-[11px] font-medium text-ink"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {copy.statuses[s]}
            </option>
          ))}
        </select>

        <span>{new Date(item.updated_at).toLocaleDateString()}</span>
      </div>

      {item.generation_id && (
        <div className="mt-2 border-t border-border pt-2 text-[11px]">
          <Link
            href={`/generate/${item.generation_id}/cover-letter`}
            className="font-medium text-brand hover:underline"
          >
            {copy.resumeLinkLabel}
          </Link>
        </div>
      )}
    </article>
  );
}

export function KanbanBoard({
  initialItems,
}: {
  initialItems: ApplicationRow[];
}) {
  const [items, setItems] = useState<ApplicationRow[]>(initialItems);
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [companyFilter, setCompanyFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [nextActionOn, setNextActionOn] = useState("");
  const [isPending, startTransition] = useTransition();

  const copy = MILESTONE6_COPY.applications;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (
        companyFilter.trim() &&
        !it.company.toLowerCase().includes(companyFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (statusFilter !== "all" && it.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [items, companyFilter, statusFilter]);

  const handleStatusChange = (id: string, nextStatus: ApplicationStatus) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? { ...it, status: nextStatus, updated_at: new Date().toISOString() }
          : it
      )
    );
    startTransition(async () => {
      await updateApplicationStatus(id, nextStatus);
    });
  };

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    startTransition(async () => {
      await deleteApplication(id);
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const nextStatus = over.id as ApplicationStatus;
    if (!STATUSES.includes(nextStatus)) return;
    const id = String(active.id);
    const current = items.find((i) => i.id === id);
    if (current && current.status !== nextStatus) {
      handleStatusChange(id, nextStatus);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    startTransition(async () => {
      const res = await createApplication({
        company: company.trim(),
        role: role.trim(),
        next_action_on: nextActionOn || null,
      });
      if (res.success && res.id) {
        const now = new Date().toISOString();
        setItems((prev) => [
          {
            id: res.id!,
            user_id: "",
            job_id: null,
            generation_id: null,
            company: company.trim(),
            role: role.trim(),
            status: "saved",
            applied_on: null,
            next_action_on: nextActionOn || null,
            notes: null,
            created_at: now,
            updated_at: now,
          },
          ...prev,
        ]);
        setCompany("");
        setRole("");
        setNextActionOn("");
      }
    });
  };

  const fieldClass =
    "h-10 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand";

  return (
    <div className="space-y-6">
      {/* Add Application + Filters */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-[16px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
        <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-2.5">
          <input
            type="text"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder={copy.companyPlaceholder}
            aria-label={copy.companyPlaceholder}
            className={fieldClass}
          />
          <input
            type="text"
            required
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder={copy.rolePlaceholder}
            aria-label={copy.rolePlaceholder}
            className={fieldClass}
          />
          <input
            type="date"
            value={nextActionOn}
            onChange={(e) => setNextActionOn(e.target.value)}
            aria-label={copy.nextActionLabel}
            className={fieldClass}
          />
          <Button type="submit" variant="primary" size="sm" disabled={isPending}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            {copy.addButton}
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            placeholder={copy.filterCompanyPlaceholder}
            aria-label={copy.filterCompanyPlaceholder}
            className={fieldClass}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label={copy.filterAllStatuses}
            className={fieldClass}
          >
            <option value="all">{copy.filterAllStatuses}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {copy.statuses[s]}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-[12px] border border-border bg-surface-alt p-0.5">
            <button
              type="button"
              onClick={() => setView("kanban")}
              aria-label={copy.viewKanban}
              className={`rounded-[10px] px-2.5 py-1.5 text-xs font-semibold ${
                view === "kanban" ? "bg-surface text-ink shadow-xs" : "text-muted"
              }`}
            >
              <LayoutGrid aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-label={copy.viewList}
              className={`rounded-[10px] px-2.5 py-1.5 text-xs font-semibold ${
                view === "list" ? "bg-surface text-ink shadow-xs" : "text-muted"
              }`}
            >
              <List aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-border bg-surface px-6 py-12 text-center">
          <p className="text-sm font-medium text-ink">{copy.emptyTitle}</p>
          <p className="mt-1 text-sm text-muted">{copy.emptySubtitle}</p>
        </div>
      ) : view === "kanban" ? (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
            {STATUSES.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                items={filtered.filter((i) => i.status === status)}
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </DndContext>
      ) : (
        <div className="overflow-x-auto rounded-[16px] border border-border bg-surface shadow-[var(--shadow-card)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-alt/60 text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">{copy.companyPlaceholder}</th>
                <th className="px-4 py-3">{copy.rolePlaceholder}</th>
                <th className="px-4 py-3">{copy.filterAllStatuses}</th>
                <th className="px-4 py-3">{copy.nextActionLabel}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium text-ink">{item.company}</td>
                  <td className="px-4 py-3 text-ink">{item.role}</td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Status for ${item.role}`}
                      value={item.status}
                      onChange={(e) =>
                        handleStatusChange(item.id, e.target.value as ApplicationStatus)
                      }
                      className="rounded-full border border-border bg-surface-alt px-2.5 py-1 text-xs font-medium text-ink"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {copy.statuses[s]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {item.next_action_on ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      aria-label={copy.deleteAria(item.company, item.role)}
                      className="rounded p-1 text-muted hover:text-accent-600"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
