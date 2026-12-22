"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  X,
  Check,
  Flame,
  Pencil,
  Timer,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  SkipForward,
  Dumbbell,
  BookOpen,
  Droplets,
  Heart,
  Coffee,
  Smile,
  Target,
  Sparkles,
  Footprints,
  Moon,
  Sun,
  Activity,
} from "lucide-react";
import { Habit, HabitLog } from "@/hooks/use-workspace";
import { getTodayISO, formatShortDate } from "@/lib/date-utils";
import { useWorkspaceContext } from "@/context/workspace-context";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<string, React.ReactNode> = {
  Flame: <Flame className="h-4 w-4" />,
  Dumbbell: <Dumbbell className="h-4 w-4" />,
  BookOpen: <BookOpen className="h-4 w-4" />,
  Droplets: <Droplets className="h-4 w-4" />,
  Heart: <Heart className="h-4 w-4" />,
  Coffee: <Coffee className="h-4 w-4" />,
  Smile: <Smile className="h-4 w-4" />,
  Target: <Target className="h-4 w-4" />,
  Sparkles: <Sparkles className="h-4 w-4" />,
  Footprints: <Footprints className="h-4 w-4" />,
  Sun: <Sun className="h-4 w-4" />,
  Moon: <Moon className="h-4 w-4" />,
  Activity: <Activity className="h-4 w-4" />,
};

