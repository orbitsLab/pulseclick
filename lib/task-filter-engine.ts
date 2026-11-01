import { Task } from "@/hooks/use-workspace";
import { FilterQuery, FilterRule, FilterNode } from "@/components/reui/filters/filters-types";
import { resolveFilterDate, FilterDateValue } from "@/components/reui/filters/filters-date";
import { format, isBefore, isAfter, isEqual, startOfDay } from "date-fns";

type DateVal = FilterDateValue | [FilterDateValue, FilterDateValue];

function toDayString(date: Date): string {
  return format(startOfDay(date), "yyyy-MM-dd");
}

function evaluateDateRule(taskDateStr: string | null | undefined, operator: string, value: unknown): boolean {
  if (operator === "empty") return !taskDateStr;
  if (operator === "not_empty") return Boolean(taskDateStr);
  if (!taskDateStr) return false;

  const taskDate = new Date(`${taskDateStr}T00:00:00`);
  if (isNaN(taskDate.getTime())) return false;
  const taskDayStr = toDayString(taskDate);

  const typedVal = value as DateVal | undefined;
  if (!typedVal) return true;

  if (Array.isArray(typedVal)) {
    const fromDate = resolveFilterDate(typedVal[0]);
    const toDate = resolveFilterDate(typedVal[1]);
    if (!fromDate || !toDate) return true;

    const fromDayStr = toDayString(fromDate);
    const toDayStr = toDayString(toDate);
    const minDay = fromDayStr <= toDayStr ? fromDayStr : toDayStr;
    const maxDay = fromDayStr <= toDayStr ? toDayStr : fromDayStr;

    const inRange = taskDayStr >= minDay && taskDayStr <= maxDay;
    return operator === "between" ? inRange : !inRange;
  }

  const targetDate = resolveFilterDate(typedVal);
  if (!targetDate) return true;
  const targetDayStr = toDayString(targetDate);

  switch (operator) {
    case "is":
      return taskDayStr === targetDayStr;
    case "is_not":
      return taskDayStr !== targetDayStr;
    case "is_before":
      return taskDayStr < targetDayStr;
    case "is_after":
      return taskDayStr > targetDayStr;
    case "is_on_or_before":
      return taskDayStr <= targetDayStr;
    case "is_on_or_after":
      return taskDayStr >= targetDayStr;
    default:
      return true;
  }
}

function evaluatePriorityRule(taskPriority: number, operator: string, value: unknown): boolean {
  // Mapping priority numbers to values
  // 3 -> "high", 2 -> "medium", 1 -> "low", 0 -> "none"
  const priorityMap: Record<number, string> = { 3: "high", 2: "medium", 1: "low", 0: "none" };
  const taskPrioKey = priorityMap[taskPriority] || "none";

  const values: string[] = Array.isArray(value)
    ? (value as string[])
    : typeof value === "string"
    ? [value]
    : [];

  if (values.length === 0) return true;

  const matches = values.includes(taskPrioKey);

  if (operator === "is" || operator === "is_any_of") return matches;
  if (operator === "is_not" || operator === "is_none_of") return !matches;
  return true;
}

function evaluateStatusRule(task: Task, operator: string, value: unknown): boolean {
  let taskStatus = "open";
  if (task.completed) {
    taskStatus = "done";
  } else if (task.kanbanStatus === "IN_PROGRESS") {
    taskStatus = "in-progress";
  }

  const values: string[] = Array.isArray(value)
    ? (value as string[])
    : typeof value === "string"
    ? [value]
    : [];

  if (values.length === 0) return true;

  const matches = values.includes(taskStatus);
  if (operator === "is" || operator === "is_any_of") return matches;
  if (operator === "is_not" || operator === "is_none_of") return !matches;
  return true;
}

function evaluateListRule(taskListId: string | null | undefined, operator: string, value: unknown): boolean {
  const currentListId = taskListId || "inbox";
  const values: string[] = Array.isArray(value)
    ? (value as string[])
    : typeof value === "string"
    ? [value]
    : [];

  if (values.length === 0) return true;

  const matches = values.includes(currentListId);
  if (operator === "is" || operator === "is_any_of") return matches;
  if (operator === "is_not" || operator === "is_none_of") return !matches;
  return true;
}

function evaluateTagsRule(task: Task, operator: string, value: unknown): boolean {
  const taskTagIds = (task.tags || []).map((t) => (t.tag?.id || t.tagId || (t as any).id)).filter(Boolean);
  const taskTagNames = (task.tags || []).map((t) => t.tag?.name).filter(Boolean);

  const values: string[] = Array.isArray(value)
    ? (value as string[])
    : typeof value === "string"
    ? [value]
    : [];

  if (values.length === 0) return true;

  const hasOverlap = values.some(
    (v) => taskTagIds.includes(v) || taskTagNames.some((n) => n?.toLowerCase() === v.toLowerCase())
  );

  if (operator === "is_any_of" || operator === "is") return hasOverlap;
  if (operator === "is_none_of" || operator === "is_not") return !hasOverlap;
  if (operator === "empty") return taskTagIds.length === 0;
  if (operator === "not_empty") return taskTagIds.length > 0;
  return true;
}

function evaluateRule(task: Task, rule: FilterRule): boolean {
  const fieldKey = rule.path[0];
  let result = true;

  switch (fieldKey) {
    case "dueDate":
    case "date":
      result = evaluateDateRule(task.dueDate || task.startDate, rule.operator, rule.value);
      break;
    case "priority":
      result = evaluatePriorityRule(task.priority, rule.operator, rule.value);
      break;
    case "status":
      result = evaluateStatusRule(task, rule.operator, rule.value);
      break;
    case "list":
    case "listId":
      result = evaluateListRule(task.listId, rule.operator, rule.value);
      break;
    case "tags":
      result = evaluateTagsRule(task, rule.operator, rule.value);
      break;
    case "title":
      if (typeof rule.value === "string" && rule.value.trim()) {
        const query = rule.value.toLowerCase().trim();
        const titleMatches = task.title.toLowerCase().includes(query);
        result = rule.operator === "not_contains" ? !titleMatches : titleMatches;
      }
      break;
    default:
      result = true;
  }

  return rule.negated ? !result : result;
}

function evaluateNode(task: Task, node: FilterNode): boolean {
  if (node.type === "rule") {
    return evaluateRule(task, node);
  }

  if (node.type === "group") {
    if (!node.rules || node.rules.length === 0) return true;
    if (node.combinator === "or") {
      return node.rules.some((sub) => evaluateNode(task, sub));
    }
    // "and"
    return node.rules.every((sub) => evaluateNode(task, sub));
  }

  return true;
}

export function filterTasks(tasks: Task[], query: FilterQuery | null | undefined): Task[] {
  if (!query || !query.rules || query.rules.length === 0) return tasks;
  return tasks.filter((task) => evaluateNode(task, query));
}
