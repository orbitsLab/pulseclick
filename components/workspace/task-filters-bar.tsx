"use client";

import React, { useState, useMemo, type ReactNode } from "react";
import { Filters } from "@/components/reui/filters/filters";
import {
  formatFilterDate,
  parseFilterDate,
  resolveFilterDate,
  toFilterDateValue,
  type FilterDateValue,
} from "@/components/reui/filters/filters-date";
import {
  createFilterQuery,
  createFilterRule,
} from "@/components/reui/filters/filters-query";
import type {
  FilterEditorProps,
  FilterField,
  FilterOperator,
  FilterOption,
  FilterQuery,
} from "@/components/reui/filters/filters-types";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/reui/badge";
import { cn } from "@/lib/utils";
import {
  Calendar as CalendarIcon,
  Flag,
  CircleDot,
  Folder,
  Tag as TagIcon,
  ArrowUpDown,
} from "lucide-react";
import { TaskList, Tag } from "@/hooks/use-workspace";

type DateValue = FilterDateValue | [FilterDateValue, FilterDateValue];

const isRange = (
  value: DateValue | undefined
): value is [FilterDateValue, FilterDateValue] => Array.isArray(value);

const DAY_GRID =
  "p-0 [--cell-size:28px] [&_.rdp-month]:gap-2 [&_tbody_tr]:mt-1";

function SingleDateBody({
  value,
  onValueChange,
  commit,
  cancel,
  autoFocusProps,
  field,
}: FilterEditorProps<DateValue>) {
  const current = isRange(value) ? value[0] : value;
  const [text, setText] = useState(() => formatFilterDate(current));
  const selected = resolveFilterDate(current) ?? undefined;

  return (
    <div className="flex flex-col gap-2 p-2">
      <Input
        {...autoFocusProps}
        value={text}
        placeholder="today, next friday..."
        aria-label={field.label}
        onChange={(event) => {
          setText(event.target.value);
          const parsed = parseFilterDate(event.target.value);
          if (parsed) onValueChange(parsed);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit(parseFilterDate(text) ?? current);
          }
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            cancel();
          }
        }}
      />

      <Calendar
        mode="single"
        className={DAY_GRID}
        selected={selected}
        defaultMonth={selected}
        onSelect={(date) => {
          if (date) commit(toFilterDateValue(date));
        }}
      />
    </div>
  );
}

const RANGE_PRESETS: [string, [FilterDateValue, FilterDateValue]][] = [
  [
    "Last 7 days",
    [
      { relative: { unit: "day", offset: -6 } },
      { relative: { unit: "day", offset: 0 } },
    ],
  ],
  [
    "Next 7 days",
    [
      { relative: { unit: "day", offset: 0 } },
      { relative: { unit: "day", offset: 6 } },
    ],
  ],
  [
    "Last 30 days",
    [
      { relative: { unit: "day", offset: -29 } },
      { relative: { unit: "day", offset: 0 } },
    ],
  ],
];

function DateRangeBody({
  value,
  onValueChange,
  commit,
  cancel,
  autoFocusProps,
  labels,
}: FilterEditorProps<DateValue>) {
  const tuple = isRange(value) ? value : undefined;
  const from = resolveFilterDate(tuple?.[0]) ?? undefined;
  const to = resolveFilterDate(tuple?.[1]) ?? undefined;

  return (
    <div className="flex flex-col gap-2 p-2">
      <div className="grid grid-cols-3 gap-1.5">
        {RANGE_PRESETS.map(([label, preset], index) => (
          <Button
            key={label}
            {...(index === 0 ? autoFocusProps : {})}
            variant="outline"
            size="sm"
            className="text-[11px] h-7 px-1.5"
            onClick={() => commit(preset)}
          >
            {label}
          </Button>
        ))}
      </div>

      <Calendar
        mode="range"
        numberOfMonths={2}
        className={DAY_GRID}
        selected={{ from, to }}
        defaultMonth={from}
        onSelect={(range) => {
          if (!range?.from) return;
          onValueChange([
            toFilterDateValue(range.from),
            toFilterDateValue(range.to ?? range.from),
          ]);
        }}
      />

      <div className="-mx-2 flex items-center justify-end gap-1.5 border-t px-2 pt-2">
        <Button variant="ghost" size="sm" onClick={cancel}>
          {labels.discard}
        </Button>
        <Button size="sm" disabled={!tuple} onClick={() => commit()}>
          {labels.apply}
        </Button>
      </div>
    </div>
  );
}

function DateEditor(props: FilterEditorProps<DateValue>) {
  return props.operator.arity === "range" ? (
    <DateRangeBody {...props} />
  ) : (
    <SingleDateBody {...props} />
  );
}

const dateOperators: FilterOperator[] = [
  { value: "is", label: "is", inverse: "is_not" },
  { value: "is_not", label: "is not", inverse: "is" },
  { value: "is_before", label: "is before", inverse: "is_on_or_after" },
  { value: "is_after", label: "is after", inverse: "is_on_or_before" },
  { value: "is_on_or_before", label: "is on or before", inverse: "is_after" },
  { value: "is_on_or_after", label: "is on or after", inverse: "is_before" },
  {
    value: "between",
    label: "is between",
    arity: "range",
    inverse: "not_between",
  },
  {
    value: "not_between",
    label: "is not between",
    arity: "range",
    inverse: "between",
  },
  { value: "empty", label: "is empty", arity: "none", inverse: "not_empty" },
  {
    value: "not_empty",
    label: "is not empty",
    arity: "none",
    inverse: "empty",
  },
];

