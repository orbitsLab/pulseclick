"use client";

import React, { ComponentProps, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/reui/badge";
import {
  Kanban,
  KanbanBoard,
  KanbanColumn,
  KanbanColumnContent,
  KanbanColumnHandle,
  KanbanItem,
  KanbanItemHandle,
  KanbanOverlay,
  type KanbanCommitMeta,
} from "@/components/reui/kanban";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  GripVerticalIcon,
  Plus,
  CheckCircle2,
  Circle,
  Calendar,
  Folder,
  ArrowRight,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Check,
  X,
} from "lucide-react";
import { Task } from "@/hooks/use-workspace";
import { formatShortDate, getTodayISO, addDays, formatTaskSchedule } from "@/lib/date-utils";
import { useWorkspaceContext } from "@/context/workspace-context";
import { cn } from "@/lib/utils";

const COLUMN_CONFIG: Record<
  string,
  {
    title: string;
    dotColor: string;
    pillClass: string;
  }
> = {
  TODO: {
    title: "To Do",
    dotColor: "bg-[#9b9a97]",
    pillClass: "bg-[#ebeced] text-[#9b9a97] dark:bg-[#2f2f2f] dark:text-[#9b9b9b]",
  },
  IN_PROGRESS: {
    title: "In Progress",
    dotColor: "bg-[#2383e2]",
    pillClass: "bg-[#ddebf1] text-[#0b6e99] dark:bg-[#213041] dark:text-[#e5f2fc]",
  },
  DONE: {
    title: "Done",
    dotColor: "bg-[#0f7b6c]",
    pillClass: "bg-[#ddedea] text-[#0f7b6c] dark:bg-[#2a533c] dark:text-[#e8f1ec]",
  },
};

function groupTasksByColumn(taskList: Task[]): Record<string, Task[]> {
  const activeTasks = (taskList || []).filter((t) => !t.isTrash);
  return {
    TODO: activeTasks.filter(
      (t) => !t.completed && (t.kanbanStatus === "TODO" || !t.kanbanStatus)
    ),
    IN_PROGRESS: activeTasks.filter(
      (t) => !t.completed && t.kanbanStatus === "IN_PROGRESS"
    ),
    DONE: activeTasks.filter((t) => t.completed || t.kanbanStatus === "DONE"),
  };
}

interface TaskCardProps extends Omit<
  ComponentProps<typeof KanbanItem>,
  "value" | "children"
> {
  task: Task;
  asHandle?: boolean;
  isOverlay?: boolean;
  isSelected?: boolean;
  today: string;
  onSelect?: () => void;
  onToggleComplete?: (completed: boolean) => void;
  onMoveStatus?: (status: "TODO" | "IN_PROGRESS" | "DONE") => void;
  onToggleSubtask?: (taskId: string, subtaskId: string, completed: boolean) => void;
}

