"use client";

import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  CalendarPlus,
  Globe2,
  RefreshCw,
  Trash2,
  Link2,
  Clock,
  Palette,
  Folder,
  Check,
  LayoutGrid,
  CheckSquare,
  Calendar as CalendarIcon,
  Flame,
  Grid2x2,
  Timer,
  GanttChartSquare,
  BarChart3,
  TimerReset,
  Settings2,
} from "lucide-react";
import { CalendarSubscription, TaskList } from "@/hooks/use-workspace";
import { LIST_BACKGROUNDS, THEMES, getTheme } from "@/lib/themes";
import { notify } from "@/components/ui/toast";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { WorkspaceModule } from "./module-rail";

export interface SettingsViewProps {
  subscriptions: CalendarSubscription[];
  lists: TaskList[];
  timezone: string;
  themeId: string;
  sidebarModules?: string[];
  onAddSubscription: (input: {
    name: string;
    url: string;
    color?: string;
    listId?: string | null;
  }) => void | Promise<void>;
  onDeleteSubscription: (id: string) => void | Promise<void>;
  onSyncSubscription: (id: string) => void | Promise<void>;
  onUpdateSettings: (updates: { themeId?: string; timezone?: string; sidebarModules?: string[] }) => void | Promise<void>;
  onUpdateList: (list: {
    id: string;
    name?: string;
    color?: string;
    icon?: string;
    background?: string;
  }) => void | Promise<void>;
  onOpenThemePicker?: () => void;
  isSyncing?: boolean;
}

const DEFAULT_SIDEBAR_MODULES: WorkspaceModule[] = [
  "tasks",
  "calendar",
  "timeline",
  "habits",
  "matrix",
  "pomodoro",
  "countdown",
  "statistics",
  "settings",
];

const MODULE_OPTIONS: { id: WorkspaceModule; label: string; description: string; icon: React.ReactNode }[] = [
  { id: "tasks", label: "Tasks", description: "Inbox, grouped lists, tags, and custom filters", icon: <CheckSquare className="h-4 w-4 text-[var(--app-accent)]" /> },
  { id: "calendar", label: "Calendar", description: "Month, week, day, and agenda scheduling view", icon: <CalendarIcon className="h-4 w-4 text-[var(--app-accent)]" /> },
  { id: "timeline", label: "Timeline", description: "Gantt-style time blocking and schedule view", icon: <GanttChartSquare className="h-4 w-4 text-indigo-400" /> },
  { id: "habits", label: "Habits", description: "Daily routines, weekly targets, streaks, and heatmap", icon: <Flame className="h-4 w-4 text-amber-500" /> },
  { id: "matrix", label: "Eisenhower Matrix", description: "Urgent vs Important quadrant prioritization", icon: <Grid2x2 className="h-4 w-4 text-amber-400" /> },
  { id: "pomodoro", label: "Pomodoro Focus", description: "Focus timer sessions linked to tasks & habits", icon: <Timer className="h-4 w-4 text-rose-400" /> },
  { id: "countdown", label: "Countdowns", description: "Track milestones and upcoming deadlines", icon: <TimerReset className="h-4 w-4 text-rose-400" /> },
  { id: "statistics", label: "Statistics", description: "Productivity metrics and completion trends", icon: <BarChart3 className="h-4 w-4 text-emerald-400" /> },
  { id: "settings", label: "Settings", description: "Workspace preferences and configuration (always visible)", icon: <Settings2 className="h-4 w-4 text-sky-400" /> },
];

const TIMEZONES = [
  "UTC",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Europe/Madrid",
  "Europe/Moscow",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Australia/Sydney",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
];

