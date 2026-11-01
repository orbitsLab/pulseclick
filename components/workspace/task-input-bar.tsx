"use client";

import React, { useMemo, useRef, useState, useEffect, useContext } from "react";
import {
  Plus,
  Calendar,
  Flag,
  Folder,
  Tag as TagIcon,
  X,
  Repeat,
  Wand2,
  ChevronDown,
  Paperclip,
  FileText,
  Bookmark,
  ChevronRight,
  Check,
} from "lucide-react";
import { TaskList, Tag } from "@/hooks/use-workspace";
import { getTodayISO, addDays, formatShortDate, parseISODate } from "@/lib/date-utils";
import { parseTaskInput } from "@/lib/nlp";
import { WorkspaceContext } from "@/context/workspace-context";
import { TaskDatePickerPopover } from "./task-date-picker-popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface TaskInputBarProps {
  currentListName?: string;
  currentListId?: string | null;
  lists?: TaskList[];
  tags?: Tag[];
  onAddTask?: (task: {
    title: string;
    listId?: string | null;
    groupId?: string | null;
    dueDate?: string | null;
    dueTime?: string | null;
    priority?: number;
    tags?: string[];
    recurrence?: string;
    recurrenceInterval?: number;
    recurrenceWeekdays?: string | null;
    durationMinutes?: number;
    startDate?: string | null;
    endDate?: string | null;
    startTime?: string | null;
    endTime?: string | null;
  }) => Promise<any>;
}