function TaskCard({
  task,
  asHandle,
  isOverlay,
  isSelected,
  today,
  onSelect,
  onToggleComplete,
  onMoveStatus,
  onToggleSubtask,
  ...props
}: TaskCardProps) {
  const context = useWorkspaceContext();
  const [isExpanded, setIsExpanded] = useState(false);
  const completedSubtasks =
    task.subtasks?.filter((s) => s.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;

  const currentStatus = useMemo(() => {
    if (task.completed) return "DONE";
    if (task.kanbanStatus === "IN_PROGRESS") return "IN_PROGRESS";
    if (task.kanbanStatus === "DONE") return "DONE";
    return "TODO";
  }, [task.completed, task.kanbanStatus]);

  const isOverdue = useMemo(() => {
    if (!task.dueDate || task.completed) return false;
    return task.dueDate < today;
  }, [task.dueDate, task.completed, today]);

  const tomorrow = useMemo(() => addDays(today, 1), [today]);
  const schedule = useMemo(() => formatTaskSchedule(task), [task]);

  // Priority and completion card styling
  const priorityCardStyles = useMemo(() => {
    if (task.completed) {
      return "bg-[var(--app-panel)] border-[var(--app-border)]/60 text-[var(--app-muted)]";
    }
    return "border-[var(--app-border)] bg-[var(--app-panel)] hover:border-[var(--app-muted)]/60";
  }, [task.completed]);

  const cardContent = (
    <Card
      size="sm"
      onClick={onSelect}
      className={cn(
        "group/card flex flex-col gap-2 rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel)] p-2.5 text-left transition-colors shadow-[0_1px_2px_rgba(15,15,15,0.04)]",
        priorityCardStyles,
        asHandle && !isOverlay && "cursor-grab active:cursor-grabbing",
        isSelected &&
          "ring-2 ring-[var(--app-accent)] border-[var(--app-accent)]",
        isOverlay &&
          "rotate-1 shadow-xl border-[var(--app-accent)] ring-2 ring-[var(--app-accent)]/30 cursor-grabbing"
      )}
    >
      <CardContent className="flex flex-col gap-2 p-0">
        {/* Top Header: Checkbox + Title + Priority Badge */}
        {(() => {
          const isWontDo = Boolean(task.completed && task.kanbanStatus === "WONT_DO");
          return (
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleComplete?.(!task.completed);
                  }}
                  className="text-[var(--app-muted)] hover:text-emerald-500 transition-colors mt-0.5 shrink-0 cursor-pointer"
                  title={
                    task.completed
                      ? isWontDo
                        ? "Won't Do (Click to mark incomplete)"
                        : "Completed (Click to mark incomplete)"
                      : "Mark complete"
                  }
                >
                  {task.completed ? (
                    isWontDo ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-rose-500/15 text-rose-500 border border-rose-500/30">
                        <X className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 fill-emerald-500/10" />
                    )
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </button>
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <span
                    className={cn(
                      "line-clamp-2 app-heading font-semibold text-[var(--app-text)] flex-1",
                      task.completed &&
                        "line-through opacity-60 text-[var(--app-muted)]"
                    )}
                  >
                    {task.title}
                  </span>
                  {isWontDo && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.2 app-meta font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25">
                      Won&apos;t Do
                    </span>
                  )}
                </div>
              </div>

          {/* Priority Badge */}
          {task.priority === 3 && (
            <Badge
              variant="destructive-outline"
              className="pointer-events-none h-5 shrink-0 rounded-md px-1.5 app-meta font-semibold"
            >
              High
            </Badge>
          )}
          {task.priority === 2 && (
            <Badge
              variant="warning-outline"
              className="pointer-events-none h-5 shrink-0 rounded-md px-1.5 app-meta font-semibold"
            >
              Medium
            </Badge>
          )}
          {task.priority === 1 && (
            <Badge
              variant="primary-outline"
              className="pointer-events-none h-5 shrink-0 rounded-md px-1.5 app-meta font-semibold"
            >
              Low
            </Badge>
          )}
        </div>
          );
        })()}

        {/* Task Description */}
        {task.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-[var(--app-muted)] app-body pl-6">
            {task.description}
          </p>
        )}

        {/* Expandable Subtask List */}
        {totalSubtasks > 0 && (
          <div
            className={cn(
              "overflow-hidden transition-all duration-300 ease-in-out",
              isExpanded
                ? "max-h-96 opacity-100 mt-1 pt-1 pb-0.5 border-t border-[var(--app-border)]/40"
                : "max-h-0 opacity-0"
            )}
          >
            <div className="flex flex-col gap-1 pl-6">
              {task.subtasks.map((st) => (
                <div
                  key={st.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSubtask?.(task.id, st.id, !st.completed);
                  }}
                  className="group/subtask flex items-center gap-2 py-0.5 px-1 rounded hover:bg-[var(--app-panel-alt)]/60 transition-colors cursor-pointer"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSubtask?.(task.id, st.id, !st.completed);
                    }}
                    className={cn(
                      "flex h-3.5 w-3.5 items-center justify-center rounded border transition-all mt-0.5 shrink-0 cursor-pointer",
                      st.completed
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-[var(--app-border)] hover:border-[var(--app-accent)] text-transparent"
                    )}
                    title={st.completed ? "Mark incomplete" : "Mark complete"}
                  >
                    {st.completed && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </button>
                  <span
                    className={cn(
                      "app-body text-xs text-[var(--app-text)] flex-1 min-w-0 truncate select-none",
                      st.completed && "line-through text-[var(--app-muted)] opacity-60"
                    )}
                  >
                    {st.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Unified Bottom Row: List, Date, Tags, Subtasks expander, Assignee + Status Actions */}
        <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-[var(--app-border)]/60 app-meta text-[var(--app-muted)]">
          {/* Left: Metadata chips */}
          <div className="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">
            {/* List */}
            {task.list && (
              <span
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 app-meta font-medium bg-[var(--app-panel-alt)] border border-[var(--app-border)]/80 shrink-0"
                style={{ color: task.list.color || undefined }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: task.list.color || "var(--app-accent)",
                  }}
                />
                <span className="truncate max-w-24">{task.list.name}</span>
              </span>
            )}

            {/* Belonging Group (Notion rounded border style) */}
            {(() => {
              const group = task.group || (context?.taskGroups || []).find((g) => g.id === task.groupId);
              if (!group) return null;
              return (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium border shrink-0"
                  style={{
                    backgroundColor: `${group.color || "#4772fa"}20`,
                    borderColor: `${group.color || "#4772fa"}40`,
                    color: group.color || "var(--app-text)",
                  }}
                >
                  <Folder className="h-2 w-2" />
                  <span className="truncate max-w-20">{group.name}</span>
                </span>
              );
            })()}

            {/* Due Date & Schedule */}
            {schedule && (
              <div
                className={cn(
                  "inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium tabular-nums app-meta shrink-0",
                  schedule.isOverdue
                    ? "bg-rose-500/15 text-rose-400 border border-rose-500/30 font-bold"
                    : schedule.isDueToday
                    ? "bg-[var(--app-accent)]/15 text-[var(--app-accent-text)] font-bold border border-[var(--app-accent)]/30"
                    : schedule.isDueTomorrow
                    ? "bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30"
                    : "bg-[var(--app-panel-alt)] text-[var(--app-muted)] border border-[var(--app-border)]/60"
                )}
              >
                <Calendar className="h-2.5 w-2.5 shrink-0" />
                <time className="whitespace-nowrap">
                  {schedule.dateLabel}
                  {schedule.timeLabel && ` · ${schedule.timeLabel}`}
                </time>
                {schedule.durationBadge && (
                  <span className="ml-0.5 rounded px-1 py-0.2 bg-[var(--app-accent)]/20 text-[var(--app-accent-text)] font-mono app-meta font-semibold">
                    {schedule.durationBadge}
                  </span>
                )}
              </div>
            )}

            {/* Tags */}
            {task.tags &&
              task.tags.map((t) => (
                <span
                  key={t.tag?.id || t.tagId}
                  className="inline-flex items-center rounded px-1.5 py-0.5 app-meta text-[var(--app-muted)] bg-[var(--app-panel-alt)]/60 border border-[var(--app-border)]/50 shrink-0"
                >
                  #{t.tag?.name || "tag"}
                </span>
              ))}

            {/* Subtasks expand toggle pill */}
            {totalSubtasks > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsExpanded((prev) => !prev);
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 app-meta font-medium transition-colors cursor-pointer shrink-0",
                  isExpanded
                    ? "bg-[var(--app-accent)]/20 text-[var(--app-accent-text)] border border-[var(--app-accent)]/40"
                    : "bg-[var(--app-panel-alt)] text-[var(--app-muted)] hover:text-[var(--app-text)] border border-[var(--app-border)]/70"
                )}
                title={isExpanded ? "Collapse subtasks" : "Expand subtasks"}
              >
                <CheckCircle2 className="h-2.5 w-2.5" />
                <span>
                  {completedSubtasks}/{totalSubtasks}
                </span>
                <ChevronDown
                  className={cn(
                    "h-2.5 w-2.5 transition-transform duration-300",
                    isExpanded && "rotate-180"
                  )}
                />
              </button>
            )}

            {/* Assignees */}
            {task.assignees && task.assignees.length > 0 && (
              <div className="flex -space-x-1 shrink-0">
                {task.assignees.slice(0, 2).map((a, i) => {
                  const name = a.member?.displayName || a.member?.email || "?";
                  return (
                    <Avatar key={i} className="size-4 border border-[var(--app-panel)]">
                      <AvatarFallback className="app-meta bg-[var(--app-panel-alt)] text-[var(--app-text)] font-semibold">
                        {name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Quick column transition buttons (<- To Do, Progress ->) */}
          {!isOverlay && onMoveStatus && (
            <div className="flex items-center gap-1 shrink-0">
              {currentStatus !== "TODO" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveStatus("TODO");
                  }}
                  className="rounded px-1.5 py-0.5 app-meta font-medium text-[var(--app-muted)] hover:bg-[var(--app-panel-alt)] hover:text-[var(--app-text)] transition-colors flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                  title="Move to To Do"
                >
                  <ArrowLeft className="h-2.5 w-2.5" /> To Do
                </button>
              )}
              {currentStatus !== "IN_PROGRESS" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveStatus("IN_PROGRESS");
                  }}
                  className="rounded px-1.5 py-0.5 app-meta font-medium text-amber-500 hover:text-amber-400 hover:bg-amber-500/10 transition-colors flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                  title="Move to In Progress"
                >
                  In Progress
                </button>
              )}
              {currentStatus !== "DONE" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveStatus("DONE");
                  }}
                  className="rounded px-1.5 py-0.5 app-meta font-medium text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                  title="Move to Done"
                >
                  Done <ArrowRight className="h-2.5 w-2.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <KanbanItem value={task.id} {...props}>
      {asHandle && !isOverlay ? (
        <KanbanItemHandle>{cardContent}</KanbanItemHandle>
      ) : (
        cardContent
      )}
    </KanbanItem>
  );
}

