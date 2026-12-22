"use client";

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useMemo } from "react";
import { playTaskCompleteSound, playPomodoroBellSound } from "@/lib/sound-utils";
import { getTodayISO } from "@/lib/date-utils";
import { notify } from "@/components/ui/toast";

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  completed: boolean;
  order: number;
}

export interface TaskTag {
  taskId: string;
  tagId: string;
  tag: {
    id: string;
    name: string;
    color: string;
  };
}

export interface TaskGroup {
  id: string;
  listId: string;
  userId?: string;
  name: string;
  color?: string | null;
  order: number;
  collapsed: boolean;
  _count?: { tasks: number };
}

export interface TaskList {
  id: string;
  name: string;
  color: string;
  icon?: string | null;
  background?: string | null;
  order: number;
  groups?: TaskGroup[];
  _count?: { tasks: number };
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  _count?: { tasks: number };
}

export interface Task {
  id: string;
  userId: string;
  listId?: string | null;
  groupId?: string | null;
  group?: TaskGroup | null;
  title: string;
  description?: string | null;
  completed: boolean;
  completedAt?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  priority: number; // 0: None, 1: Low, 2: Medium, 3: High
  recurrence: string; // NONE, DAILY, WEEKLY, MONTHLY, YEARLY, CUSTOM
  recurrenceInterval?: number;
  recurrenceWeekdays?: string | null;
  recurrenceEndDate?: string | null;
  reminder?: string | null; // NONE, AT_TIME, 5_MIN, 15_MIN, 30_MIN, 1_HOUR, 1_DAY
  isPinned: boolean;
  isTrash: boolean;
  kanbanStatus: "TODO" | "IN_PROGRESS" | "DONE" | "WONT_DO";
  pomodoroCount: number;
  order: number;
  startDate?: string | null;
  startTime?: string | null;
  endDate?: string | null;
  endTime?: string | null;
  durationMinutes?: number;
  timeZone?: string | null;
  createdAt: string;
  updatedAt: string;
  list?: TaskList | null;
  subtasks: Subtask[];
  tags: TaskTag[];
  reminders?: TaskReminder[];
  assignees?: { member: ListMember }[];
}

export interface PomodoroStats {
  sessions: any[];
  todayTotalMinutes: number;
  todayPomoCount: number;
}

export interface TaskReminder {
  id: string;
  taskId: string;
  type: string;
  remindAt?: string | null;
  minutesBefore?: number | null;
  enabled: boolean;
}

export interface ListMember {
  id: string;
  email: string;
  displayName: string;
  role: string;
  status: string;
  assignments?: number;
}

export interface Countdown {
  id: string;
  title: string;
  targetDate: string;
  color: string;
  emoji?: string | null;
  repeat: string;
}

export interface CalendarSubscription {
  id: string;
  name: string;
  url: string;
  color: string;
  listId?: string | null;
  lastSyncedAt?: string | null;
}

export interface UserSettings {
  themeId: string;
  timezone: string;
  sidebarModules?: string[];
  listBackgrounds?: Record<string, string>;
}

export interface StatisticsData {
  range: "week" | "month" | "quarter" | "year";
  tasks: { created: number; completed: number; open: number; completionRate: number };
  byDay: { date: string; created: number; completed: number }[];
  byPriority: { priority: number; count: number }[];
  byList: {
    listId: string | null;
    name: string;
    color?: string | null;
    count: number;
    completed: number;
  }[];
  focus: {
    totalMinutes: number;
    sessions: number;
    byDay: { date: string; minutes: number }[];
  };
  habits: {
    streaks: {
      title: string;
      color?: string | null;
      streak: number;
      completionRate: number;
      totalLogs: number;
    }[];
    logs: number;
  };
  busiest: { date: string; count: number }[];
}

export interface HabitSection {
  id: string;
  name: string;
  order: number;
  collapsed: boolean;
  _count?: { habits: number };
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completed: boolean;
  status: "COMPLETED" | "SKIPPED" | "MISSED" | "IN_PROGRESS";
  value?: number | null;
  note?: string | null;
}

export interface Habit {
  id: string;
  userId: string;
  title: string;
  icon: string;
  color: string;
  frequency: string;
  targetDays: number;
  streak: number;
  isCompletedToday: boolean;
  isSkippedToday?: boolean;
  todayValue?: number | null;
  todayNote?: string | null;
  goalType: "BOOLEAN" | "NUMERIC";
  goalValue?: number | null;
  goalUnit?: string | null;
  sectionId?: string | null;
  section?: HabitSection | null;
  status: "ACTIVE" | "ARCHIVED";
  archivedAt?: string | null;
  encouragement?: string | null;
  reminderTime?: string | null;
  reminderEnabled?: boolean;
  completedCycles?: number;
  logs: HabitLog[];
}

export interface HeatmapDay {
  date: string;
  count: number;
  intensity: number;
  habits: {
    id: string;
    title: string;
    icon: string;
    color: string;
    status: string;
    completed: boolean;
    value?: number | null;
    unit?: string | null;
    note?: string | null;
  }[];
}

export interface HabitAnalyticsData {
  heatmap: HeatmapDay[];
  stats: {
    totalCheckIns: number;
    totalCycles: number;
    bestStreak: number;
    currentStreak: number;
    dayOfWeekDistribution: { name: string; count: number; dayNum: number }[];
    monthlyTrends: { month: string; label: string; count: number }[];
    perHabitStats: {
      id: string;
      title: string;
      icon: string;
      color: string;
      frequency: string;
      targetDays: number;
      goalType: string;
      goalValue?: number | null;
      goalUnit?: string | null;
      streak: number;
      bestStreak: number;
      totalLogs: number;
      completedCycles: number;
      completionRate: number;
    }[];
  };
  achievements: {
    score: number;
    level: {
      level: number;
      title: string;
      minScore: number;
      nextScore: number;
      progressPct: number;
    };
    badges: {
      id: string;
      title: string;
      description: string;
      category: string;
      icon: string;
      unlocked: boolean;
      progress: number;
      maxProgress: number;
    }[];
  };
  recentLogs: {
    id: string;
    habitId: string;
    title: string;
    icon: string;
    color: string;
    date: string;
    completed: boolean;
    status: string;
    value?: number | null;
    unit?: string | null;
    note?: string | null;
    createdAt: string;
  }[];
}