const dateText = (
  value: unknown,
  valueRange: (from: string, to: string) => string
): string => {
  const typed = value as DateValue | undefined;
  if (isRange(typed)) {
    return valueRange(formatFilterDate(typed[0]), formatFilterDate(typed[1]));
  }
  return formatFilterDate(typed) || "Select time";
};

const PRIORITY_TONES: Record<string, { label: string; dot: string; badge: string }> = {
  high: {
    label: "High",
    dot: "bg-rose-500",
    badge: "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  medium: {
    label: "Medium",
    dot: "bg-amber-500",
    badge: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  low: {
    label: "Low",
    dot: "bg-blue-500",
    badge: "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  none: {
    label: "None",
    dot: "bg-zinc-400",
    badge: "border-zinc-500/20 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400",
  },
};

const STATUS_TONES: Record<string, { label: string; dot: string; badge: string }> = {
  open: {
    label: "Open / To Do",
    dot: "bg-sky-500",
    badge: "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  "in-progress": {
    label: "In Progress",
    dot: "bg-amber-500",
    badge: "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  done: {
    label: "Completed",
    dot: "bg-emerald-500",
    badge: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
};

export interface TaskFiltersBarProps {
  query: FilterQuery;
  onQueryChange: (query: FilterQuery) => void;
  lists?: TaskList[];
  tags?: Tag[];
  sortBy?: "default" | "date" | "priority" | "title";
  onSortByChange?: (sort: "default" | "date" | "priority" | "title") => void;
  className?: string;
}

export function TaskFiltersBar({
  query,
  onQueryChange,
  lists = [],
  tags = [],
  sortBy,
  onSortByChange,
  className,
}: TaskFiltersBarProps) {
  const fields = useMemo<FilterField[]>(() => {
    const listOptions: FilterOption[] = [
      {
        value: "inbox",
        label: "Inbox",
        icon: <Folder className="h-3.5 w-3.5 text-slate-400" />,
      },
      ...lists.map((l) => ({
        value: l.id,
        label: l.name,
        icon: (
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: l.color || "#4772fa" }}
          />
        ),
      })),
    ];

    const tagOptions: FilterOption[] = tags.map((t) => ({
      value: t.id,
      label: t.name,
      icon: (
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: t.color || "#4772fa" }}
        />
      ),
    }));

    return [
      {
        id: "dueDate",
        label: "Due Date",
        operators: dateOperators,
        defaultOperator: "is",
        editor: DateEditor,
        renderValue: ({ value, labels }) => dateText(value, labels.valueRange),
        valueText: ({ value, labels }) => dateText(value, labels.valueRange),
        icon: <CalendarIcon className="h-3.5 w-3.5" />,
      },
      {
        id: "priority",
        label: "Priority",
        type: "select",
        defaultOperator: "is",
        icon: <Flag className="h-3.5 w-3.5" />,
        options: Object.entries(PRIORITY_TONES).map(([val, t]) => ({
          value: val,
          label: t.label,
          icon: <span className={cn("size-2 shrink-0 rounded-full", t.dot)} />,
        })),
        renderValue: ({ value, options }) => {
          const valStr = String(value);
          const tone = PRIORITY_TONES[valStr];
          return (
            <Badge
              variant="outline"
              className={cn("px-1.5 py-0 text-[11px]", tone?.badge)}
            >
              {tone?.label || valStr}
            </Badge>
          );
        },
      },
      {
        id: "status",
        label: "Status",
        type: "select",
        defaultOperator: "is",
        icon: <CircleDot className="h-3.5 w-3.5" />,
        options: Object.entries(STATUS_TONES).map(([val, t]) => ({
          value: val,
          label: t.label,
          icon: <span className={cn("size-2 shrink-0 rounded-full", t.dot)} />,
        })),
        renderValue: ({ value }) => {
          const valStr = String(value);
          const tone = STATUS_TONES[valStr];
          return (
            <Badge
              variant="outline"
              className={cn("px-1.5 py-0 text-[11px]", tone?.badge)}
            >
              {tone?.label || valStr}
            </Badge>
          );
        },
      },
      {
        id: "list",
        label: "List",
        type: "select",
        defaultOperator: "is",
        icon: <Folder className="h-3.5 w-3.5" />,
        options: listOptions,
      },
      {
        id: "tags",
        label: "Tags",
        type: "multiselect",
        defaultOperator: "is_any_of",
        icon: <TagIcon className="h-3.5 w-3.5" />,
        options: tagOptions,
      },
    ];
  }, [lists, tags]);

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-2", className)}>
      <div className="flex-1 min-w-0">
        <Filters
          fields={fields}
          query={query}
          onQueryChange={onQueryChange}
          showClear
          size="sm"
        />
      </div>

      {sortBy !== undefined && onSortByChange && (
        <div className="flex items-center gap-1.5 shrink-0 px-2 py-1 rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] text-xs text-[var(--app-muted)]">
          <ArrowUpDown className="h-3.5 w-3.5" />
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as any)}
            className="bg-transparent text-xs text-[var(--app-text)] focus:outline-none cursor-pointer"
          >
            <option value="default">Default Sort</option>
            <option value="date">Due Date</option>
            <option value="priority">Priority</option>
            <option value="title">Title (A-Z)</option>
          </select>
        </div>
      )}
    </div>
  );
}