export function KanbanColumnSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-2.5 p-0.5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col gap-2 rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel)] p-2.5"
          style={{ opacity: Math.max(0.35, 1 - i * 0.25) }}
        >
          {/* Header: Checkbox + Title + Priority */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Skeleton className="h-4 w-4 rounded-full shrink-0 bg-[var(--app-panel-alt)]" />
              <Skeleton
                className="h-4 rounded bg-[var(--app-panel-alt)]"
                style={{ width: `${Math.max(40, 75 - i * 15)}%` }}
              />
            </div>
            <Skeleton className="h-4.5 w-10 rounded-md bg-[var(--app-panel-alt)]/70 shrink-0" />
          </div>

          {/* Description line placeholder */}
          <Skeleton className="h-3 rounded w-1/2 bg-[var(--app-panel-alt)]/50 ml-6" />

          {/* Bottom metadata row */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--app-border)]/40">
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-4 w-16 rounded bg-[var(--app-panel-alt)]/60" />
              <Skeleton className="h-4 w-14 rounded bg-[var(--app-panel-alt)]/60" />
            </div>
            <Skeleton className="h-4 w-16 rounded bg-[var(--app-panel-alt)]/60" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface TaskColumnProps extends Omit<
  ComponentProps<typeof KanbanColumn>,
  "children"