export function useWorkspace(filters: {
  activeModule?: string;
  view: string;
  listId?: string | null;
  tag?: string | null;
  search?: string;
  filterId?: string | null;
  statsRange?: "week" | "month" | "quarter" | "year";
  remindersTaskId?: string | null;
  membersListId?: string | null;
  assigneesTaskId?: string | null;
  habitStatus?: "ACTIVE" | "ARCHIVED" | "ALL";
  habitAnalyticsHabitId?: string;
}) {
  const queryClient = useQueryClient();

  const isTrashView = filters.view === "trash";

  // 1a. Active Tasks Query (Single global store for all active tasks)
  const tasksQueryKey = ["workspace-tasks", "active"];
  const tasksQuery = useQuery({
    queryKey: tasksQueryKey,
    queryFn: async () => {
      const res = await fetch("/api/tasks?view=all");
      if (!res.ok) throw new Error("Failed to load tasks");
      const data = await res.json();
      return (data.tasks || []) as Task[];
    },
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  // 1b. Trash Tasks Query (Loaded on-demand only when trash view is active)
  const trashTasksQueryKey = ["workspace-tasks", "trash"];
  const trashTasksQuery = useQuery({
    queryKey: trashTasksQueryKey,
    queryFn: async () => {
      const res = await fetch("/api/tasks?view=trash");
      if (!res.ok) throw new Error("Failed to load trash tasks");
      const data = await res.json();
      return (data.tasks || []) as Task[];
    },
    enabled: isTrashView,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  // 2. Task Lists Query
  const listsQuery = useQuery({
    queryKey: ["workspace-lists"],
    queryFn: async () => {
      const res = await fetch("/api/tasks/lists");
      if (!res.ok) throw new Error("Failed to load lists");
      const data = await res.json();
      return {
        lists: (data.lists || []) as TaskList[],
        inboxCount: (data.inboxCount || 0) as number,
        todayCount: (data.todayCount || 0) as number,
        tomorrowCount: (data.tomorrowCount || 0) as number,
        allCount: (data.allCount || 0) as number,
      };
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  // 2b. Task Groups Query (Groups under lists)
  const taskGroupsQuery = useQuery({
    queryKey: ["workspace-task-groups"],
    queryFn: async () => {
      const res = await fetch("/api/tasks/groups");
      if (!res.ok) return [];
      const data = await res.json();
      return (data.groups || []) as TaskGroup[];
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  // 3. Tags Query
  const tagsQuery = useQuery({
    queryKey: ["workspace-tags"],
    queryFn: async () => {
      const res = await fetch("/api/tasks/tags");
      if (!res.ok) throw new Error("Failed to load tags");
      const data = await res.json();
      return (data.tags || []) as Tag[];
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  // 4. Pomodoro Stats Query
  const pomodoroQuery = useQuery({
    queryKey: ["workspace-pomodoro"],
    queryFn: async () => {
      const res = await fetch("/api/pomodoro");
      if (!res.ok) return { sessions: [], todayTotalMinutes: 0, todayPomoCount: 0 };
      const data = await res.json();
      return data as PomodoroStats;
    },
    enabled: filters.activeModule === "pomodoro",
    staleTime: 60_000,
  });

  // 5. Habits Query
  const habitStatus = filters.habitStatus || "ACTIVE";
  const habitsQuery = useQuery({
    queryKey: ["workspace-habits", habitStatus],
    queryFn: async () => {
      const res = await fetch(`/api/habits?status=${habitStatus}`);
      if (!res.ok) return [];
      const data = await res.json();
      return (data.habits || []) as Habit[];
    },
    placeholderData: keepPreviousData,
    enabled: filters.activeModule === "habits",
    staleTime: 60_000,
  });

  // 5b. Habit Sections Query
  const habitSectionsQuery = useQuery({
    queryKey: ["workspace-habit-sections"],
    queryFn: async () => {
      const res = await fetch("/api/habits/sections");
      if (!res.ok) return [];
      const data = await res.json();
      return (data.sections || []) as HabitSection[];
    },
    placeholderData: keepPreviousData,
    enabled: filters.activeModule === "habits",
    staleTime: 60_000,
  });

  // 5c. Habit Analytics Query (Heatmap, Insights, Achievements)
  const habitAnalyticsHabitId = filters.habitAnalyticsHabitId || "all";
  const habitAnalyticsQuery = useQuery({
    queryKey: ["workspace-habit-analytics", habitAnalyticsHabitId],
    queryFn: async () => {
      const res = await fetch(`/api/habits/analytics?habitId=${habitAnalyticsHabitId}`);
      if (!res.ok) return null;
      return (await res.json()) as HabitAnalyticsData;
    },
    placeholderData: keepPreviousData,
    enabled: filters.activeModule === "habits",
    staleTime: 60_000,
  });

  // 6. Smart Filters Query
  const filtersQuery = useQuery({
    queryKey: ["workspace-filters"],
    queryFn: async () => {
      const res = await fetch("/api/filters");
      if (!res.ok) return [];
      const data = await res.json();
      return (data.filters || []) as any[];
    },
    staleTime: 60_000,
  });

  // 7. Countdowns Query
  const countdownsQuery = useQuery({
    queryKey: ["workspace-countdowns"],
    queryFn: async () => {
      const res = await fetch("/api/countdowns");
      if (!res.ok) return [];
      const data = await res.json();
      return (data.countdowns || []) as Countdown[];
    },
    enabled: filters.activeModule === "countdown",
    staleTime: 60_000,
  });

  // 8. Statistics Query
  const statsRange = filters.statsRange ?? "month";
  const statsQuery = useQuery({
    queryKey: ["workspace-stats", statsRange],
    queryFn: async () => {
      const res = await fetch(`/api/stats?range=${statsRange}`);
      if (!res.ok) return null;
      return (await res.json()) as StatisticsData;
    },
    enabled: filters.activeModule === "statistics",
    staleTime: 60_000,
  });

  // 9. Settings Query
  const settingsQuery = useQuery({
    queryKey: ["workspace-settings"],
    queryFn: async () => {
      const res = await fetch("/api/settings");
      if (!res.ok) return null;
      return (await res.json()) as UserSettings;
    },
    staleTime: 120_000,
  });

  // 10. Reminders Query (for the selected task)
  const remindersTaskId = filters.remindersTaskId ?? null;
  const remindersQuery = useQuery({
    queryKey: ["workspace-reminders", remindersTaskId],
    queryFn: async () => {
      if (!remindersTaskId) return [];
      const res = await fetch(`/api/reminders?taskId=${remindersTaskId}`);
      if (!res.ok) return [];
      const data = await res.json();
      return (data.reminders || []) as TaskReminder[];
    },
    enabled: Boolean(remindersTaskId),
  });

  // 11. List Members Query (collaboration)
  // The member list belongs to the list that owns the selected task.
  const membersListId = useMemo(() => {
    const task = (tasksQuery.data || []).find((t) => t.id === filters.remindersTaskId);
    return task?.listId ?? null;
  }, [tasksQuery.data, filters.remindersTaskId]);
  const membersQuery = useQuery({
    queryKey: ["workspace-members", membersListId],
    queryFn: async () => {
      if (!membersListId) return [];
      const res = await fetch(`/api/lists/${membersListId}/members`);
      if (!res.ok) return [];
      const data = await res.json();
      return (data.members || []) as ListMember[];
    },
    enabled: Boolean(membersListId),
  });

  // 12. Task Assignees Query
  const assigneesTaskId = filters.assigneesTaskId ?? null;
  const assigneesQuery = useQuery({
    queryKey: ["workspace-assignees", assigneesTaskId],
    queryFn: async () => {
      if (!assigneesTaskId) return [];
      const res = await fetch(`/api/tasks/${assigneesTaskId}/assignees`);
      if (!res.ok) return [];
      const data = await res.json();
      return (data.assignees || []) as ListMember[];
    },
    enabled: Boolean(assigneesTaskId),
  });

  // 13. Calendar Subscriptions Query
  const subscriptionsQuery = useQuery({
    queryKey: ["workspace-subscriptions"],
    queryFn: async () => {
      const res = await fetch("/api/calendars/subscriptions");
      if (!res.ok) return [];
      const data = await res.json();
      return (data.subscriptions || []) as CalendarSubscription[];
    },
  });

  // ---------------- MUTATIONS WITH OPTIMISTIC UPDATES ---------------- //

  // Toggle Task Completion
  const toggleCompleteMutation = useMutation({
    mutationFn: async ({ taskId, completed }: { taskId: string; completed: boolean }) => {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          completed,
          kanbanStatus: completed ? "DONE" : "TODO",
        }),
      });
      if (!res.ok) throw new Error("Failed to toggle task");
      return res.json();
    },
    onMutate: async ({ taskId, completed }) => {
      if (completed) {
        playTaskCompleteSound();
      }
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });
      const prevTasks = queryClient.getQueryData<Task[]>(tasksQueryKey) || [];

      // Optimistically update
      const updated = prevTasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed,
              kanbanStatus: completed ? ("DONE" as const) : ("TODO" as const),
            }
          : t
      );
      queryClient.setQueryData(tasksQueryKey, updated);
      return { prevTasks };
    },
    onError: (_err: any, _vars, context) => {
      if (context?.prevTasks) queryClient.setQueryData(tasksQueryKey, context.prevTasks);
      notify.error("Failed to toggle task", _err?.message || "Changes reverted.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
    },
  });

  // Add Task
  const addTaskMutation = useMutation({
    mutationFn: async (newTask: {
      title: string;
      description?: string;
      listId?: string | null;
      groupId?: string | null;
      dueDate?: string | null;
      dueTime?: string | null;
      priority?: number;
      recurrence?: string;
      recurrenceInterval?: number;
      recurrenceWeekdays?: string | null;
      recurrenceEndDate?: string | null;
      reminder?: string;
      tags?: string[];
      subtasks?: any[];
      kanbanStatus?: string;
      startDate?: string | null;
      startTime?: string | null;
      endDate?: string | null;
      endTime?: string | null;
      durationMinutes?: number;
      timeZone?: string | null;
      reminders?: any[];
      assigneeIds?: string[];
    }) => {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTask),
      });
      if (!res.ok) throw new Error("Failed to add task");
      return res.json();
    },
    onMutate: async (newTask) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });
      const prevTasks = queryClient.getQueryData<Task[]>(tasksQueryKey) || [];
      const currentLists = queryClient.getQueryData<{ lists: TaskList[] }>(["workspace-lists"])?.lists || [];
      const currentTags = queryClient.getQueryData<Tag[]>(["workspace-tags"]) || [];

      const listObj = newTask.listId ? currentLists.find((l) => l.id === newTask.listId) || null : null;
      const taskTags: TaskTag[] = (newTask.tags || []).map((tagName) => {
        const existing = currentTags.find((t) => t.name.toLowerCase() === tagName.toLowerCase());
        return {
          taskId: `temp-${Date.now()}`,
          tagId: existing?.id || `temp-tag-${Date.now()}`,
          tag: {
            id: existing?.id || `temp-tag-${Date.now()}`,
            name: tagName,
            color: existing?.color || "#3b82f6",
          },
        };
      });

      const tempTask: Task = {
        id: `temp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        userId: "current-user",
        listId: newTask.listId || null,
        groupId: newTask.groupId || null,
        title: newTask.title,
        description: newTask.description || null,
        completed: false,
        dueDate: newTask.dueDate || null,
        dueTime: newTask.dueTime || null,
        priority: newTask.priority ?? 0,
        recurrence: newTask.recurrence || "NONE",
        recurrenceInterval: newTask.recurrenceInterval,
        recurrenceWeekdays: newTask.recurrenceWeekdays || null,
        recurrenceEndDate: newTask.recurrenceEndDate || null,
        reminder: newTask.reminder || "NONE",
        isPinned: false,
        isTrash: false,
        kanbanStatus: (newTask.kanbanStatus as any) || "TODO",
        pomodoroCount: 0,
        order: 0,
        startDate: newTask.startDate || null,
        startTime: newTask.startTime || null,
        endDate: newTask.endDate || null,
        endTime: newTask.endTime || null,
        durationMinutes: newTask.durationMinutes,
        timeZone: newTask.timeZone || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        list: listObj,
        subtasks: (newTask.subtasks || []).map((st: any, idx: number) => ({
          id: `temp-subtask-${idx}`,
          taskId: `temp-${Date.now()}`,
          title: typeof st === "string" ? st : st.title,
          completed: false,
          order: idx,
        })),
        tags: taskTags,
      };

      queryClient.setQueryData(tasksQueryKey, [tempTask, ...prevTasks]);
      return { prevTasks, tempId: tempTask.id };
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevTasks) queryClient.setQueryData(tasksQueryKey, context.prevTasks);
      notify.error("Failed to add task", err?.message || "Task could not be saved.");
    },
    onSuccess: (data, _vars, context) => {
      if (data?.task && context?.tempId) {
        const prevTasks = queryClient.getQueryData<Task[]>(tasksQueryKey) || [];
        const reconciled = prevTasks.map((t) => (t.id === context.tempId ? data.task : t));
        queryClient.setQueryData(tasksQueryKey, reconciled);
      }
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["workspace-task-groups"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["workspace-tags"], refetchType: "none" });
    },
  });

  // Update Task
  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, ...updates }: { taskId: string } & Partial<Task>) => {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update task");
      return res.json();
    },
    onMutate: async ({ taskId, ...updates }) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });
      const prevTasks = queryClient.getQueryData<Task[]>(tasksQueryKey) || [];
      const allTags = queryClient.getQueryData<Tag[]>(["workspace-tags"]) || [];

      const updated = prevTasks.map((t) => {
        if (t.id !== taskId) return t;

        let nextTags = t.tags;
        if (updates.tags) {
          if (Array.isArray(updates.tags)) {
            nextTags = (updates.tags as any[]).map((item) => {
              if (typeof item === "string") {
                const found = allTags.find((tg) => tg.id === item);
                return {
                  taskId,
                  tagId: item,
                  tag: found || { id: item, name: item, color: "#4772fa" },
                };
              }
              if (item && item.tagId && item.tag) return item;
              if (item && item.id) {
                return { taskId, tagId: item.id, tag: item };
              }
              return item;
            });
          }
        }

        let nextCompleted = t.completed;
        let nextCompletedAt = t.completedAt;
        let nextKanbanStatus = updates.kanbanStatus ?? t.kanbanStatus;

        if (updates.kanbanStatus !== undefined && updates.completed === undefined) {
          if (updates.kanbanStatus === "DONE" || updates.kanbanStatus === "WONT_DO") {
            nextCompleted = true;
            nextCompletedAt = t.completedAt || new Date().toISOString();
          } else if (
            updates.kanbanStatus === "TODO" ||
            updates.kanbanStatus === "IN_PROGRESS"
          ) {
            nextCompleted = false;
            nextCompletedAt = null;
          }
        } else if (updates.completed !== undefined && updates.kanbanStatus === undefined) {
          if (updates.completed) {
            nextKanbanStatus = t.kanbanStatus === "WONT_DO" ? "WONT_DO" : "DONE";
          } else {
            nextKanbanStatus = "TODO";
          }
        } else if (updates.subtasks && Array.isArray(updates.subtasks) && updates.completed === undefined) {
          const allDone = updates.subtasks.length > 0 && updates.subtasks.every((s: any) => Boolean(s.completed));
          if (allDone && !t.completed) {
            nextCompleted = true;
            nextCompletedAt = t.completedAt || new Date().toISOString();
            nextKanbanStatus = "DONE";
          } else if (!allDone && t.completed && updates.subtasks.length > 0) {
            nextCompleted = false;
            nextCompletedAt = null;
            nextKanbanStatus = "TODO";
          }
        }

        return {
          ...t,
          ...updates,
          kanbanStatus: nextKanbanStatus,
          completed: updates.completed !== undefined ? updates.completed : nextCompleted,
          completedAt:
            updates.completed !== undefined
              ? updates.completed
                ? t.completedAt || new Date().toISOString()
                : null
              : nextCompletedAt,
          tags: nextTags,
        };
      });

      queryClient.setQueryData(tasksQueryKey, updated);
      return { prevTasks };
    },
    onSuccess: (data) => {
      if (data?.task) {
        queryClient.setQueryData<Task[]>(tasksQueryKey, (old = []) =>
          old.map((t) => (t.id === data.task.id ? data.task : t))
        );
      }
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevTasks) queryClient.setQueryData(tasksQueryKey, context.prevTasks);
      notify.error("Failed to update task", err?.message || "Changes reverted.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-tags"] });
    },
  });

  // Delete Task
  const deleteTaskMutation = useMutation({
    mutationFn: async ({ taskId, permanent }: { taskId: string; permanent?: boolean }) => {
      const res = await fetch(`/api/tasks/${taskId}?permanent=${permanent ? "true" : "false"}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete task");
      return res.json();
    },
    onMutate: async ({ taskId }) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });
      const prevTasks = queryClient.getQueryData<Task[]>(tasksQueryKey) || [];
      queryClient.setQueryData(
        tasksQueryKey,
        prevTasks.filter((t) => t.id !== taskId)
      );
      return { prevTasks };
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevTasks) queryClient.setQueryData(tasksQueryKey, context.prevTasks);
      notify.error("Failed to delete task", err?.message || "Task could not be deleted.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
    },
  });

  // Batch Action on Tasks
  const batchActionMutation = useMutation({
    mutationFn: async ({
      taskIds,
      action,
      value,
    }: {
      taskIds: string[];
      action: "complete" | "delete" | "priority" | "dueDate" | "moveList";
      value?: any;
    }) => {
      const res = await fetch("/api/tasks/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskIds, action, value }),
      });
      if (!res.ok) throw new Error("Failed to execute batch action");
      return res.json();
    },
    onMutate: async ({ taskIds, action, value }) => {
      if (action === "complete" && value === true) {
        playTaskCompleteSound();
      }
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });
      const prevTasks = queryClient.getQueryData<Task[]>(tasksQueryKey) || [];

      let updated = [...prevTasks];
      if (action === "complete") {
        updated = updated.map((t) =>
          taskIds.includes(t.id) ? { ...t, completed: Boolean(value) } : t
        );
      } else if (action === "delete") {
        updated = updated.filter((t) => !taskIds.includes(t.id));
      } else if (action === "priority") {
        updated = updated.map((t) =>
          taskIds.includes(t.id) ? { ...t, priority: Number(value) } : t
        );
      } else if (action === "dueDate") {
        updated = updated.map((t) =>
          taskIds.includes(t.id) ? { ...t, dueDate: value || null } : t
        );
      }
      queryClient.setQueryData(tasksQueryKey, updated);
      return { prevTasks };
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevTasks) queryClient.setQueryData(tasksQueryKey, context.prevTasks);
      notify.error("Batch action failed", err?.message || "Operations reverted.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
    },
  });

  // Add List
  const addListMutation = useMutation({
    mutationFn: async ({
      name,
      color,
      icon,
    }: {
      name: string;
      color: string;
      icon?: string;
    }) => {
      const res = await fetch("/api/tasks/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, color, icon }),
      });
      if (!res.ok) throw new Error("Failed to create list");
      return res.json();
    },
    onError: (err: any) => {
      notify.error("Failed to create list", err?.message || "Could not create list.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
    },
  });

  // Update List
  const updateListMutation = useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: {
      id: string;
      name?: string;
      color?: string;
      icon?: string;
      background?: string;
      order?: number;
    }) => {
      const res = await fetch(`/api/tasks/lists/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update list");
      return res.json();
    },
    onMutate: async ({ id, ...updates }) => {
      await queryClient.cancelQueries({ queryKey: ["workspace-lists"] });
      const prevData = queryClient.getQueryData<any>(["workspace-lists"]);

      if (Array.isArray(prevData)) {
        queryClient.setQueryData<TaskList[]>(
          ["workspace-lists"],
          prevData.map((l) => (l.id === id ? { ...l, ...updates } : l))
        );
      } else if (prevData && Array.isArray(prevData.lists)) {
        queryClient.setQueryData(
          ["workspace-lists"],
          {
            ...prevData,
            lists: prevData.lists.map((l: TaskList) => (l.id === id ? { ...l, ...updates } : l)),
          }
        );
      }
      return { prevData };
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevData) {
        queryClient.setQueryData(["workspace-lists"], context.prevData);
      }
      notify.error("Failed to update list", err?.message || "Could not update list.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
    },
  });

  // Delete List
  const deleteListMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/tasks/lists/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete list");
      return res.json();
    },
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["workspace-lists"] });
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });

      const prevData = queryClient.getQueryData<any>(["workspace-lists"]);

      // Optimistically remove list
      if (Array.isArray(prevData)) {
        queryClient.setQueryData<TaskList[]>(
          ["workspace-lists"],
          prevData.filter((l) => l.id !== id)
        );
      } else if (prevData && Array.isArray(prevData.lists)) {
        queryClient.setQueryData(
          ["workspace-lists"],
          {
            ...prevData,
            lists: prevData.lists.filter((l: TaskList) => l.id !== id),
          }
        );
      }

      // Tasks in deleted list move to Inbox (listId = null)
      queryClient.setQueriesData<Task[]>(
        { queryKey: ["workspace-tasks"] },
        (oldTasks) => {
          if (!oldTasks || !Array.isArray(oldTasks)) return oldTasks;
          return oldTasks.map((t) => (t.listId === id ? { ...t, listId: null } : t));
        }
      );

      return { prevData };
    },
    onError: (err: any, _id, context) => {
      if (context?.prevData) {
        queryClient.setQueryData(["workspace-lists"], context.prevData);
      }
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
      notify.error("Failed to delete list", err?.message || "Could not delete list.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-list-groups"] });
      queryClient.invalidateQueries({ queryKey: tasksQueryKey });
    },
  });

  // Add Task Group (under a list)
  const addTaskGroupMutation = useMutation({
    mutationFn: async ({
      listId,
      name,
      color,
    }: {
      listId: string;
      name: string;
      color?: string;
    }) => {
      const res = await fetch("/api/tasks/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listId, name, color }),
      });
      if (!res.ok) throw new Error("Failed to create group");
      return res.json();
    },
    onError: (err: any) => {
      notify.error("Failed to create group", err?.message || "Could not create group.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-task-groups"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
    },
  });

  // Update Task Group
  const updateTaskGroupMutation = useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: {
      id: string;
      name?: string;
      color?: string;
      order?: number;
      collapsed?: boolean;
    }) => {
      const res = await fetch(`/api/tasks/groups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update group");
      return res.json();
    },
    onMutate: async ({ id, ...updates }) => {
      await queryClient.cancelQueries({ queryKey: ["workspace-task-groups"] });
      const prevData = queryClient.getQueryData<TaskGroup[]>(["workspace-task-groups"]);
      if (Array.isArray(prevData)) {
        queryClient.setQueryData<TaskGroup[]>(
          ["workspace-task-groups"],
          prevData.map((g) => (g.id === id ? { ...g, ...updates } : g))
        );
      }
      return { prevData };
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevData) {
        queryClient.setQueryData(["workspace-task-groups"], context.prevData);
      }
      notify.error("Failed to update group", err?.message || "Could not update group.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-task-groups"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
    },
  });

  // Delete Task Group
  const deleteTaskGroupMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/tasks/groups/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete group");
      return res.json();
    },
    onMutate: async (id: string) => {
      queryClient.setQueriesData<Task[]>(
        { queryKey: ["workspace-tasks"] },
        (oldTasks) => {
          if (!oldTasks || !Array.isArray(oldTasks)) return oldTasks;
          return oldTasks.map((t) => (t.groupId === id ? { ...t, groupId: null } : t));
        }
      );
    },
    onError: (err: any) => {
      notify.error("Failed to delete group", err?.message || "Could not delete group.");
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-task-groups"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
    },
  });

  // Add Tag
  const addTagMutation = useMutation({
    mutationFn: async ({ name, color }: { name: string; color?: string }) => {
      const res = await fetch("/api/tasks/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, color }),
      });
      if (!res.ok) throw new Error("Failed to create tag");
      return res.json();
    },
    onError: (err: any) => {
      notify.error("Failed to create tag", err?.message || "Could not create tag.");
    },
    onSuccess: (data) => {
      if (data?.tag) {
        queryClient.setQueryData<Tag[]>(["workspace-tags"], (old = []) => {
          if (old.some((t) => t.id === data.tag.id)) return old;
          return [...old, data.tag];
        });
      }
      queryClient.invalidateQueries({ queryKey: ["workspace-tags"] });
    },
  });

  // Delete Tag
  const deleteTagMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/tasks/tags/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete tag");
      return res.json();
    },
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["workspace-tags"] });
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });

      const prevTags = queryClient.getQueryData<Tag[]>(["workspace-tags"]) || [];

      // Optimistically remove tag from tags list
      queryClient.setQueryData<Tag[]>(
        ["workspace-tags"],
        prevTags.filter((t) => t.id !== id)
      );

      // Optimistically remove tag from all tasks in any cached task query
      queryClient.setQueriesData<Task[]>(
        { queryKey: ["workspace-tasks"] },
        (oldTasks) => {
          if (!oldTasks || !Array.isArray(oldTasks)) return oldTasks;
          return oldTasks.map((task) => {
            if (!task.tags || !task.tags.length) return task;
            const nextTags = task.tags.filter((tg: any) => {
              const tagId = typeof tg === "string" ? tg : tg.tagId || tg.id;
              return tagId !== id;
            });
            return { ...task, tags: nextTags };
          });
        }
      );

      return { prevTags };
    },
    onError: (err: any, _id, context) => {
      if (context?.prevTags) {
        queryClient.setQueryData(["workspace-tags"], context.prevTags);
      }
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
      notify.error("Failed to delete tag", err?.message || "Could not delete tag.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-tags"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
    },
  });

  // Log Pomodoro Session
  const logPomodoroMutation = useMutation({
    mutationFn: async ({ taskId, durationMinutes }: { taskId?: string; durationMinutes: number }) => {
      const res = await fetch("/api/pomodoro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, durationMinutes }),
      });
      if (!res.ok) throw new Error("Failed to record pomodoro");
      return res.json();
    },
    onSuccess: () => {
      playPomodoroBellSound();
      queryClient.invalidateQueries({ queryKey: ["workspace-pomodoro"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
    },
  });

  // Add Habit
  const addHabitMutation = useMutation({
    mutationFn: async (newHabit: {
      title: string;
      icon?: string;
      color?: string;
      frequency?: string;
      targetDays?: number;
      goalType?: "BOOLEAN" | "NUMERIC";
      goalValue?: number | null;
      goalUnit?: string | null;
      sectionId?: string | null;
      encouragement?: string | null;
      reminderTime?: string | null;
      reminderEnabled?: boolean;
    }) => {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newHabit),
      });
      if (!res.ok) throw new Error("Failed to add habit");
      return res.json();
    },
    onMutate: async (newHabit) => {
      await queryClient.cancelQueries({ queryKey: ["workspace-habits"] });
      const prevHabits = queryClient.getQueryData<Habit[]>(["workspace-habits", habitStatus]) || [];
      const tempHabit: Habit = {
        id: `temp-habit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        userId: "current-user",
        title: newHabit.title,
        icon: newHabit.icon || "Flame",
        color: newHabit.color || "#14b8a6",
        frequency: newHabit.frequency || "DAILY",
        targetDays: newHabit.targetDays || 7,
        streak: 0,
        isCompletedToday: false,
        goalType: newHabit.goalType || "BOOLEAN",
        goalValue: newHabit.goalValue ?? null,
        goalUnit: newHabit.goalUnit ?? null,
        sectionId: newHabit.sectionId ?? null,
        status: "ACTIVE",
        encouragement: newHabit.encouragement ?? null,
        reminderTime: newHabit.reminderTime ?? null,
        reminderEnabled: newHabit.reminderEnabled ?? false,
        logs: [],
      };
      queryClient.setQueryData(["workspace-habits", habitStatus], [...prevHabits, tempHabit]);
      return { prevHabits, tempId: tempHabit.id };
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevHabits) queryClient.setQueryData(["workspace-habits"], context.prevHabits);
      notify.error("Failed to create habit", err?.message || "Habit could not be saved.");
    },
    onSuccess: (data, _vars, context) => {
      if (data?.habit && context?.tempId) {
        const prev = queryClient.getQueryData<Habit[]>(["workspace-habits"]) || [];
        queryClient.setQueryData(
          ["workspace-habits"],
          prev.map((h) => (h.id === context.tempId ? data.habit : h))
        );
      }
      queryClient.invalidateQueries({ queryKey: ["workspace-habits"] });
    },
  });

  // Toggle Habit Check
  const toggleHabitCheckMutation = useMutation({
    mutationFn: async ({ habitId, date }: { habitId: string; date: string }) => {
      const res = await fetch(`/api/habits/${habitId}/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date }),
      });
      if (!res.ok) throw new Error("Failed to check habit");
      return res.json();
    },
    onMutate: async ({ habitId, date }) => {
      playTaskCompleteSound();
      await queryClient.cancelQueries({ queryKey: ["workspace-habits"] });
      await queryClient.cancelQueries({ queryKey: ["habit-month-logs", habitId] });
      const prevHabits = queryClient.getQueryData<Habit[]>(["workspace-habits", habitStatus]) || [];
      const prevMonthQueries = queryClient.getQueriesData<HabitLog[]>({
        queryKey: ["habit-month-logs", habitId],
      });

      const todayStr = getTodayISO();
      let targetHabit: Habit | undefined;
      const updated = prevHabits.map((h) => {
        if (h.id !== habitId) return h;
        targetHabit = h;
        const exists = h.logs?.some((l) => l.date === date && (l.completed || l.status === "COMPLETED"));
        let nextLogs = h.logs || [];
        if (exists) {
          nextLogs = nextLogs.filter((l) => l.date !== date);
        } else {
          nextLogs = [
            ...nextLogs.filter((l) => l.date !== date),
            {
              id: `temp-${Date.now()}`,
              habitId,
              date,
              completed: true,
              status: "COMPLETED" as const,
              value: h.goalType === "NUMERIC" ? h.goalValue ?? 1 : null,
            },
          ];
        }
        const isCompletedToday = date === todayStr ? !exists : h.isCompletedToday;
        const isSkippedToday = date === todayStr ? false : h.isSkippedToday;
        const nextStreak = exists ? Math.max(0, h.streak - 1) : h.streak + 1;
        return {
          ...h,
          logs: nextLogs,
          streak: nextStreak,
          isCompletedToday,
          isSkippedToday,
        };
      });

      queryClient.setQueryData(["workspace-habits", habitStatus], updated);

      // Optimistically update any cached month logs for this habit
      prevMonthQueries.forEach(([key, oldLogs]) => {
        if (!Array.isArray(oldLogs)) return;
        const monthPrefix = typeof key[2] === "string" ? key[2] : "";
        if (monthPrefix && !date.startsWith(monthPrefix)) return;
        const exists = oldLogs.some((l) => l.date === date && (l.completed || l.status === "COMPLETED"));
        const nextLogs = exists
          ? oldLogs.filter((l) => l.date !== date)
          : [
              ...oldLogs.filter((l) => l.date !== date),
              {
                id: `temp-${Date.now()}`,
                habitId,
                date,
                completed: true,
                status: "COMPLETED" as const,
                value: targetHabit?.goalType === "NUMERIC" ? targetHabit.goalValue ?? 1 : null,
              },
            ];
        queryClient.setQueryData(key, nextLogs);
      });

      return { prevHabits, prevMonthQueries };
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevHabits) queryClient.setQueryData(["workspace-habits", habitStatus], context.prevHabits);
      if (context?.prevMonthQueries) {
        context.prevMonthQueries.forEach(([key, data]) => {
          queryClient.setQueryData(key, data);
        });
      }
      notify.error("Failed to update habit check-in", err?.message || "Changes reverted.");
    },
    onSettled: (_data, _err, vars) => {
      queryClient.invalidateQueries({ queryKey: ["workspace-habits"] });
      queryClient.invalidateQueries({ queryKey: ["habit-month-logs", vars.habitId] });
      queryClient.invalidateQueries({ queryKey: ["workspace-stats"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-analytics"] });
    },
  });

  // Delete Habit
  const deleteHabitMutation = useMutation({
    mutationFn: async (habitId: string) => {
      const res = await fetch(`/api/habits/${habitId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete habit");
      return res.json();
    },
    onMutate: async (habitId: string) => {
      await queryClient.cancelQueries({ queryKey: ["workspace-habits"] });
      const prevHabits = queryClient.getQueryData<Habit[]>(["workspace-habits", habitStatus]) || [];
      queryClient.setQueryData(
        ["workspace-habits", habitStatus],
        prevHabits.filter((h) => h.id !== habitId)
      );
      return { prevHabits };
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevHabits) queryClient.setQueryData(["workspace-habits", habitStatus], context.prevHabits);
      notify.error("Failed to delete habit", err?.message || "Habit could not be deleted.");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-habits"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-stats"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-analytics"] });
    },
  });

  // Update Habit
  const updateHabitMutation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<Habit>) => {
      const res = await fetch(`/api/habits/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update habit");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-habits"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-analytics"] });
    },
  });

  // Archive / Restore Habit
  const archiveHabitMutation = useMutation({
    mutationFn: async (habitId: string) => {
      const res = await fetch(`/api/habits/${habitId}/archive`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed to toggle habit archive");
      return res.json();
    },
    onSuccess: (data) => {
      notify.success(data?.archived ? "Habit archived" : "Habit restored", "Habit status updated.");
      queryClient.invalidateQueries({ queryKey: ["workspace-habits"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-sections"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-analytics"] });
    },
  });

  // Skip Habit Day
  const skipHabitDayMutation = useMutation({
    mutationFn: async ({ habitId, date, note }: { habitId: string; date: string; note?: string }) => {
      const res = await fetch(`/api/habits/${habitId}/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "skip", date, note }),
      });
      if (!res.ok) throw new Error("Failed to skip habit");
      return res.json();
    },
    onSuccess: (_data, vars) => {
      notify.info("Habit skipped for today", "Your streak remains protected.");
      queryClient.invalidateQueries({ queryKey: ["workspace-habits"] });
      queryClient.invalidateQueries({ queryKey: ["habit-month-logs", vars.habitId] });
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-analytics"] });
    },
  });

  // Log Habit Numeric Value
  const logHabitValueMutation = useMutation({
    mutationFn: async ({ habitId, date, value, note }: { habitId: string; date: string; value: number; note?: string }) => {
      const res = await fetch(`/api/habits/${habitId}/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_value", date, value, note }),
      });
      if (!res.ok) throw new Error("Failed to log habit value");
      return res.json();
    },
    onMutate: async ({ habitId, date, value, note }) => {
      await queryClient.cancelQueries({ queryKey: ["workspace-habits"] });
      await queryClient.cancelQueries({ queryKey: ["habit-month-logs", habitId] });
      const prevHabits = queryClient.getQueryData<Habit[]>(["workspace-habits", habitStatus]) || [];
      const prevMonthQueries = queryClient.getQueriesData<HabitLog[]>({
        queryKey: ["habit-month-logs", habitId],
      });

      const todayStr = getTodayISO();
      let isMet = false;

      const updated = prevHabits.map((h) => {
        if (h.id !== habitId) return h;
        const targetVal = h.goalValue || 1;
        isMet = value >= targetVal;
        const nextLog: HabitLog = {
          id: `temp-${Date.now()}`,
          habitId,
          date,
          completed: isMet,
          status: isMet ? "COMPLETED" : "IN_PROGRESS",
          value,
          note: note ?? null,
        };
        const nextLogs = [...(h.logs || []).filter((l) => l.date !== date), nextLog];
        return {
          ...h,
          logs: nextLogs,
          isCompletedToday: date === todayStr ? isMet : h.isCompletedToday,
          todayValue: date === todayStr ? value : h.todayValue,
          todayNote: date === todayStr ? (note ?? h.todayNote) : h.todayNote,
        };
      });

      queryClient.setQueryData(["workspace-habits", habitStatus], updated);

      prevMonthQueries.forEach(([key, oldLogs]) => {
        if (!Array.isArray(oldLogs)) return;
        const monthPrefix = typeof key[2] === "string" ? key[2] : "";
        if (monthPrefix && !date.startsWith(monthPrefix)) return;
        const nextLog: HabitLog = {
          id: `temp-${Date.now()}`,
          habitId,
          date,
          completed: isMet,
          status: isMet ? "COMPLETED" : "IN_PROGRESS",
          value,
          note: note ?? null,
        };
        queryClient.setQueryData(key, [...oldLogs.filter((l) => l.date !== date), nextLog]);
      });

      return { prevHabits, prevMonthQueries };
    },
    onError: (err: any, _vars, context) => {
      if (context?.prevHabits) queryClient.setQueryData(["workspace-habits", habitStatus], context.prevHabits);
      if (context?.prevMonthQueries) {
        context.prevMonthQueries.forEach(([key, data]) => {
          queryClient.setQueryData(key, data);
        });
      }
      notify.error("Failed to log habit value", err?.message || "Changes reverted.");
    },
    onSettled: (_data, _err, vars) => {
      queryClient.invalidateQueries({ queryKey: ["workspace-habits"] });
      queryClient.invalidateQueries({ queryKey: ["habit-month-logs", vars.habitId] });
      queryClient.invalidateQueries({ queryKey: ["workspace-stats"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-analytics"] });
    },
  });

  // Add Habit Section
  const addHabitSectionMutation = useMutation({
    mutationFn: async ({ name }: { name: string }) => {
      const res = await fetch("/api/habits/sections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error("Failed to create section");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-sections"] });
    },
  });

  // Update Habit Section
  const updateHabitSectionMutation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<HabitSection>) => {
      const res = await fetch(`/api/habits/sections/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update section");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-sections"] });
    },
  });

  // Delete Habit Section
  const deleteHabitSectionMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/habits/sections/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete section");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-habit-sections"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-habits"] });
    },
  });

  // ---------------- NEW FEATURE MUTATIONS ---------------- //

  const invalidateTasks = () => {
    queryClient.invalidateQueries({ queryKey: ["workspace-tasks"] });
    queryClient.invalidateQueries({ queryKey: ["workspace-lists"] });
    queryClient.invalidateQueries({ queryKey: ["workspace-stats"] });
  };

  // Smart filters
  const createFilterMutation = useMutation({
    mutationFn: async (input: {
      name: string;
      icon?: string;
      color?: string;
      query?: any;
    }) => {
      const res = await fetch("/api/filters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error("Failed to create filter");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-filters"] }),
  });

  const updateFilterMutation = useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: { id: string } & Partial<{ name: string; icon: string; color: string; query: any }>) => {
      const res = await fetch(`/api/filters/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update filter");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-filters"] }),
  });

  const deleteFilterMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/filters/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete filter");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-filters"] }),
  });

  // Countdowns
  const addCountdownMutation = useMutation({
    mutationFn: async (input: {
      title: string;
      targetDate: string;
      color?: string;
      emoji?: string;
      repeat?: string;
    }) => {
      const res = await fetch("/api/countdowns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error("Failed to add countdown");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-countdowns"] }),
  });

  const updateCountdownMutation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<Countdown>) => {
      const res = await fetch(`/api/countdowns/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update countdown");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-countdowns"] }),
  });

  const deleteCountdownMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/countdowns/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete countdown");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-countdowns"] }),
  });

  // Settings (theme / timezone / sidebarModules)
  const updateSettingsMutation = useMutation({
    mutationFn: async (updates: { themeId?: string; timezone?: string; sidebarModules?: string[] }) => {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update settings");
      return res.json();
    },
    onMutate: async (updates) => {
      await queryClient.cancelQueries({ queryKey: ["workspace-settings"] });
      const previousSettings = queryClient.getQueryData<UserSettings>(["workspace-settings"]);
      if (previousSettings) {
        queryClient.setQueryData<UserSettings>(["workspace-settings"], {
          ...previousSettings,
          ...updates,
        });
      }
      return { previousSettings };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousSettings) {
        queryClient.setQueryData(["workspace-settings"], context.previousSettings);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-settings"] });
    },
  });

  // Reminders
  const addReminderMutation = useMutation({
    mutationFn: async (input: {
      taskId: string;
      type: string;
      remindAt?: string;
      minutesBefore?: number;
    }) => {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error("Failed to add reminder");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-reminders"] }),
  });

  const updateReminderMutation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<TaskReminder>) => {
      const res = await fetch(`/api/reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update reminder");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-reminders"] }),
  });

  const deleteReminderMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/reminders/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete reminder");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-reminders"] }),
  });

  // Collaboration
  const inviteMemberMutation = useMutation({
    mutationFn: async (input: {
      listId: string;
      email: string;
      displayName?: string;
      role?: string;
    }) => {
      const res = await fetch(`/api/lists/${input.listId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error("Failed to invite member");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-members"] });
      invalidateTasks();
    },
  });

  const updateMemberMutation = useMutation({
    mutationFn: async ({
      memberId,
      ...updates
    }: { memberId: string } & Partial<{ role: string; status: string; displayName: string }>) => {
      const res = await fetch(`/api/lists/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update member");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["workspace-members"] }),
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (memberId: string) => {
      const res = await fetch(`/api/lists/members/${memberId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to remove member");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-members"] });
      invalidateTasks();
    },
  });

  const setAssigneesMutation = useMutation({
    mutationFn: async ({ taskId, memberIds }: { taskId: string; memberIds: string[] }) => {
      const res = await fetch(`/api/tasks/${taskId}/assignees`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberIds }),
      });
      if (!res.ok) throw new Error("Failed to update assignees");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-assignees"] });
      invalidateTasks();
    },
  });

  // Calendar subscriptions
  const addSubscriptionMutation = useMutation({
    mutationFn: async (input: {
      name: string;
      url: string;
      color?: string;
      listId?: string | null;
    }) => {
      const res = await fetch("/api/calendars/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error("Failed to subscribe to calendar");
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["workspace-subscriptions"] }),
  });

  const deleteSubscriptionMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/calendars/subscriptions/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete subscription");
      return res.json();
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["workspace-subscriptions"] }),
  });

  const syncSubscriptionMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/calendars/subscriptions/${id}/sync`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to sync calendar");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace-subscriptions"] });
      invalidateTasks();
    },
  });

  const currentTasks = isTrashView ? (trashTasksQuery.data || []) : (tasksQuery.data || []);
  const isCurrentLoading = isTrashView ? trashTasksQuery.isLoading : tasksQuery.isLoading;
  const isCurrentError = isTrashView ? trashTasksQuery.isError : tasksQuery.isError;
  const currentError = isTrashView ? trashTasksQuery.error : tasksQuery.error;
  const currentRefetch = isTrashView ? trashTasksQuery.refetch : tasksQuery.refetch;

  return {
    allActiveTasks: tasksQuery.data || [],
    trashTasks: trashTasksQuery.data || [],
    tasks: currentTasks,
    isLoadingTasks: isCurrentLoading,
    isErrorTasks: isCurrentError,
    tasksError: currentError,
    refetchTasks: currentRefetch,
    lists: listsQuery.data?.lists || [],
    isLoadingLists: listsQuery.isLoading,
    isErrorLists: listsQuery.isError,
    listsError: listsQuery.error,
    refetchLists: listsQuery.refetch,
    taskGroups: taskGroupsQuery.data || [],
    isLoadingTaskGroups: taskGroupsQuery.isLoading,
    refetchTaskGroups: taskGroupsQuery.refetch,
    inboxCount: listsQuery.data?.inboxCount || 0,
    todayCount: listsQuery.data?.todayCount || 0,
    tomorrowCount: listsQuery.data?.tomorrowCount || 0,
    allCount: listsQuery.data?.allCount || 0,
    tags: tagsQuery.data || [],
    isLoadingTags: tagsQuery.isLoading,
    pomodoroStats: pomodoroQuery.data || { sessions: [], todayTotalMinutes: 0, todayPomoCount: 0 },
    habits: habitsQuery.data || [],
    isLoadingHabits: habitsQuery.isLoading,
    habitSections: habitSectionsQuery.data || [],
    isLoadingHabitSections: habitSectionsQuery.isLoading,
    habitAnalytics: habitAnalyticsQuery.data ?? null,
    isLoadingHabitAnalytics: habitAnalyticsQuery.isLoading,
    filters: filtersQuery.data || [],
    isLoadingFilters: filtersQuery.isLoading,
    countdowns: countdownsQuery.data || [],
    isLoadingCountdowns: countdownsQuery.isLoading,
    stats: statsQuery.data ?? null,
    isLoadingStats: statsQuery.isLoading,
    settings: settingsQuery.data ?? null,
    reminders: remindersQuery.data || [],
    members: membersQuery.data || [],
    assignees: assigneesQuery.data || [],
    subscriptions: subscriptionsQuery.data || [],

    toggleComplete: toggleCompleteMutation.mutate,
    addTask: addTaskMutation.mutateAsync,
    updateTask: updateTaskMutation.mutate,
    deleteTask: deleteTaskMutation.mutateAsync,
    batchAction: batchActionMutation.mutateAsync,
    addList: addListMutation.mutateAsync,
    updateList: updateListMutation.mutateAsync,
    deleteList: deleteListMutation.mutateAsync,
    addTaskGroup: addTaskGroupMutation.mutateAsync,
    updateTaskGroup: updateTaskGroupMutation.mutateAsync,
    deleteTaskGroup: deleteTaskGroupMutation.mutateAsync,
    addTag: addTagMutation.mutateAsync,
    deleteTag: deleteTagMutation.mutateAsync,
    logPomodoro: logPomodoroMutation.mutateAsync,
    addHabit: addHabitMutation.mutateAsync,
    updateHabit: updateHabitMutation.mutateAsync,
    archiveHabit: archiveHabitMutation.mutateAsync,
    restoreHabit: archiveHabitMutation.mutateAsync,
    skipHabitDay: skipHabitDayMutation.mutateAsync,
    logHabitValue: logHabitValueMutation.mutateAsync,
    toggleHabitCheck: toggleHabitCheckMutation.mutate,
    deleteHabit: deleteHabitMutation.mutateAsync,
    addHabitSection: addHabitSectionMutation.mutateAsync,
    updateHabitSection: updateHabitSectionMutation.mutateAsync,
    deleteHabitSection: deleteHabitSectionMutation.mutateAsync,
    createFilter: createFilterMutation.mutateAsync,
    updateFilter: updateFilterMutation.mutateAsync,
    deleteFilter: deleteFilterMutation.mutateAsync,
    addCountdown: addCountdownMutation.mutateAsync,
    updateCountdown: updateCountdownMutation.mutateAsync,
    deleteCountdown: deleteCountdownMutation.mutateAsync,
    updateSettings: updateSettingsMutation.mutateAsync,
    addReminder: addReminderMutation.mutateAsync,
    updateReminder: updateReminderMutation.mutateAsync,
    deleteReminder: deleteReminderMutation.mutateAsync,
    inviteMember: inviteMemberMutation.mutateAsync,
    updateMember: updateMemberMutation.mutateAsync,
    removeMember: removeMemberMutation.mutateAsync,
    setAssignees: setAssigneesMutation.mutateAsync,
    addSubscription: addSubscriptionMutation.mutateAsync,
    deleteSubscription: deleteSubscriptionMutation.mutateAsync,
    syncSubscription: syncSubscriptionMutation.mutateAsync,
  };
}
