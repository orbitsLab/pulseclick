"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  CheckCircle2,
  Flame,
  Timer,
  Volume2,
  VolumeX,
  CloudRain,
  Radio,
  Clock,
} from "lucide-react";
import { Task, Habit, PomodoroStats } from "@/hooks/use-workspace";
import { useWorkspaceContext } from "@/context/workspace-context";
import { getTodayISO } from "@/lib/date-utils";
import {
  playPomodoroBellSound,
  playClickSound,
  startAmbientSound,
  stopAmbientSound,
} from "@/lib/sound-utils";

interface PomodoroViewProps {
  tasks: Task[];
  habits?: Habit[];
  stats: PomodoroStats;
  onLogPomodoro: (params: { taskId?: string; durationMinutes: number }) => Promise<any>;
}

type PomoMode = "focus" | "focus45" | "focus90" | "shortBreak" | "longBreak";
type AmbientType = "off" | "rain" | "whitenoise" | "clock";

const MODE_DURATIONS: Record<PomoMode, number> = {
  focus: 25 * 60,
  focus45: 45 * 60,
  focus90: 90 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60,
};

export function PomodoroView({ tasks, habits: propHabits, stats, onLogPomodoro }: PomodoroViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const context = useWorkspaceContext();

  const habits = propHabits || context?.habits || [];

  const modeParam = searchParams.get("mode") as PomoMode | null;
  const initialMode = modeParam && MODE_DURATIONS[modeParam] ? modeParam : "focus";

  const habitIdParam = searchParams.get("habitId");
  const taskIdParam = searchParams.get("taskId");

  const [mode, setMode] = useState<PomoMode>(initialMode);
  const [timeLeft, setTimeLeft] = useState<number>(MODE_DURATIONS[initialMode]);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [selectedTarget, setSelectedTarget] = useState<string>(() => {
    if (habitIdParam) return `habit:${habitIdParam}`;
    if (taskIdParam) return `task:${taskIdParam}`;
    return "";
  });
  const [ambientSound, setAmbientSound] = useState<AmbientType>("off");

  useEffect(() => {
    if (habitIdParam) {
      setSelectedTarget(`habit:${habitIdParam}`);
    } else if (taskIdParam) {
      setSelectedTarget(`task:${taskIdParam}`);
    }
  }, [habitIdParam, taskIdParam]);

  useEffect(() => {
    if (modeParam && MODE_DURATIONS[modeParam] && modeParam !== mode) {
      setMode(modeParam);
      setTimeLeft(MODE_DURATIONS[modeParam]);
      setIsRunning(false);
      stopAmbientSound();
    }
  }, [modeParam]);

  const activeTasks = tasks.filter((t) => !t.completed);

  // Timer interval effect
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;

    if (isRunning && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (isRunning && timeLeft === 0) {
      // Completed!
      setIsRunning(false);
      stopAmbientSound();
      playPomodoroBellSound();

      if (mode.startsWith("focus")) {
        const durationMinutes = Math.round(MODE_DURATIONS[mode] / 60);
        const [type, id] = selectedTarget.includes(":")
          ? selectedTarget.split(":")
          : ["task", selectedTarget];

        if (type === "habit" && id) {
          if (context?.toggleHabitCheck) {
            context.toggleHabitCheck({ habitId: id, date: getTodayISO() });
          }
          onLogPomodoro({
            durationMinutes,
          });
        } else {
          onLogPomodoro({
            taskId: id || undefined,
            durationMinutes,
          });
        }

        // Switch to short break
        setMode("shortBreak");
        setTimeLeft(MODE_DURATIONS.shortBreak);
      } else {
        // Break ended -> switch back to focus
        setMode("focus");
        setTimeLeft(MODE_DURATIONS.focus);
      }
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isRunning, timeLeft, mode, selectedTarget, onLogPomodoro, context]);

  // Ambient sound synthesizer effect
  useEffect(() => {
    if (isRunning && ambientSound !== "off") {
      const stopFn = startAmbientSound(ambientSound);
      return () => {
        stopFn();
      };
    } else {
      stopAmbientSound();
    }
  }, [isRunning, ambientSound]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      stopAmbientSound();
    };
  }, []);

  function switchMode(newMode: PomoMode) {
    setIsRunning(false);
    stopAmbientSound();
    setMode(newMode);
    setTimeLeft(MODE_DURATIONS[newMode]);
    const params = new URLSearchParams(searchParams.toString());
    params.set("mode", newMode);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function toggleRunning() {
    playClickSound();
    setIsRunning(!isRunning);
  }

  function handleReset() {
    setIsRunning(false);
    stopAmbientSound();
    setTimeLeft(MODE_DURATIONS[mode]);
  }

  // Format MM:SS
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeFormatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  // Circular progress calculations
  const totalSeconds = MODE_DURATIONS[mode];
  const progressPercent = ((totalSeconds - timeLeft) / totalSeconds) * 100;
  const strokeDashoffset = 565 - (565 * progressPercent) / 100;

  return (
    <div className="flex-1 flex flex-col items-center justify-between rounded-[8px] border border-[var(--app-border)] bg-[var(--app-panel)] p-4 sm:p-6 transition-colors max-w-2xl mx-auto w-full overflow-y-auto">
      {/* Mode Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel)] p-0.5 w-full max-w-lg justify-center">
        <button
          type="button"
          onClick={() => switchMode("focus")}
          className={`rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${ mode === "focus" ? "bg-[var(--app-hover)] text-[var(--app-text)] font-semibold shadow-xs" : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]/50" }`}
        >
          <span>25m Focus</span>
        </button>
        <button
          type="button"
          onClick={() => switchMode("focus45")}
          className={`rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${ mode === "focus45" ? "bg-[var(--app-hover)] text-[var(--app-text)] font-semibold shadow-xs" : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]/50" }`}
        >
          <span>45m Focus</span>
        </button>
        <button
          type="button"
          onClick={() => switchMode("focus90")}
          className={`rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${ mode === "focus90" ? "bg-[var(--app-hover)] text-[var(--app-text)] font-semibold shadow-xs" : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]/50" }`}
        >
          <span>1.5h Focus</span>
        </button>
        <button
          type="button"
          onClick={() => switchMode("shortBreak")}
          className={`rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${ mode === "shortBreak" ? "bg-[var(--app-hover)] text-[var(--app-text)] font-semibold shadow-xs" : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]/50" }`}
        >
          <span>5m Break</span>
        </button>
        <button
          type="button"
          onClick={() => switchMode("longBreak")}
          className={`rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${ mode === "longBreak" ? "bg-[var(--app-hover)] text-[var(--app-text)] font-semibold shadow-xs" : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]/50" }`}
        >
          <span>15m Break</span>
        </button>
      </div>

      {/* Task & Habit Linking Selector */}
      <div className="mt-4 w-full max-w-sm">
        <select
          value={selectedTarget}
          onChange={(e) => setSelectedTarget(e.target.value)}
          className="w-full rounded-[4px] border border-[var(--app-border)] bg-[var(--app-panel)] px-3 py-1.5 text-xs text-[var(--app-text)] focus:outline-none focus:border-[var(--app-accent)] text-center cursor-pointer"
        >
          <option value="">🎯 Link timer to a task or habit (Optional)...</option>
          {activeTasks.length > 0 && (
            <optgroup label="Tasks">
              {activeTasks.map((t) => (
                <option key={t.id} value={`task:${t.id}`}>
                  📋 {t.title} {t.pomodoroCount > 0 ? `(🍅 ${t.pomodoroCount})` : ""}
                </option>
              ))}
            </optgroup>
          )}
          {habits.length > 0 && (
            <optgroup label="Habits">
              {habits
                .filter((h) => !h.archivedAt)
                .map((h) => (
                  <option key={h.id} value={`habit:${h.id}`}>
                    🔥 {h.title} ({h.streak}d streak)
                  </option>
                ))}
            </optgroup>
          )}
        </select>
      </div>

      {/* Circular Progress Display */}
      <div className="relative my-6 flex items-center justify-center">
        <svg className="h-64 w-64 -rotate-90 transform" viewBox="0 0 200 200">
          <circle
            cx="100"
            cy="100"
            r="90"
            className="stroke-[var(--app-border)]"
            strokeWidth="6"
            fill="transparent"
          />
          <circle
            cx="100"
            cy="100"
            r="90"
            className="stroke-[var(--app-accent)] transition-all duration-500 ease-linear"
            strokeWidth="6"
            strokeDasharray="565"
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-5xl leading-none font-semibold tracking-tight text-[var(--app-text)] font-mono tabular-nums">
            {timeFormatted}
          </span>
          <span className="text-xs font-medium text-[var(--app-accent)] uppercase tracking-wider mt-2">
            {mode === "focus" ? "Stay Focused" : "Rest & Recharge"}
          </span>
        </div>
      </div>

      {/* Ambient Sound Switcher */}
      <div className="mb-4 flex flex-col items-center gap-1.5">
        <span className="text-[11px] font-semibold text-[var(--app-muted)] uppercase tracking-wider">
          Ambient Sound (Web Audio)
        </span>
        <div className="flex items-center gap-1 rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel)] p-0.5">
          <button
            type="button"
            onClick={() => setAmbientSound("off")}
            className={`flex items-center gap-1 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${ ambientSound === "off" ? "bg-[var(--app-hover)] text-[var(--app-text)] font-semibold shadow-xs" : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]/50" }`}
          >
            <VolumeX className="h-3.5 w-3.5" />
            <span>Off</span>
          </button>
          <button
            type="button"
            onClick={() => setAmbientSound("rain")}
            className={`flex items-center gap-1 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${ ambientSound === "rain" ? "bg-[var(--app-hover)] text-[var(--app-text)] font-semibold shadow-xs" : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]/50" }`}
          >
            <CloudRain className="h-3.5 w-3.5" />
            <span>Rain</span>
          </button>
          <button
            type="button"
            onClick={() => setAmbientSound("whitenoise")}
            className={`flex items-center gap-1 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${ ambientSound === "whitenoise" ? "bg-[var(--app-hover)] text-[var(--app-text)] font-semibold shadow-xs" : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]/50" }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span>White Noise</span>
          </button>
          <button
            type="button"
            onClick={() => setAmbientSound("clock")}
            className={`flex items-center gap-1 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${ ambientSound === "clock" ? "bg-[var(--app-hover)] text-[var(--app-text)] font-semibold shadow-xs" : "text-[var(--app-muted)] hover:text-[var(--app-text)] hover:bg-[var(--app-hover)]/50" }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Clock</span>
          </button>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleReset}
          title="Reset timer"
          className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--app-border)] text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={toggleRunning}
          className="flex h-9 px-6 items-center justify-center gap-2 rounded-[6px] bg-[var(--app-accent)] hover:bg-[var(--app-accent)]/90 text-xs font-medium text-white transition-colors cursor-pointer"
        >
          {isRunning ? (
            <>
              <Pause className="h-3.5 w-3.5" /> Pause
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" /> Start
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setTimeLeft(0);
          }}
          title="Skip to end"
          className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[var(--app-border)] text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] transition-colors cursor-pointer"
        >
          <SkipForward className="h-4 w-4" />
        </button>
      </div>

      {/* Focus Stats Strip */}
      <div className="mt-8 grid grid-cols-2 gap-3 w-full border-t border-[var(--app-border)] pt-4">
        <div className="flex flex-col items-center justify-center p-3 rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel)]">
          <span className="text-[11px] font-semibold text-[var(--app-muted)] uppercase tracking-wider">Today's Focus</span>
          <span className="text-base font-semibold text-[var(--app-text)] font-mono tabular-nums mt-1">
            {stats.todayTotalMinutes} mins
          </span>
        </div>
        <div className="flex flex-col items-center justify-center p-3 rounded-[6px] border border-[var(--app-border)] bg-[var(--app-panel)]">
          <span className="text-[11px] font-semibold text-[var(--app-muted)] uppercase tracking-wider">Pomodoros Completed</span>
          <span className="text-base font-semibold text-[#eb5757] font-mono tabular-nums mt-1">
            🍅 {stats.todayPomoCount}
          </span>
        </div>
      </div>
    </div>
  );
}