> {
  tasks: Task[];
  isOverlay?: boolean;
  isLoading?: boolean;
  selectedTaskId: string | null;
  today: string;
  onSelectTask: (taskId: string) => void;
  onQuickAdd: (status: "TODO" | "IN_PROGRESS" | "DONE") => void;
  onToggleComplete: (taskId: string, completed: boolean) => void;
  onMoveStatus: (taskId: string, status: "TODO" | "IN_PROGRESS" | "DONE") => void;
  onToggleSubtask?: (taskId: string, subtaskId: string, completed: boolean) => void;
}

function TaskColumn({
  value,
  tasks,
  isOverlay,
  isLoading,
  selectedTaskId,
  today,
  onSelectTask,
  onQuickAdd,
  onToggleComplete,
  onMoveStatus,
  onToggleSubtask,
  ...props
}: TaskColumnProps) {
  const config = COLUMN_CONFIG[value] || {
    title: value,
    dotColor: "bg-[#9b9a97]",
    pillClass: "bg-[#ebeced] text-[#9b9a97] dark:bg-[#2f2f2f] dark:text-[#9b9b9b]",
  };

  return (
    <KanbanColumn
      value={value}
      {...props}
      className={cn(
        "flex flex-col min-w-[280px] flex-1 h-full min-h-0",
        isOverlay && "opacity-90 rotate-0.5 shadow-xl cursor-grabbing"
      )}
    >
      <Card className="flex flex-col h-full rounded-lg border border-[var(--app-border)] bg-[var(--app-panel-alt)]/40 p-2.5 shadow-none min-h-0 overflow-hidden">
        <CardHeader className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--app-border)] p-0 shrink-0">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] text-xs font-medium",
                config.pillClass
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", config.dotColor)} />
              {config.title}
            </span>
            <span className="text-xs text-[var(--app-muted)] font-normal ml-0.5">
              {tasks.length}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="icon-xs"
              variant="ghost"
              onClick={() =>
                onQuickAdd(value as "TODO" | "IN_PROGRESS" | "DONE")
              }
              className="text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-panel)] cursor-pointer"
              title={`Add task to ${config.title}`}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
            <KanbanColumnHandle
              render={(handleProps) => (
                <Button
                  {...handleProps}
                  size="icon-xs"
                  variant="ghost"
                  className="text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-panel)] cursor-grab active:cursor-grabbing"
                  title="Drag column"
                >
                  <GripVerticalIcon className="h-3.5 w-3.5" />
                </Button>
              )}
            />
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col p-0 overflow-hidden min-h-0 -mr-2">
          <ScrollArea className="flex-1 h-full min-h-0">
            <KanbanColumnContent
              value={value}
              className="flex flex-col gap-2.5 min-h-[160px] pl-0.5 pr-3.5 pt-0.5 pb-3"
            >
              {isLoading && tasks.length === 0 ? (
                <KanbanColumnSkeleton count={2} />
              ) : tasks.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-[6px] border border-dashed border-[var(--app-border)] p-6 text-center text-xs text-[var(--app-muted)] min-h-[140px] gap-2">
                  <span>No tasks in {config.title}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onQuickAdd(value as "TODO" | "IN_PROGRESS" | "DONE")
                    }
                    className="h-7 text-xs text-[var(--app-accent)] hover:text-[var(--app-accent)] hover:bg-[var(--app-panel-hover)] rounded-[4px] cursor-pointer"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add task
                  </Button>
                </div>
              ) : (
                tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    asHandle={!isOverlay}
                    isOverlay={isOverlay}
                    isSelected={selectedTaskId === task.id}
                    today={today}
                    onSelect={() => onSelectTask(task.id)}
                    onToggleComplete={(completed) =>
                      onToggleComplete(task.id, completed)
                    }
                    onMoveStatus={(status) => onMoveStatus(task.id, status)}
                    onToggleSubtask={onToggleSubtask}
                  />
                ))
              )}
            </KanbanColumnContent>
          </ScrollArea>
        </CardContent>
      </Card>
    </KanbanColumn>
  );
}