interface HabitInspectorProps {
  habit: Habit;
  onClose: () => void;
  onToggleCheck: (params: { habitId: string; date: string }) => void;
  onLogValue: (params: { habitId: string; date: string; value: number; note?: string }) => Promise<unknown>;
  onSkip: (params: { habitId: string; date: string; note?: string }) => Promise<unknown>;
  onEdit: (habit: Habit) => void;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}`;
}

function formatMonthTitle(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function HabitInspector({
  habit,
  onClose,
  onToggleCheck,
  onLogValue,
  onSkip,
  onEdit,
}: HabitInspectorProps) {
  const router = useRouter();
  const context = useWorkspaceContext();
  const today = getTodayISO();
  const currentMonth = today.slice(0, 7);

  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [numericDraft, setNumericDraft] = useState<{ date: string; value: string } | null>(null);

  const isNumeric = habit.goalType === "NUMERIC";
  const targetVal = habit.goalValue || 1;
  const accentColor = habit.color || "#2383e2";

  const handleMonthChange = (delta: number) => {
    const nextMonth = shiftMonth(selectedMonth, delta);
    setSelectedMonth(nextMonth);
    setSelectedDate(nextMonth === currentMonth ? today : `${nextMonth}-01`);
    setNumericDraft(null);
  };

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const monthLogsQuery = useQuery<HabitLog[]>({
    queryKey: ["habit-month-logs", habit.id, selectedMonth],
    queryFn: async () => {
      const res = await fetch(`/api/habits/${habit.id}?month=${selectedMonth}`);
      if (!res.ok) throw new Error("Failed to load monthly logs");
      const data = await res.json();
      return data.logs || [];
    },
    initialData: () => {
      const matching = (habit.logs || []).filter((l) => l.date.startsWith(selectedMonth));
      return matching.length > 0 && selectedMonth === currentMonth ? matching : undefined;
    },
  });

  // Merge query logs with habit.logs for the current month so optimistic updates reflect at 0ms
  const logsByDate = useMemo(() => {
    const map = new Map<string, HabitLog>();
    (monthLogsQuery.data || []).forEach((l) => {
      if (l.date.startsWith(selectedMonth)) {
        map.set(l.date, l);
      }
    });
    if (selectedMonth === currentMonth) {
      (habit.logs || []).forEach((l) => {
        if (l.date.startsWith(selectedMonth) && !map.has(l.date)) {
          map.set(l.date, l);
        }
      });
    }
    return map;
  }, [monthLogsQuery.data, habit.logs, selectedMonth, currentMonth]);

  const selectedDayLog = logsByDate.get(selectedDate);
  const selectedDayValue = selectedDayLog?.value ?? (selectedDayLog?.completed ? targetVal : 0);
  const numericInput =
    numericDraft && numericDraft.date === selectedDate
      ? numericDraft.value
      : String(selectedDayValue);

  // Calendar grid metadata for selectedMonth
  const calendarData = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const firstDay = new Date(year, month - 1, 1);
    // Monday = 0, ..., Sunday = 6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const days: {
      dayNum: number;
      iso: string;
      isToday: boolean;
      isFuture: boolean;
      log?: HabitLog;
    }[] = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${selectedMonth}-${pad2(d)}`;
      days.push({
        dayNum: d,
        iso,
        isToday: iso === today,
        isFuture: iso > today,
        log: logsByDate.get(iso),
      });
    }

    return { daysInMonth, startOffset, days };
  }, [selectedMonth, today, logsByDate]);

  // Monthly KPI stats
  const stats = useMemo(() => {
    const eligibleDays =
      selectedMonth === currentMonth
        ? Number(today.split("-")[2])
        : calendarData.daysInMonth;

    let completedCount = 0;
    let skippedCount = 0;
    let totalVolume = 0;
    let bestStreakInMonth = 0;
    let runningStreak = 0;

    for (const day of calendarData.days) {
      if (day.isFuture) break;
      const log = day.log;
      const isDone = Boolean(
        log &&
          (isNumeric
            ? (log.value ?? 0) >= targetVal || log.completed
            : log.completed || log.status === "COMPLETED")
      );
      const isSkipped = log?.status === "SKIPPED";

      if (isDone) {
        completedCount++;
        runningStreak++;
        if (runningStreak > bestStreakInMonth) bestStreakInMonth = runningStreak;
      } else if (isSkipped) {
        skippedCount++;
      } else {
        runningStreak = 0;
      }

      if (isNumeric && log?.value) {
        totalVolume += log.value;
      } else if (isNumeric && isDone) {
        totalVolume += targetVal;
      }
    }

    const monthlyTargetDays =
      habit.frequency === "DAILY"
        ? calendarData.daysInMonth
        : Math.max(1, Math.round(((habit.targetDays || 1) / 7) * calendarData.daysInMonth));

    const completionRate =
      monthlyTargetDays > 0
        ? Math.min(100, Math.round((completedCount / monthlyTargetDays) * 100))
        : 0;
    const avgPerDay =
      eligibleDays > 0 ? (totalVolume / eligibleDays).toFixed(1) : "0";

    return {
      eligibleDays,
      monthlyTargetDays,
      completedCount,
      skippedCount,
      completionRate,
      bestStreakInMonth,
      totalVolume,
      avgPerDay,
    };
  }, [calendarData, selectedMonth, currentMonth, today, isNumeric, targetVal, habit.frequency, habit.targetDays]);

  const handleStartFocus = () => {
    if (context?.setActiveModule) {
      context.setActiveModule("pomodoro");
    }
    router.push(`/pomodoro?habitId=${habit.id}`);
  };

  const handleDayClick = (iso: string, isFuture: boolean) => {
    if (isFuture) return;
    if (isNumeric) {
      setSelectedDate(iso);
    } else {
      onToggleCheck({ habitId: habit.id, date: iso });
    }
  };

  const handleNumericSave = (nextValue: number) => {
    const clamped = Math.max(0, nextValue);
    setNumericDraft({ date: selectedDate, value: String(clamped) });
    onLogValue({ habitId: habit.id, date: selectedDate, value: clamped });
  };

  const isSelectedDayDone = Boolean(
    selectedDayLog &&
      (isNumeric
        ? (selectedDayLog.value ?? 0) >= targetVal || selectedDayLog.completed
        : selectedDayLog.completed || selectedDayLog.status === "COMPLETED")
  );

  return (
    <>
      {/* Mobile backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 lg:hidden animate-in fade-in duration-150"
      />

      <aside className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] max-w-full lg:relative lg:inset-auto lg:z-20 lg:w-80 xl:w-96 flex flex-col h-full border-l border-[var(--app-border)] bg-[var(--app-panel)] flex-shrink-0 animate-in slide-in-from-right duration-200">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-2.5 border-b border-[var(--app-border)] px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[6px] text-white shadow-xs"
              style={{ backgroundColor: accentColor }}
            >
              {ICON_MAP[habit.icon] || <Flame className="h-4 w-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-[var(--app-text)] truncate">
                {habit.title}
              </h2>
              <p className="text-[11px] text-[var(--app-muted)] truncate mt-0.5">
                {habit.frequency === "DAILY" ? "Daily" : `${habit.targetDays}x/week`}
                {isNumeric ? ` · Target ${targetVal} ${habit.goalUnit || "units"}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={handleStartFocus}
              title="Start Focus session"
              className="rounded-[4px] p-1.5 text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)] transition-colors cursor-pointer"
            >
              <Timer className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onEdit(habit)}
              title="Edit habit"
              className="rounded-[4px] p-1.5 text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)] transition-colors cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close panel (Esc)"
              className="rounded-[4px] p-1.5 text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
          {/* Month Switcher */}
          <div className="flex items-center justify-between rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel-alt)]/50 px-2 py-1.5">
            <button
              type="button"
              onClick={() => handleMonthChange(-1)}
              title="Previous month"
              className="rounded-[4px] p-1 text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="text-xs font-semibold text-[var(--app-text)]">
              {formatMonthTitle(selectedMonth)}
            </span>

            <button
              type="button"
              disabled={selectedMonth >= currentMonth}
              onClick={() => handleMonthChange(1)}
              title="Next month"
              className={cn(
                "rounded-[4px] p-1 transition-colors",
                selectedMonth >= currentMonth
                  ? "text-[var(--app-muted)]/30 cursor-not-allowed"
                  : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)] cursor-pointer"
              )}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* 2x2 Monthly KPI Stats Grid */}
          <div className="grid grid-cols-2 gap-2">
            {/* Completion Rate */}
            <div className="rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel-alt)]/30 p-2.5">
              <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--app-muted)]">
                Completion
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-lg font-semibold font-mono tabular-nums text-[var(--app-text)]">
                  {stats.completionRate}%
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--app-panel-alt)] border border-[var(--app-border)]/40">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${stats.completionRate}%`,
                    backgroundColor: accentColor,
                  }}
                />
              </div>
            </div>

            {/* Days Completed */}
            <div className="rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel-alt)]/30 p-2.5">
              <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--app-muted)]">
                Days Done
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-lg font-semibold font-mono tabular-nums text-[var(--app-text)]">
                  {stats.completedCount}
                </span>
                <span className="text-xs font-mono tabular-nums text-[var(--app-muted)]">
                  / {stats.monthlyTargetDays}
                </span>
              </div>
              <span className="text-[10px] text-[var(--app-muted)] mt-0.5 block">
                Monthly target · {habit.frequency === "DAILY" ? "Daily" : `${habit.targetDays}x/wk`}
              </span>
            </div>

            {/* Month Best Streak */}
            <div className="rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel-alt)]/30 p-2.5">
              <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--app-muted)]">
                Best Streak
              </span>
              <div className="mt-1 flex items-center gap-1 text-amber-500">
                <Flame className="h-4 w-4 fill-current shrink-0" />
                <span className="text-lg font-semibold font-mono tabular-nums">
                  {stats.bestStreakInMonth}
                </span>
                <span className="text-[11px] font-normal text-[var(--app-muted)]">days</span>
              </div>
              <span className="text-[10px] text-[var(--app-muted)] mt-0.5 block">
                Current: {habit.streak}d overall
              </span>
            </div>

            {/* Skipped OR Numeric Volume */}
            {isNumeric ? (
              <div className="rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel-alt)]/30 p-2.5">
                <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--app-muted)]">
                  Total Volume
                </span>
                <div className="mt-1 flex items-baseline gap-1 truncate">
                  <span className="text-lg font-semibold font-mono tabular-nums text-[var(--app-text)]">
                    {stats.totalVolume}
                  </span>
                  <span className="text-[11px] text-[var(--app-muted)] truncate">
                    {habit.goalUnit || "units"}
                  </span>
                </div>
                <span className="text-[10px] text-[var(--app-muted)] mt-0.5 block">
                  Avg {stats.avgPerDay} / day
                </span>
              </div>
            ) : (
              <div className="rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel-alt)]/30 p-2.5">
                <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--app-muted)]">
                  Skipped
                </span>
                <div className="mt-1 flex items-baseline gap-1">
                  <span
                    className={cn(
                      "text-lg font-semibold font-mono tabular-nums",
                      stats.skippedCount > 0 ? "text-amber-500" : "text-[var(--app-text)]"
                    )}
                  >
                    {stats.skippedCount}
                  </span>
                  <span className="text-[11px] text-[var(--app-muted)]">days</span>
                </div>
                <span className="text-[10px] text-[var(--app-muted)] mt-0.5 block">
                  Streak protected
                </span>
              </div>
            )}
          </div>

          {/* Monthly Checklist Calendar */}
          <div className="rounded-[8px] border border-[var(--app-border)] bg-[var(--app-panel-alt)]/20 p-3">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold text-[var(--app-text)]">
                Monthly Checklist
              </h3>
              <span className="text-[10px] text-[var(--app-muted)]">
                {isNumeric ? "Select a day to log" : "Click a day to toggle"}
              </span>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1.5 mb-1.5 text-center">
              {["M", "T", "W", "T", "F", "S", "S"].map((label, idx) => (
                <span
                  key={idx}
                  className="text-[10px] font-semibold text-[var(--app-muted)] py-0.5"
                >
                  {label}
                </span>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: calendarData.startOffset }).map((_, idx) => (
                <div key={`empty-${idx}`} className="aspect-square" />
              ))}

              {calendarData.days.map((day) => {
                const log = day.log;
                const isDone = Boolean(
                  log &&
                    (isNumeric
                      ? (log.value ?? 0) >= targetVal || log.completed
                      : log.completed || log.status === "COMPLETED")
                );
                const isSkipped = log?.status === "SKIPPED";
                const isPartial =
                  isNumeric && !isDone && !isSkipped && (log?.value ?? 0) > 0;
                const isSelected = isNumeric && selectedDate === day.iso;

                return (
                  <button
                    key={day.iso}
                    type="button"
                    disabled={day.isFuture}
                    onClick={() => handleDayClick(day.iso, day.isFuture)}
                    title={
                      day.isFuture
                        ? `${day.iso} (Future)`
                        : isDone
                        ? `${day.iso} · Completed${isNumeric && log?.value != null ? ` (${log.value} ${habit.goalUnit || ""})` : ""}`
                        : isSkipped
                        ? `${day.iso} · Skipped`
                        : isPartial
                        ? `${day.iso} · ${log?.value}/${targetVal} ${habit.goalUnit || ""}`
                        : `${day.iso} · Not logged`
                    }
                    className={cn(
                      "relative aspect-square flex flex-col items-center justify-center rounded-[6px] border text-[11px] font-mono tabular-nums transition-all select-none",
                      day.isFuture
                        ? "opacity-30 cursor-not-allowed border-[var(--app-border)]/50 bg-[var(--app-panel-alt)]/30 text-[var(--app-muted)]"
                        : isDone
                        ? "border-transparent text-white font-semibold shadow-xs cursor-pointer active:scale-95"
                        : isSkipped
                        ? "border-amber-500/50 bg-amber-500/10 text-amber-500 cursor-pointer active:scale-95"
                        : isPartial
                        ? "border-[var(--app-accent)]/50 bg-[var(--app-accent)]/10 text-[var(--app-text)] font-medium cursor-pointer active:scale-95"
                        : "border-[var(--app-border)] bg-[var(--app-panel)] text-[var(--app-text)] hover:border-[var(--app-accent)]/60 hover:bg-[var(--app-hover)]/40 cursor-pointer active:scale-95",
                      day.isToday &&
                        "ring-2 ring-[var(--app-accent)] ring-offset-1 ring-offset-[var(--app-panel)]",
                      isSelected &&
                        !day.isToday &&
                        "ring-2 ring-[var(--app-text)]/70 ring-offset-1 ring-offset-[var(--app-panel)]"
                    )}
                    style={{
                      backgroundColor: isDone ? accentColor : undefined,
                    }}
                  >
                    <span>{day.dayNum}</span>
                    {isDone && (
                      <Check className="h-2.5 w-2.5 stroke-[3] opacity-90 -mt-0.5" />
                    )}
                    {isSkipped && (
                      <Minus className="h-2.5 w-2.5 stroke-[2.5] -mt-0.5" />
                    )}
                    {isPartial && (
                      <span
                        className="h-1 w-1 rounded-full mt-0.5"
                        style={{ backgroundColor: accentColor }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Compact Legend */}
            <div className="mt-3 pt-2.5 border-t border-[var(--app-border)]/60 flex items-center justify-between text-[10px] text-[var(--app-muted)]">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span
                    className="h-2.5 w-2.5 rounded-[3px] inline-block"
                    style={{ backgroundColor: accentColor }}
                  />
                  Done
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[3px] border border-amber-500/60 bg-amber-500/15 inline-block" />
                  Skipped
                </span>
                {isNumeric && (
                  <span className="flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-[3px] border border-[var(--app-accent)]/60 bg-[var(--app-accent)]/15 inline-block" />
                    Partial
                  </span>
                )}
              </div>
              {monthLogsQuery.isFetching && !monthLogsQuery.data && (
                <span>Loading…</span>
              )}
            </div>
          </div>

          {/* Inline Numeric Day Logger (for Numeric Habits) */}
          {isNumeric && selectedDate <= today && (
            <div className="rounded-[8px] border border-[var(--app-border)] bg-[var(--app-panel-alt)]/30 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-[var(--app-text)]">
                    {selectedDate === today ? "Today" : formatShortDate(selectedDate)}
                  </span>
                  <span className="text-[11px] text-[var(--app-muted)] ml-1.5 font-mono tabular-nums">
                    ({selectedDayLog?.value ?? (isSelectedDayDone ? targetVal : 0)} / {targetVal}{" "}
                    {habit.goalUnit || ""})
                  </span>
                </div>
                {!isSelectedDayDone && (
                  <button
                    type="button"
                    onClick={() => handleNumericSave(targetVal)}
                    className="rounded-[4px] bg-[var(--app-accent)] px-2 py-1 text-[11px] font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Goal Met
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleNumericSave(
                      (Number(numericInput) || 0) - 1
                    )
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] text-[var(--app-text)] hover:bg-[var(--app-hover)] transition-colors cursor-pointer"
                  title="Decrease by 1"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>

                <input
                  type="number"
                  min={0}
                  step="any"
                  value={numericInput}
                  onChange={(e) => setNumericDraft({ date: selectedDate, value: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleNumericSave(Number(numericInput) || 0);
                    }
                  }}
                  className="h-8 flex-1 min-w-0 rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] px-2.5 text-center text-xs font-mono tabular-nums text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)]"
                />

                <button
                  type="button"
                  onClick={() =>
                    handleNumericSave(
                      (Number(numericInput) || 0) + 1
                    )
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] text-[var(--app-text)] hover:bg-[var(--app-hover)] transition-colors cursor-pointer"
                  title="Increase by 1"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleNumericSave(Number(numericInput) || 0)}
                  className="h-8 rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] px-2.5 text-xs font-medium text-[var(--app-text)] hover:border-[var(--app-accent)] transition-colors cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          )}

          {/* Quick Skip Today Action (if not done/skipped today) */}
          {habit.status === "ACTIVE" &&
            !habit.isCompletedToday &&
            !habit.isSkippedToday && (
              <button
                type="button"
                onClick={() => onSkip({ habitId: habit.id, date: today })}
                className="w-full flex items-center justify-center gap-1.5 rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel-alt)]/40 py-2 text-xs font-medium text-[var(--app-muted)] hover:text-amber-500 hover:border-amber-500/40 transition-colors cursor-pointer"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>Skip today (protect streak)</span>
              </button>
            )}
        </div>
      </aside>
    </>
  );
}
