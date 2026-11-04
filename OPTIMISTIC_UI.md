# Universal Optimistic UI Architecture & Guidelines

## Core Directive
**All user-initiated state changes throughout the entire PulseFlow application MUST be optimistic.**

Users should experience **0ms perceived latency** when interacting with any control in the application:
- Toggling checkboxes or radio buttons
- Checking habits or tasks
- Changing settings (theme, time zone, sidebar modules, notification preferences)
- Reordering, archiving, or deleting items
- Selecting dates, tags, filters, or views

Never block visual updates on asynchronous network roundtrips (`await fetch`, `await mutateAsync`).

---

## Architecture Pattern

### 1. React Query Mutations (`useMutation`)
Every mutation that affects user-visible state must define `onMutate`, `onError`, and `onSettled`:

```tsx
const updateSomethingMutation = useMutation({
  mutationFn: async (variables: UpdateInput) => {
    const res = await fetch("/api/something", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(variables),
    });
    if (!res.ok) throw new Error("Failed to update");
    return res.json();
  },
  // 1. Instantly apply the update to the cache before network response
  onMutate: async (variables) => {
    // Cancel any outgoing refetches so they don't overwrite our optimistic update
    await queryClient.cancelQueries({ queryKey: ["something-key"] });

    // Snapshot the previous value
    const previousData = queryClient.getQueryData<DataType>(["something-key"]);

    // Optimistically update the cache with the new value
    if (previousData) {
      queryClient.setQueryData<DataType>(["something-key"], {
        ...previousData,
        ...variables,
      });
    }

    return { previousData };
  },
  // 2. If the server request fails, roll back to the snapshot
  onError: (error, variables, context) => {
    if (context?.previousData) {
      queryClient.setQueryData(["something-key"], context.previousData);
    }
    notify.error("Update failed", error?.message || "Please try again.");
  },
  // 3. Always refetch in background after error or success to guarantee synchronization
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ["something-key"] });
  },
});
```

---

### 2. UI Components & Event Handlers
1. **Immediate State Execution**:
   - Event handlers must trigger the update function without waiting (`onUpdate(newValue)` instead of `await onUpdate(newValue)`).
   - If local component state is used, update `setLocalValue(nextValue)` synchronously inside the click handler.
2. **Whole-Box Click Targets**:
   - Checkboxes or radios embedded in cards/tiles must allow the user to click **anywhere** on the bounding box to toggle the option.
   - Use `cursor-pointer`, `select-none`, and `pointer-events-none` on the inner checkbox control so clicks anywhere trigger the handler smoothly without double-fire.
3. **Active Visual Feedback**:
   - Provide immediate active styles (borders, tints, check icons) on click.
