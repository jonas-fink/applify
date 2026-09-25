// Due dates were rendered red everywhere. Red means overdue, nothing else.
// ponytail: "today" is the renderer's local day, so a server/client timezone
// split can disagree by one day. Pass the viewer's timezone in if that matters.
export function formatDue(due: string | null | undefined) {
    if (!due) return null;
    const iso = String(due).slice(0, 10);
    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const date = new Date(`${iso}T00:00:00`);
    const label = date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        ...(date.getFullYear() === today.getFullYear()
            ? {}
            : { year: 'numeric' }),
    });
    return { iso, label, overdue: iso < todayIso };
}

// One input style for every form in the app.
export const fieldClass =
    'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20';