export function SettingsView({
  subscriptions,
  lists,
  timezone,
  themeId,
  sidebarModules,
  onAddSubscription,
  onDeleteSubscription,
  onSyncSubscription,
  onUpdateSettings,
  onUpdateList,
  onOpenThemePicker,
  isSyncing,
}: SettingsViewProps) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [listId, setListId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const theme = getTheme(themeId);
  const currentSidebarModules = sidebarModules && sidebarModules.length > 0
    ? sidebarModules
    : DEFAULT_SIDEBAR_MODULES;

  const [optimisticModules, setOptimisticModules] = useState<string[]>(currentSidebarModules);

  useEffect(() => {
    setOptimisticModules(currentSidebarModules);
  }, [sidebarModules]);

  function handleToggleModule(moduleId: string, checked: boolean) {
    if (moduleId === "settings") return;
    const prev = optimisticModules;
    let next: string[];
    if (checked) {
      next = [...prev, moduleId];
    } else {
      next = prev.filter((id) => id !== moduleId);
    }
    if (!next.includes("settings")) {
      next.push("settings");
    }

    // 1. Instant optimistic update (0ms latency!)
    setOptimisticModules(next);

    // 2. Fire update in background
    Promise.resolve(onUpdateSettings({ sidebarModules: next }))
      .catch((err: any) => {
        // Rollback on failure
        setOptimisticModules(prev);
        notify.error("Failed to update sidebar", err?.message || "Please try again.");
      });
  }

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !url.trim()) {
      setError("A name and an ICS URL are required");
      return;
    }
    if (!/^https?:\/\//i.test(url.trim())) {
      setError("The URL must start with http:// or https://");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onAddSubscription({
        name: name.trim(),
        url: url.trim(),
        listId: listId || null,
      });
      setName("");
      setUrl("");
      setListId("");
    } catch (err: any) {
      setError(err?.message || "Could not subscribe to that calendar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex-1 space-y-3.5 overflow-y-auto pb-8">
      {/* Sidebar Navigation Modules */}
      <section className="rounded-[8px] border border-[var(--app-border)] bg-[var(--app-panel)] p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--app-text)]">
            <LayoutGrid className="h-4 w-4 text-[var(--app-accent)]" />
            Sidebar Navigation
          </h3>
          <span className="text-xs text-[var(--app-muted)]">
            Choose which sections appear in the left sidebar
          </span>
        </div>
        <p className="mb-4 text-xs text-[var(--app-muted)]">
          Show or hide workspace sections in the navigation rail. By default all pages are enabled, and Settings remains permanently accessible.
        </p>

        <FieldGroup className="grid gap-2.5 sm:grid-cols-2">
          {MODULE_OPTIONS.map((item) => {
            const isChecked = optimisticModules.includes(item.id);
            const isSettings = item.id === "settings";
            return (
              <div
                key={item.id}
                onClick={() => {
                  if (!isSettings) {
                    handleToggleModule(item.id, !isChecked);
                  }
                }}
                className={cn(
                  "group relative flex items-start gap-3 rounded-lg border p-3 transition-all select-none",
                  isSettings
                    ? "opacity-75 cursor-default bg-[var(--app-panel)] border-[var(--app-border)]"
                    : "cursor-pointer hover:border-[var(--app-accent)]/50 hover:bg-[var(--app-hover)]/40 active:scale-[0.99]",
                  isChecked
                    ? "border-[var(--app-accent)]/40 bg-[var(--app-accent-tag-bg)]/20 shadow-xs"
                    : "border-[var(--app-border)] bg-[var(--app-panel)]"
                )}
              >
                <div className="pt-0.5 pointer-events-none shrink-0">
                  <Checkbox
                    checked={isChecked}
                    disabled={isSettings}
                    tabIndex={-1}
                    aria-label={`Toggle ${item.label} in sidebar`}
                  />
                </div>
                <FieldContent className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {item.icon}
                    <FieldTitle className="text-xs font-semibold text-[var(--app-text)]">{item.label}</FieldTitle>
                    {isSettings && (
                      <span className="rounded bg-[var(--app-panel-alt)] px-1.5 py-0.2 text-[10px] text-[var(--app-muted)] font-normal border border-[var(--app-border)]">
                        Fixed
                      </span>
                    )}
                  </div>
                  <FieldDescription className="text-[11px] text-[var(--app-muted)] leading-tight mt-1">
                    {item.description}
                  </FieldDescription>
                </FieldContent>
              </div>
            );
          })}
        </FieldGroup>
      </section>

      {/* Subscribed calendars */}
      <section className="rounded-[8px] border border-[var(--app-border)] bg-[var(--app-panel)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--app-text)]">
            <Link2 className="h-4 w-4 text-[var(--app-accent)]" />
            Subscribed calendars
          </h3>
          <span className="text-xs text-[var(--app-muted)]">
            Import any public ICS feed as scheduled tasks
          </span>
        </div>

        {subscriptions.length === 0 ? (
          <p className="rounded-[4px] bg-[var(--app-hover)]/50 px-3 py-3 text-center text-xs text-[var(--app-muted)]">
            No calendars subscribed yet. Paste an .ics URL below to pull in its events.
          </p>
        ) : (
          <ul className="mb-3 space-y-1.5">
            {subscriptions.map((subscription) => (
              <li
                key={subscription.id}
                className="flex items-center gap-2 rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] px-3 py-2"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: subscription.color }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-[var(--app-text)]">
                    {subscription.name}
                  </span>
                  <span className="block truncate text-[11px] text-[var(--app-muted)]">
                    {subscription.url}
                    {subscription.lastSyncedAt
                      ? ` · synced ${new Date(subscription.lastSyncedAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : " · never synced"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onSyncSubscription(subscription.id)}
                  disabled={isSyncing}
                  title="Sync now"
                  aria-label={`Sync ${subscription.name}`}
                  className="rounded-[3px] p-1 text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSubscription(subscription.id)}
                  title="Remove subscription"
                  aria-label={`Remove ${subscription.name}`}
                  className="rounded-[3px] p-1 text-[var(--app-muted)] transition-colors hover:bg-[rgba(255,0,26,0.1)] hover:text-[#eb5757] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleSubscribe} className="space-y-2">
          <div className="grid gap-2 sm:grid-cols-[1fr_1.6fr_auto]">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Calendar name"
              aria-label="Calendar name"
              className="rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] px-2.5 py-1 text-xs text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus:border-[var(--app-accent)]"
            />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/calendar.ics"
              aria-label="ICS feed URL"
              className="rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] px-2.5 py-1 text-xs text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus:border-[var(--app-accent)]"
            />
            <select
              value={listId}
              onChange={(e) => setListId(e.target.value)}
              aria-label="Destination list"
              className="rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] px-2.5 py-1 text-xs text-[var(--app-text)] outline-none focus:border-[var(--app-accent)] cursor-pointer"
            >
              <option value="">Inbox</option>
              {lists.map((list) => (
                <option key={list.id} value={list.id}>
                  {list.name}
                </option>
              ))}
            </select>
          </div>
          {error && <p className="text-xs font-medium text-[#eb5757]">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 rounded-[4px] bg-[var(--app-accent)] hover:bg-[var(--app-accent)]/90 px-3 py-1 text-xs font-medium text-white transition-opacity disabled:opacity-50 cursor-pointer"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            {saving ? "Subscribing..." : "Subscribe"}
          </button>
        </form>
      </section>

      {/* Time zone */}
      <section className="rounded-[8px] border border-[var(--app-border)] bg-[var(--app-panel)] p-4">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--app-text)]">
          <Globe2 className="h-4 w-4 text-[var(--app-accent)]" />
          Time zone
        </h3>
        <p className="mb-2 text-xs text-[var(--app-muted)]">
          Schedules and reminders are planned in this zone so travelling does not shift your day.
        </p>
        <select
          value={timezone}
          onChange={(e) => onUpdateSettings({ timezone: e.target.value })}
          aria-label="Time zone"
          className="w-full max-w-xs rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] px-2.5 py-1 text-xs text-[var(--app-text)] outline-none focus:border-[var(--app-accent)] cursor-pointer"
        >
          {TIMEZONES.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--app-muted)] font-mono">
          <Clock className="h-3 w-3" />
          Local time right now:{" "}
          {new Date().toLocaleString("en-US", {
            timeZone: timezone,
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </p>
      </section>

      {/* Theme */}
      <section className="rounded-[8px] border border-[var(--app-border)] bg-[var(--app-panel)] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--app-text)]">
            <Palette className="h-4 w-4 text-[var(--app-accent)]" />
            Theme
          </h3>
          {onOpenThemePicker && (
            <button
              type="button"
              onClick={onOpenThemePicker}
              className="rounded-[4px] border border-[var(--app-border)] px-2.5 py-1 text-xs font-medium text-[var(--app-text)] transition-colors hover:bg-[var(--app-hover)] cursor-pointer"
            >
              Browse {THEMES.length} themes
            </button>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className="h-8 w-8 rounded-[4px] border border-[var(--app-border)]"
            style={{ background: theme.palette.accent }}
          />
          <div>
            <p className="text-xs font-semibold text-[var(--app-text)]">{theme.name}</p>
            <p className="text-[11px] capitalize text-[var(--app-muted)]">{theme.mode} mode</p>
          </div>
        </div>
      </section>

      {/* List backgrounds */}
      <section className="rounded-[8px] border border-[var(--app-border)] bg-[var(--app-panel)] p-4">
        <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold text-[var(--app-text)]">
          <Folder className="h-4 w-4 text-[var(--app-accent)]" />
          List backgrounds
        </h3>
        <p className="mb-3 text-xs text-[var(--app-muted)]">
          Give each list its own backdrop.
        </p>
        {lists.length === 0 ? (
          <p className="text-xs text-[var(--app-muted)]">Create a list to customise it.</p>
        ) : (
          <div className="space-y-2.5">
            {lists.map((list) => (
              <div key={list.id} className="flex items-center gap-3">
                <span className="w-28 truncate text-xs font-medium text-[var(--app-text)]">
                  {list.name}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {LIST_BACKGROUNDS.map((bg) => {
                    const active = ((list as any).background || "none") === bg.id;
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        title={bg.name}
                        aria-label={`${bg.name} background for ${list.name}`}
                        onClick={async () => {
                          try {
                            await onUpdateList({ id: list.id, background: bg.id });
                            notify.success("Backdrop updated", `${bg.name} set for ${list.name}`);
                          } catch (err: any) {
                            notify.error("Failed to update backdrop", err?.message || "Please try again.");
                          }
                        }}
                        style={{ background: bg.css }}
                        className={`h-6 w-8 rounded-[3px] border transition-all cursor-pointer ${
                          active
                            ? "border-[var(--app-accent)] ring-1 ring-[var(--app-accent)] scale-105 shadow-xs"
                            : "border-[var(--app-border)] hover:border-[var(--app-border-subtle)]"
                        }`}
                      >
                        {active && (
                          <span className="flex h-full items-center justify-center bg-black/15 rounded-xs">
                            <Check className="h-3 w-3 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