export function TaskInputBar(props: TaskInputBarProps = {}) {
  const context = useContext(WorkspaceContext);
  const currentListName = props.currentListName ?? context?.currentListName ?? "Tasks";
  const currentListId = props.currentListId !== undefined ? props.currentListId : (context?.activeListId ?? null);
  const lists = props.lists ?? context?.lists ?? [];
  const tags = props.tags ?? context?.tags ?? [];
  const onAddTask = props.onAddTask ?? context?.addTask ?? (async () => {});

  const activeGroup = useMemo(() => {
    if (context?.activeGroupId) {
      return (context?.taskGroups || []).find((g) => g.id === context.activeGroupId);
    }
    return null;
  }, [context?.activeGroupId, context?.taskGroups]);

  const resolvedDefaultListId = currentListId ?? activeGroup?.listId ?? null;

  const today = getTodayISO();
  const tomorrow = addDays(today, 1);

  function getDefaultDueDate(view?: string): string | null {
    if (view === "today") return today;
    if (view === "tomorrow") return tomorrow;
    return null;
  }

  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState<string | null>(() => getDefaultDueDate(context?.activeView));
  const [endDate, setEndDate] = useState<string | null>(null);
  const [dueTime, setDueTime] = useState<string | null>(null);
  const [endTime, setEndTime] = useState<string | null>(null);
  const [priority, setPriority] = useState<number>(0);
  const [listId, setListId] = useState<string | null>(resolvedDefaultListId);
  const [groupId, setGroupId] = useState<string | null>(() => context?.activeGroupId ?? null);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [recurrence, setRecurrence] = useState<string>("NONE");

  // Draft tags created directly from new task input before task creation
  const [draftTags, setDraftTags] = useState<{ id: string; name: string; color: string }[]>([]);
  const [tagSearch, setTagSearch] = useState("");

  const allAvailableTags = useMemo(() => {
    const list = [...tags];
    for (const dt of draftTags) {
      if (!list.some((t) => t.id === dt.id || t.name.toLowerCase() === dt.name.toLowerCase())) {
        list.push(dt as Tag);
      }
    }
    return list;
  }, [tags, draftTags]);

  const selectedTags = useMemo(() => {
    return selectedTagIds
      .map((id) => allAvailableTags.find((t) => t.id === id))
      .filter((t): t is Tag => Boolean(t));
  }, [selectedTagIds, allAvailableTags]);

  function handleCreateDraftTag() {
    const raw = tagSearch.trim().replace(/^#/, "");
    if (!raw) return;

    const existing = allAvailableTags.find((t) => t.name.toLowerCase() === raw.toLowerCase());
    if (existing) {
      if (!selectedTagIds.includes(existing.id)) {
        setSelectedTagIds((prev) => [...prev, existing.id]);
      }
      setTagSearch("");
      return;
    }

    const draftId = `draft-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newDraft = { id: draftId, name: raw, color: "#4772fa" };
    setDraftTags((prev) => [...prev, newDraft]);
    setSelectedTagIds((prev) => [...prev, draftId]);
    setTagSearch("");
  }

  const availableGroups = useMemo(() => {
    if (!listId) return [];
    return (context?.taskGroups || []).filter((g) => g.listId === listId);
  }, [listId, context?.taskGroups]);

  const targetGroup = useMemo(() => {
    if (!groupId) return null;
    return availableGroups.find((g) => g.id === groupId) || null;
  }, [groupId, availableGroups]);

  // Fields the user set by hand always win over the natural language parse.
  const manual = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!manual.current.has("listId") && !title.trim()) {
      setListId(resolvedDefaultListId);
      setGroupId(context?.activeGroupId ?? null);
    }
  }, [resolvedDefaultListId, context?.activeGroupId]);

  // Popover toggles
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const datePickerContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showDatePicker) return;
    function handleClickOutside(e: MouseEvent) {
      if (
        datePickerContainerRef.current &&
        !datePickerContainerRef.current.contains(e.target as Node)
      ) {
        setShowDatePicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showDatePicker]);

  // Sync default date when active view changes (e.g. today -> tomorrow)
  useEffect(() => {
    if (!manual.current.has("dueDate") && !title.trim()) {
      setDueDate(getDefaultDueDate(context?.activeView));
      setEndDate(null);
    }
  }, [context?.activeView]);

  // Natural language parse of the current input.
  const parsed = useMemo(() => parseTaskInput(title), [title]);

  function handleTitleChange(val: string) {
    setTitle(val);
    const result = parseTaskInput(val);

    if (result.dueDate && !manual.current.has("dueDate")) {
      setDueDate(result.dueDate);
    }
    if (result.dueTime && !manual.current.has("dueTime")) {
      setDueTime(result.dueTime);
    }
    if (result.priority !== undefined && result.priority !== null && !manual.current.has("priority")) {
      setPriority(result.priority);
    }
    if (result.recurrence && !manual.current.has("recurrence")) {
      setRecurrence(result.recurrence);
    }
    if (result.tags?.length) {
      setSelectedTagIds((prev) => {
        const next = [...prev];
        for (const name of result.tags!) {
          const match = tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
          if (match && !next.includes(match.id)) next.push(match.id);
        }
        return next;
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const result = parseTaskInput(title);
    const cleanTitle = result.title || title.trim();

    // Snapshot form values for recovery if mutation fails
    const savedTitle = title;
    const savedDueDate = dueDate;
    const savedEndDate = endDate;
    const savedDueTime = dueTime;
    const savedEndTime = endTime;
    const savedPriority = priority;
    const savedTagIds = [...selectedTagIds];
    const savedRecurrence = recurrence;

    let durationMinutes = result.durationMinutes ?? undefined;
    if (dueDate && endDate && endDate !== dueDate) {
      const start = parseISODate(dueDate);
      const end = parseISODate(endDate);
      if (start && end) {
        const diff = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
        durationMinutes = diff * 24 * 60;
      }
    }

    // Resolve any draft tags to real tags upon task creation
    const draftItems = draftTags.filter((dt) => selectedTagIds.includes(dt.id));
    let finalTagIds: string[] = [...selectedTagIds];

    if (draftItems.length > 0 && context?.addTag) {
      try {
        const createdPairs = await Promise.all(
          draftItems.map(async (dt) => {
            const res = await context.addTag({ name: dt.name, color: dt.color });
            const real = res?.tag || res;
            return { draftId: dt.id, realId: real?.id || dt.id };
          })
        );
        const draftMap = new Map(createdPairs.map((p) => [p.draftId, p.realId]));
        finalTagIds = selectedTagIds.map((id) => draftMap.get(id) || id);
      } catch (err) {
        console.error("Failed to create draft tag:", err);
      }
    }

    const payload = {
      title: cleanTitle,
      listId: listId || currentListId,
      groupId: groupId || null,
      dueDate: endDate || dueDate,
      startDate: dueDate,
      endDate: endDate || null,
      dueTime,
      endTime: endTime || null,
      priority,
      tags: finalTagIds,
      recurrence: recurrence !== "NONE" ? recurrence : undefined,
      recurrenceInterval: result.recurrenceInterval ?? 1,
      recurrenceWeekdays: result.recurrenceWeekdays ?? null,
      durationMinutes,
    };

    // Synchronously clear inputs immediately so the user can instantly type the next task
    setTitle("");
    setDueDate(getDefaultDueDate(context?.activeView));
    setEndDate(null);
    setDueTime(null);
    setEndTime(null);
    setPriority(0);
    setSelectedTagIds([]);
    setDraftTags([]);
    setTagSearch("");
    setRecurrence("NONE");
    manual.current.clear();
    setShowDatePicker(false);
    setIsDropdownOpen(false);

    // Non-blocking background sync with error rollback
    Promise.resolve(onAddTask(payload)).catch(() => {
      setTitle(savedTitle);
      setDueDate(savedDueDate);
      setEndDate(savedEndDate);
      setDueTime(savedDueTime);
      setEndTime(savedEndTime);
      setPriority(savedPriority);
      setSelectedTagIds(savedTagIds);
      setRecurrence(savedRecurrence);
    });
  }

  const targetList = lists.find((l) => l.id === (listId || currentListId));

  return (
    <div className="flex flex-col gap-2">
      {/* Main Single-line Input Bar (Dotted / Dashed border style) */}
      <form
        onSubmit={handleSubmit}
        className="group relative flex flex-col rounded-md border border-dashed border-[var(--app-border)] hover:border-[var(--app-accent)]/80 bg-[var(--app-panel)] shadow-xs transition-colors focus-within:border-[var(--app-accent)] focus-within:ring-2 focus-within:ring-[var(--app-accent)]/30"
      >
        <div className="flex items-center justify-between px-3 py-1.5">
          <div className="flex flex-1 items-center gap-2 min-w-0">
            <Plus className="h-3.5 w-3.5 text-[var(--app-muted)] shrink-0" />
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder={`New task in "${targetList?.name || currentListName}"...`}
              className="flex-1 bg-transparent text-xs sm:text-sm text-[var(--app-text)] placeholder-[var(--app-muted)]/70 focus:outline-none"
            />
          </div>

          {/* Right-side Controls: Date and Menu Dropdown */}
          <div className="flex items-center gap-1 shrink-0 ml-2">
            {/* Calendar Trigger */}
            <div className="relative" ref={datePickerContainerRef}>
              <button
                type="button"
                onClick={() => setShowDatePicker(!showDatePicker)}
                className={cn(
                  "flex h-6.5 w-6.5 items-center justify-center rounded-[4px] transition-colors cursor-pointer",
                  dueDate
                    ? "text-[var(--app-accent-text)] bg-[var(--app-accent)]/15"
                    : "text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]"
                )}
                title="Set date"
              >
                <Calendar className="h-3.5 w-3.5" />
              </button>

              {/* Date Picker Popover */}
              {showDatePicker && (
                <div className="absolute right-0 top-full mt-2 z-50">
                  <TaskDatePickerPopover
                    dueDate={dueDate}
                    endDate={endDate}
                    dueTime={dueTime}
                    endTime={endTime}
                    onSelect={(d, dt, ed, et) => {
                      manual.current.add("dueDate");
                      setDueDate(d);
                      setDueTime(dt);
                      setEndDate(ed || null);
                      setEndTime(et || null);
                      setShowDatePicker(false);
                    }}
                    onClose={() => setShowDatePicker(false)}
                  />
                </div>
              )}
            </div>

            {/* Options Dropdown */}
            <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-[4px] text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] transition-colors cursor-pointer"
                  title="Task options"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 bg-[var(--app-panel)] border-[var(--app-border)] text-[var(--app-text)] p-2 shadow-[0_4px_16px_rgba(15,15,15,0.1),0_0_0_1px_rgba(15,15,15,0.08)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.08)]"
              >
                {/* Priority Flags Header */}
                <div className="px-2 py-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--app-muted)] mb-1.5">
                    Priority
                  </span>
                  <div className="flex items-center justify-between gap-1">
                    {[
                      { level: 3, label: "High", color: "text-[#e03e3e]", bg: "hover:bg-[#e03e3e]/15" },
                      { level: 2, label: "Medium", color: "text-[#dfab01]", bg: "hover:bg-[#dfab01]/15" },
                      { level: 1, label: "Low", color: "text-[#2383e2]", bg: "hover:bg-[#2383e2]/15" },
                      { level: 0, label: "None", color: "text-[var(--app-muted)]", bg: "hover:bg-[var(--app-hover)]" },
                    ].map((p) => (
                      <button
                        key={p.level}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          manual.current.add("priority");
                          setPriority(p.level);
                        }}
                        title={`${p.label} Priority`}
                        className={cn(
                          "flex h-7 w-10 items-center justify-center rounded-[4px] border transition-colors cursor-pointer",
                          p.color,
                          p.bg,
                          priority === p.level
                            ? "border-[var(--app-accent)] bg-[var(--app-accent)]/10 font-bold"
                            : "border-transparent"
                        )}
                      >
                        <Flag className={cn("h-3.5 w-3.5", p.level > 0 && "fill-current")} />
                      </button>
                    ))}
                  </div>
                </div>

                <DropdownMenuSeparator className="bg-[var(--app-border)] my-1" />

                {/* List Selector Submenu */}
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="cursor-pointer">
                    <Folder className="h-4 w-4 mr-2" style={{ color: targetList?.color || undefined }} />
                    <span className="truncate flex-1">{targetList?.name || "Inbox"}</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="bg-[var(--app-panel)] border-[var(--app-border)] text-[var(--app-text)] min-w-36">
                    <DropdownMenuItem
                      onSelect={(e) => {
                        e.preventDefault();
                        setListId(null);
                        setGroupId(null);
                      }}
                      className="cursor-pointer"
                    >
                      <Folder className="h-3.5 w-3.5 mr-2 text-slate-400" />
                      <span>Inbox</span>
                      {!listId && <Check className="h-3.5 w-3.5 text-emerald-500 ml-auto" />}
                    </DropdownMenuItem>
                    {lists.map((l) => (
                      <DropdownMenuItem
                        key={l.id}
                        onSelect={(e) => {
                          e.preventDefault();
                          setListId(l.id);
                          setGroupId(null);
                        }}
                        className="cursor-pointer flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: l.color || "#4772fa" }}
                          />
                          <span>{l.name}</span>
                        </span>
                        {listId === l.id && <Check className="h-3.5 w-3.5 text-emerald-500" />}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>

                {/* Group Selector Submenu */}
                {availableGroups.length > 0 && (
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="cursor-pointer">
                      <Folder className="h-4 w-4 mr-2" style={{ color: targetGroup?.color || undefined }} />
                      <span className="truncate flex-1">{targetGroup ? `Group: ${targetGroup.name}` : "Group: None"}</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="bg-[var(--app-panel)] border-[var(--app-border)] text-[var(--app-text)] min-w-36">
                      <DropdownMenuItem
                        onSelect={(e) => {
                          e.preventDefault();
                          setGroupId(null);
                        }}
                        className="cursor-pointer flex items-center justify-between"
                      >
                        <span>None (Ungrouped)</span>
                        {!groupId && <Check className="h-3.5 w-3.5 text-emerald-500" />}
                      </DropdownMenuItem>
                      {availableGroups.map((g) => (
                        <DropdownMenuItem
                          key={g.id}
                          onSelect={(e) => {
                            e.preventDefault();
                            setGroupId(g.id);
                          }}
                          className="cursor-pointer flex items-center justify-between"
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ backgroundColor: g.color || "#4772fa" }}
                            />
                            <span>{g.name}</span>
                          </span>
                          {groupId === g.id && <Check className="h-3.5 w-3.5 text-emerald-500" />}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                )}

                {/* Tags Submenu */}
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="cursor-pointer">
                    <TagIcon className="h-4 w-4 mr-2" />
                    <span>Tags</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="bg-[var(--app-panel)] border-[var(--app-border)] text-[var(--app-text)] min-w-44 p-1.5">
                    {/* Tag Search & Quick Create Input */}
                    <div
                      className="flex items-center gap-1.5 px-2 py-1 rounded-[4px] bg-[var(--app-panel)] border border-[var(--app-border)] mb-1.5"
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                    >
                      <TagIcon className="h-3.5 w-3.5 text-[var(--app-muted)] shrink-0" />
                      <input
                        type="text"
                        value={tagSearch}
                        onChange={(e) => setTagSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && tagSearch.trim()) {
                            e.preventDefault();
                            e.stopPropagation();
                            handleCreateDraftTag();
                          }
                        }}
                        placeholder="Find or create tag..."
                        className="w-full bg-transparent text-xs text-[var(--app-text)] placeholder-[var(--app-muted)] focus:outline-none"
                      />
                    </div>

                    {tagSearch.trim() &&
                      !allAvailableTags.some(
                        (t) => t.name.toLowerCase() === tagSearch.trim().toLowerCase()
                      ) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleCreateDraftTag();
                          }}
                          className="w-full flex items-center gap-1.5 px-2 py-1 mb-1.5 rounded-[4px] text-xs font-medium text-[var(--app-accent-text)] bg-[var(--app-accent)]/10 hover:bg-[var(--app-accent)]/20 transition-colors text-left cursor-pointer"
                        >
                          <Plus className="h-3 w-3 shrink-0" />
                          <span className="truncate">Create &quot;{tagSearch.trim()}&quot;</span>
                        </button>
                      )}

                    <div className="max-h-48 overflow-y-auto space-y-0.5">
                      {allAvailableTags.length === 0 ? (
                        <div className="p-2 app-meta text-[var(--app-muted)]">No tags yet</div>
                      ) : (
                        allAvailableTags.map((t) => {
                          const isSelected = selectedTagIds.includes(t.id);
                          return (
                            <DropdownMenuItem
                              key={t.id}
                              onSelect={(e) => {
                                e.preventDefault();
                                setSelectedTagIds((prev) =>
                                  isSelected ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                                );
                              }}
                              className="cursor-pointer flex items-center justify-between"
                            >
                              <span className="flex items-center gap-1.5 truncate">
                                <span
                                  className="h-2 w-2 rounded-full shrink-0"
                                  style={{ backgroundColor: t.color || "#4772fa" }}
                                />
                                <span className="truncate">{t.name}</span>
                              </span>
                              {isSelected && <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />}
                            </DropdownMenuItem>
                          );
                        })
                      )}
                    </div>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>

                {/* Action items */}
                <DropdownMenuItem
                  onSelect={(e) => e.preventDefault()}
                  className="cursor-pointer text-[var(--app-muted)]"
                >
                  <Paperclip className="h-4 w-4 mr-2" />
                  <span>Attachment</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onSelect={(e) => e.preventDefault()}
                  className="cursor-pointer text-[var(--app-muted)]"
                >
                  <Bookmark className="h-4 w-4 mr-2" />
                  <span>Add from Template</span>
                </DropdownMenuItem>

                <DropdownMenuItem
                  onSelect={(e) => e.preventDefault()}
                  className="cursor-pointer text-[var(--app-muted)]"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  <span>Convert to Note</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Selected Properties Display on the Left Side Below Title */}
        {(dueDate ||
          priority > 0 ||
          (targetList && targetList.id !== "inbox") ||
          targetGroup ||
          selectedTagIds.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 px-3 pb-2 pt-0.5 border-t border-[var(--app-border)]/50">
            {/* Belonging Group (Notion rounded border style) */}
            {targetGroup && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium border transition-colors"
                style={{
                  backgroundColor: `${targetGroup.color || "#4772fa"}20`,
                  borderColor: `${targetGroup.color || "#4772fa"}40`,
                  color: targetGroup.color || "var(--app-text)",
                }}
              >
                <Folder className="h-2.5 w-2.5" />
                <span>{targetGroup.name}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setGroupId(null);
                  }}
                  className="opacity-70 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                  title="Remove group"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            )}

            {/* List Chip */}
            {targetList && targetList.id !== "inbox" && (
              <span
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium border bg-[var(--app-panel-alt)]/60"
                style={{ color: targetList.color || undefined }}
              >
                <Folder className="h-2.5 w-2.5" />
                <span>{targetList.name}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setListId(null);
                  }}
                  className="opacity-70 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                  title="Remove list"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            )}

            {/* Due Date Chip */}
            {dueDate && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--app-accent)]/15 border border-[var(--app-accent)]/20 px-1.5 py-0.5 text-[11px] font-medium text-[var(--app-accent-text)]">
                <Calendar className="h-2.5 w-2.5" />
                <span>
                  {endDate && endDate !== dueDate ? (
                    <>
                      {formatShortDate(dueDate)} – {formatShortDate(endDate)}
                    </>
                  ) : (
                    <>
                      {dueDate === today ? "Today" : dueDate === tomorrow ? "Tomorrow" : formatShortDate(dueDate)}
                      {dueTime && <span className="ml-1 opacity-75 font-mono">@{dueTime}</span>}
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDueDate(null);
                    setEndDate(null);
                    setDueTime(null);
                    setEndTime(null);
                    manual.current.add("dueDate");
                  }}
                  className="opacity-70 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                  title="Remove date"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            )}

            {/* Priority Flag Chip */}
            {priority > 0 && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium border",
                  priority === 3
                    ? "bg-[#e03e3e]/15 border-[#e03e3e]/30 text-[#e03e3e]"
                    : priority === 2
                    ? "bg-[#dfab01]/15 border-[#dfab01]/30 text-[#dfab01]"
                    : "bg-[#2383e2]/15 border-[#2383e2]/30 text-[#2383e2]"
                )}
              >
                <Flag className="h-2.5 w-2.5 fill-current" />
                <span>{priority === 3 ? "High" : priority === 2 ? "Medium" : "Low"}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPriority(0);
                    manual.current.add("priority");
                  }}
                  className="opacity-70 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                  title="Remove priority"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            )}

            {/* Tag Chips */}
            {selectedTags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium border"
                style={{
                  backgroundColor: `${tag.color || "#4772fa"}15`,
                  borderColor: `${tag.color || "#4772fa"}30`,
                  color: tag.color || "#4772fa",
                }}
              >
                <span>#{tag.name}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTagIds((prev) => prev.filter((id) => id !== tag.id));
                  }}
                  className="opacity-70 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                  title="Remove tag"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </form>

      {/* Natural Language Understood Preview Bar */}
      {(parsed.dueDate ||
        parsed.dueTime ||
        parsed.recurrence ||
        (parsed.priority !== null && parsed.priority !== undefined) ||
        parsed.tags?.length ||
        parsed.durationMinutes) && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 app-meta animate-in fade-in duration-150">
          <span className="flex items-center gap-1 font-bold uppercase tracking-wider text-[var(--app-muted)]">
            <Wand2 className="h-3 w-3" />
            Understood
          </span>
          {parsed.dueDate && (
            <span className="rounded-md bg-[var(--app-accent)]/10 px-1.5 py-0.5 font-semibold text-[var(--app-accent-text)]">
              {parsed.dueDate}
            </span>
          )}
          {parsed.dueTime && (
            <span className="rounded-md bg-[var(--app-accent)]/10 px-1.5 py-0.5 font-semibold text-[var(--app-accent-text)]">
              {parsed.dueTime}
            </span>
          )}
          {parsed.recurrence && parsed.recurrence !== "NONE" && (
            <span className="flex items-center gap-1 rounded-md bg-violet-500/10 px-1.5 py-0.5 font-semibold text-violet-500">
              <Repeat className="h-3 w-3" />
              {parsed.recurrence.toLowerCase()}
              {parsed.recurrenceInterval && parsed.recurrenceInterval > 1
                ? ` ×${parsed.recurrenceInterval}`
                : ""}
            </span>
          )}
          {parsed.priority !== null && parsed.priority !== undefined && (
            <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 font-semibold text-amber-500">
              P{parsed.priority}
            </span>
          )}
          {parsed.tags?.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-indigo-500/10 px-1.5 py-0.5 font-semibold text-indigo-500"
            >
              #{tag}
            </span>
          ))}
          {parsed.durationMinutes ? (
            <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 font-semibold text-emerald-500">
              {parsed.durationMinutes}m
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