interface TaskKanbanViewProps {
  tasks: Task[];
  selectedTaskId: string | null;
  onSelectTask: (taskId: string) => void;
  onUpdateStatus: (
    taskId: string,
    status: "TODO" | "IN_PROGRESS" | "DONE"
  ) => void;
  onQuickAdd: (status: "TODO" | "IN_PROGRESS" | "DONE") => void;
}

export function TaskKanbanView({
  tasks,
  selectedTaskId,
  onSelectTask,
  onUpdateStatus,
  onQuickAdd,
}: TaskKanbanViewProps) {
  const context = useWorkspaceContext();
  const today = getTodayISO();
  const [activeMobileColumn, setActiveMobileColumn] = useState<string>("TODO");

  // Initialize and synchronize columns from live tasks
  const [columns, setColumns] = useState<Record<string, Task[]>>(() =>
    groupTasksByColumn(tasks)
  );

  useEffect(() => {
    setColumns(groupTasksByColumn(tasks));
  }, [tasks]);

  const handleToggleComplete = (taskId: string, completed: boolean) => {
    const nextStatus = completed ? "DONE" : "TODO";
    onUpdateStatus(taskId, nextStatus);
    if (context.toggleComplete) {
      context.toggleComplete({ taskId, completed });
    }
  };

  const handleMoveStatus = (
    taskId: string,
    status: "TODO" | "IN_PROGRESS" | "DONE"
  ) => {
    onUpdateStatus(taskId, status);
  };

  const handleToggleSubtask = (
    taskId: string,
    subtaskId: string,
    completed: boolean
  ) => {
    const targetTask = tasks.find((t) => t.id === taskId);
    if (!targetTask) return;
    const nextSubtasks = (targetTask.subtasks || []).map((s) =>
      s.id === subtaskId ? { ...s, completed } : s
    );
    const allDone = nextSubtasks.length > 0 && nextSubtasks.every((s) => s.completed);
    if (allDone && !targetTask.completed) {
      context?.updateTask?.({ taskId, subtasks: nextSubtasks, completed: true, kanbanStatus: "DONE" });
    } else if (!allDone && targetTask.completed && nextSubtasks.length > 0) {
      context?.updateTask?.({ taskId, subtasks: nextSubtasks, completed: false, kanbanStatus: "TODO" });
    } else {
      context?.updateTask?.({ taskId, subtasks: nextSubtasks });
    }
  };

  const handleValueCommit = (
    _finalValue: Record<string, Task[]>,
    meta: KanbanCommitMeta<Task>
  ) => {
    if (meta.kind === "item" && meta.activeContainer !== meta.overContainer) {
      const taskId = String(meta.event.active.id);
      const newStatus = meta.overContainer as "TODO" | "IN_PROGRESS" | "DONE";
      onUpdateStatus(taskId, newStatus);
    }
  };

  const isInitialLoading =
    (context?.isInitialLoadingTasks || (context?.isLoadingTasks && !context?.hasLoadedTasksOnce)) &&
    tasks.length === 0;

  return (
    <div className="flex-1 h-full overflow-hidden flex flex-col">
      {/* Mobile Column Switcher Segmented Control (< md) */}
      <div className="flex md:hidden items-center rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel-hover)] p-0.5 mb-2.5 shrink-0">
        {(
          [
            { id: "TODO", label: "To Do", dotColor: "bg-slate-400" },
            { id: "IN_PROGRESS", label: "In Progress", dotColor: "bg-amber-400" },
            { id: "DONE", label: "Done", dotColor: "bg-emerald-400" },
          ] as const
        ).map((col) => {
          const count = columns[col.id]?.length || 0;
          const isActive = activeMobileColumn === col.id;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => setActiveMobileColumn(col.id)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-[3px] py-1 text-xs font-medium transition-colors cursor-pointer",
                isActive
                  ? "bg-[var(--app-panel)] text-[var(--app-text)] font-semibold shadow-xs border border-[var(--app-border)]"
                  : "text-[var(--app-muted)] hover:text-[var(--app-text)]"
              )}
            >
              <span className={cn("h-2 w-2 rounded-full", col.dotColor)} />
              <span>{col.label}</span>
              <span className="app-meta text-[var(--app-muted)] font-mono">({count})</span>
            </button>
          );
        })}
      </div>

      <Kanban
        value={columns}
        onValueChange={setColumns}
        onValueCommit={handleValueCommit}
        getItemValue={(item) => item.id}
        className="flex-1 h-full overflow-hidden flex flex-col"
      >
        <KanbanBoard className="grid h-full auto-rows-fr grid-cols-1 md:grid-cols-3 gap-4 overflow-y-auto md:overflow-hidden pb-4 min-h-0">
          {Object.entries(columns).map(([columnValue, colTasks]) => {
            const isHiddenOnMobile = columnValue !== activeMobileColumn;
            return (
              <div
                key={columnValue}
                className={cn(
                  "h-full min-h-0",
                  isHiddenOnMobile ? "hidden md:flex flex-col" : "flex flex-col"
                )}
              >
                <TaskColumn
                  value={columnValue}
                  tasks={colTasks}
                  isLoading={isInitialLoading}
                  selectedTaskId={selectedTaskId}
                  today={today}
                  onSelectTask={onSelectTask}
                  onQuickAdd={onQuickAdd}
                  onToggleComplete={handleToggleComplete}
                  onMoveStatus={handleMoveStatus}
                  onToggleSubtask={handleToggleSubtask}
                />
              </div>
            );
          })}
        </KanbanBoard>

        <KanbanOverlay>
          {({ value, variant }) => {
            if (variant === "column") {
              const colTasks = columns[String(value)] ?? [];
              return (
                <TaskColumn
                  value={String(value)}
                  tasks={colTasks}
                  selectedTaskId={selectedTaskId}
                  today={today}
                  onSelectTask={onSelectTask}
                  onQuickAdd={onQuickAdd}
                  onToggleComplete={handleToggleComplete}
                  onMoveStatus={handleMoveStatus}
                  onToggleSubtask={handleToggleSubtask}
                  isOverlay
                />
              );
            }

            const task = Object.values(columns)
              .flat()
              .find((t) => t.id === value);

            if (!task) return null;

            return (
              <TaskCard
                task={task}
                today={today}
                isOverlay
              />
            );
          }}
        </KanbanOverlay>
      </Kanban>
    </div>
  );
}
