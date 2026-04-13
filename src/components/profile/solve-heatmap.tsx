type HeatmapEntry = {
  date: Date | string;
  solvedCount: number;
};

type SolveHeatmapProps = {
  entries: HeatmapEntry[];
};

function toKey(value: Date): string {
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}-${String(
    value.getUTCDate(),
  ).padStart(2, "0")}`;
}

function colorForCount(count: number): string {
  if (count <= 0) return "bg-zinc-900";
  if (count === 1) return "bg-[#814ac8]/40";
  if (count === 2) return "bg-[#814ac8]/60";
  if (count === 3) return "bg-[#df7afe]/70";
  return "bg-[#df7afe]";
}

export function SolveHeatmap({ entries }: SolveHeatmapProps) {
  const byDate = entries.reduce<Record<string, number>>(
    (accumulator, entry) => {
      const date =
        typeof entry.date === "string" ? new Date(entry.date) : entry.date;
      const key = toKey(
        new Date(
          Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            date.getUTCDate(),
          ),
        ),
      );

      return {
        ...accumulator,
        [key]: entry.solvedCount,
      };
    },
    {},
  );

  const days: Array<{ key: string; count: number }> = [];
  const today = new Date();

  for (let offset = 119; offset >= 0; offset -= 1) {
    const date = new Date(today.getTime() - offset * 24 * 60 * 60 * 1000);
    const normalized = new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    );
    const key = toKey(normalized);

    days.push({
      key,
      count: byDate[key] ?? 0,
    });
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-12 gap-1 sm:grid-cols-20 md:grid-cols-30">
        {days.map((day) => (
          <div
            key={day.key}
            className={`aspect-square rounded-[4px] border border-[#222] ${colorForCount(day.count)}`}
            title={`${day.key}: ${day.count} solved`}
          />
        ))}
      </div>
      <p className="text-xs text-zinc-500">
        Lighter to brighter = higher daily solved count.
      </p>
    </div>
  );
}
