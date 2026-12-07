import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Sprout,
} from 'lucide-react';
import { addDaysIso, todayIso } from '../data/botanicalData';
import { CareReminder, GrowthJournalEntry, ReminderType, UserPlant } from '../types/plant';
import { RadialHealthGauge, SkeletonCard } from './BotanicalPrimitives';

interface HealthAnalyticsSectionProps {
  plants: UserPlant[];
  reminders: CareReminder[];
  journalEntries: GrowthJournalEntry[];
  onNavigateToPlants: () => void;
}

export function HealthAnalyticsSection({
  plants,
  reminders,
  journalEntries,
  onNavigateToPlants,
}: HealthAnalyticsSectionProps) {
  const [range, setRange] = useState<'7D' | '14D' | '30D'>('14D');
  const [refreshing, setRefreshing] = useState(false);

  const handleRangeChange = (next: '7D' | '14D' | '30D') => {
    setRange(next);
    setRefreshing(true);
    window.setTimeout(() => setRefreshing(false), 240);
  };

  const today = todayIso();
  const rangeDays = range === '7D' ? 7 : range === '14D' ? 14 : 30;

  const avgHealth = useMemo(() => {
    if (plants.length === 0) return 0;
    return Math.round(plants.reduce((sum, p) => sum + p.healthScore, 0) / plants.length);
  }, [plants]);

  const statusCounts = useMemo(() => {
    const healthy = plants.filter((p) => p.healthStatus === 'Healthy').length;
    const attention = plants.filter((p) => p.healthStatus === 'Needs Attention').length;
    const critical = plants.filter((p) => p.healthStatus === 'Critical').length;
    return { healthy, attention, critical };
  }, [plants]);

  // Compute watering events per day over the chosen window
  const wateringSeries = useMemo(() => {
    const countDays = range === '7D' ? 7 : range === '14D' ? 14 : 15;
    const step = range === '30D' ? 2 : 1;
    const buckets: { label: string; count: number }[] = [];

    for (let i = countDays - 1; i >= 0; i--) {
      const startIso = addDaysIso(today, -(i * step + (step - 1)));
      const endIso = addDaysIso(today, -(i * step));
      let count = 0;
      plants.forEach((p) => {
        p.wateringHistory.forEach((d) => {
          if (d >= startIso && d <= endIso) count += 1;
        });
      });
      buckets.push({
        label: endIso.slice(5), // MM-DD
        count,
      });
    }
    return buckets;
  }, [plants, range, today]);

  const maxWaterCount = Math.max(2, ...wateringSeries.map((b) => b.count));

  // Growth & Vitality Progression from Journal Entries
  const growthSeries = useMemo(() => {
    const sorted = [...journalEntries].sort((a, b) => a.date.localeCompare(b.date));
    return sorted.slice(-6);
  }, [journalEntries]);

  // Care Activity Breakdown by Reminder Type
  const activityByType = useMemo(() => {
    const types: ReminderType[] = ['Watering', 'Fertilizing', 'Repotting', 'Sunlight', 'Pruning'];
    return types.map((t) => {
      const total = reminders.filter((r) => r.type === t).length;
      const done = reminders.filter((r) => r.type === t && r.completed).length;
      return { type: t, total, done };
    });
  }, [reminders]);

  const completedInWeek = useMemo(() => {
    const weekAgo = addDaysIso(today, -rangeDays);
    return reminders.filter((r) => r.completed && (r.completedAt || r.dueDate) >= weekAgo).length;
  }, [reminders, today, rangeDays]);

  const totalWateringsInRange = useMemo(
    () => wateringSeries.reduce((sum, item) => sum + item.count, 0),
    [wateringSeries]
  );

  // SVG Growth Line points
  const svgWidth = 440;
  const svgHeight = 160;
  const growthPoints = useMemo(() => {
    if (growthSeries.length === 0) return '';
    if (growthSeries.length === 1) {
      return `20,${svgHeight - (growthSeries[0].healthScore / 100) * 120 - 15} 420,${
        svgHeight - (growthSeries[0].healthScore / 100) * 120 - 15
      }`;
    }
    return growthSeries
      .map((entry, idx) => {
        const x = 24 + (idx / (growthSeries.length - 1)) * (svgWidth - 48);
        const y = svgHeight - (entry.healthScore / 100) * 115 - 20;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [growthSeries]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header & Range Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1F7A4C] dark:text-[#4ADE80]">
            Live Collection Telemetry · Computed Locally
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#111E17] sm:text-4xl dark:text-[#EEF3EE]">
            Plant Health Analytics
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4C6155] dark:text-[#A3B8AC]">
            Monitor overall vitality, watering consistency, and foliar progress across your indoor collection.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[#D4DFD5] bg-white p-1 dark:border-[#24382D] dark:bg-[#121D17]">
          {(['7D', '14D', '30D'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => handleRangeChange(r)}
              className={`font-mono-data h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                range === r
                  ? 'bg-[#133C2B] text-white dark:bg-[#1F7A4C]'
                  : 'text-[#4C6155] hover:text-[#111E17] dark:text-[#96ACA0]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {refreshing ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {/* Top Overview Row */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Overall Health Score Card */}
            <div className="flex items-center justify-between gap-6 rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-7 lg:col-span-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <div>
                <p className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
                  Overall Collection Score
                </p>
                <p className="font-display mt-1.5 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  {avgHealth >= 80
                    ? 'Thriving Canopy'
                    : avgHealth >= 65
                    ? 'Steady with Care'
                    : 'Attention Needed'}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                  Averaged across <strong className="font-mono-data">{plants.length}</strong> tracked specimens in your collection.
                </p>
                <button
                  type="button"
                  onClick={onNavigateToPlants}
                  className="mt-4 text-xs font-semibold text-[#1F7A4C] hover:underline dark:text-[#4ADE80]"
                >
                  Inspect individual plants
                </button>
              </div>
              <RadialHealthGauge score={avgHealth} size={112} />
            </div>

            {/* Healthy vs Needs Attention Breakdown */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-7 lg:col-span-7 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Healthy vs Unhealthy Breakdown
                </h2>
                <span className="font-mono-data text-xs text-[#54685C] dark:text-[#96ACA0]">
                  {plants.length} total
                </span>
              </div>

              {/* Segmented Horizontal Distribution Bar */}
              <div className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-[#EDF2ED] dark:bg-[#1A2921]">
                {plants.length > 0 && (
                  <>
                    <div
                      className="bg-[#16A34A]"
                      style={{ width: `${(statusCounts.healthy / plants.length) * 100}%` }}
                      title={`Thriving: ${statusCounts.healthy}`}
                    />
                    <div
                      className="bg-[#D97706]"
                      style={{ width: `${(statusCounts.attention / plants.length) * 100}%` }}
                      title={`Needs Attention: ${statusCounts.attention}`}
                    />
                    <div
                      className="bg-[#DC2626]"
                      style={{ width: `${(statusCounts.critical / plants.length) * 100}%` }}
                      title={`Critical: ${statusCounts.critical}`}
                    />
                  </>
                )}
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4 border-t border-[#EEF3EE] pt-4 dark:border-[#1E2F26]">
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#16803C] dark:text-[#4ADE80]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Thriving
                  </span>
                  <p className="font-mono-data mt-1 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    {statusCounts.healthy}
                  </p>
                </div>
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Attention
                  </span>
                  <p className="font-mono-data mt-1 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    {statusCounts.attention}
                  </p>
                </div>
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Critical
                  </span>
                  <p className="font-mono-data mt-1 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    {statusCounts.critical}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Charts Row: Watering History + Growth Progress */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Watering History Bar Chart */}
            <div className="rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-7 lg:col-span-6 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    Watering History
                  </h2>
                  <p className="text-xs text-[#54685C] dark:text-[#96ACA0]">
                    Logged hydrations across the past {range}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1F7A4C] dark:text-[#4ADE80]">
                  <Droplets className="h-4 w-4" />
                  <span className="font-mono-data">{totalWateringsInRange} waterings</span>
                </div>
              </div>

              <div className="mt-6 flex h-44 items-end gap-2 border-b border-[#E6ECE6] pb-2 dark:border-[#1E2F26]">
                {wateringSeries.map((bucket) => {
                  const pct = Math.max(8, Math.round((bucket.count / maxWaterCount) * 100));
                  return (
                    <div
                      key={bucket.label}
                      className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="font-mono-data text-[10px] font-medium text-[#54685C] opacity-0 transition-opacity group-hover:opacity-100 dark:text-[#96ACA0]">
                        {bucket.count}
                      </span>
                      <div
                        className={`w-full max-w-[22px] rounded-t-md transition-all ${
                          bucket.count > 0
                            ? 'bg-[#1F7A4C] group-hover:bg-[#133C2B] dark:bg-[#34D399] dark:group-hover:bg-[#6EE7B7]'
                            : 'bg-[#E6ECE6] dark:bg-[#1D2D24]'
                        }`}
                        style={{ height: `${bucket.count > 0 ? pct : 10}%` }}
                        title={`${bucket.label}: ${bucket.count} waterings`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-[#6A7F72] dark:text-[#849A8E]">
                <span className="font-mono-data">{wateringSeries[0]?.label}</span>
                <span className="font-mono-data">
                  {wateringSeries[Math.floor(wateringSeries.length / 2)]?.label}
                </span>
                <span className="font-mono-data">
                  {wateringSeries[wateringSeries.length - 1]?.label}
                </span>
              </div>
            </div>

            {/* Growth & Vitality Progress SVG Chart */}
            <div className="rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-7 lg:col-span-6 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    Growth & Vitality Trend
                  </h2>
                  <p className="text-xs text-[#54685C] dark:text-[#96ACA0]">
                    Recorded health progression from Growth Journal logs
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1F7A4C] dark:text-[#4ADE80]">
                  <Sprout className="h-4 w-4" />
                  <span className="font-mono-data">{growthSeries.length} logs</span>
                </div>
              </div>

              {growthSeries.length === 0 ? (
                <div className="mt-6 flex h-44 items-center justify-center rounded-2xl border border-dashed border-[#CED9CE] text-xs text-[#54685C] dark:border-[#24382D] dark:text-[#96ACA0]">
                  Add a Growth Journal entry to chart progression.
                </div>
              ) : (
                <div className="mt-4">
                  <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="h-44 w-full">
                    <line
                      x1="20"
                      y1="30"
                      x2={svgWidth - 20}
                      y2="30"
                      stroke="currentColor"
                      strokeDasharray="4 4"
                      className="text-[#E3EAE3] dark:text-[#213329]"
                    />
                    <line
                      x1="20"
                      y1="85"
                      x2={svgWidth - 20}
                      y2="85"
                      stroke="currentColor"
                      strokeDasharray="4 4"
                      className="text-[#E3EAE3] dark:text-[#213329]"
                    />
                    <polyline
                      fill="none"
                      stroke="#1F7A4C"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={growthPoints}
                    />
                    {growthSeries.map((entry, idx) => {
                      const x =
                        growthSeries.length === 1
                          ? 220
                          : 24 + (idx / (growthSeries.length - 1)) * (svgWidth - 48);
                      const y = svgHeight - (entry.healthScore / 100) * 115 - 20;
                      return (
                        <g key={entry.id}>
                          <circle cx={x} cy={y} r="5" fill="#133C2B" stroke="#FFFFFF" strokeWidth="2" />
                          <text
                            x={x}
                            y={y - 10}
                            textAnchor="middle"
                            className="fill-[#314439] text-[10px] font-semibold dark:fill-[#B9CBC0]"
                          >
                            {entry.healthScore}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                  <div className="flex justify-between px-3 text-[10px] text-[#6A7F72] dark:text-[#849A8E]">
                    {growthSeries.map((e) => (
                      <span key={e.id} className="font-mono-data">
                        {e.date.slice(5)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Care Activity Chart + Weekly Summary */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-7 lg:col-span-7 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <h2 className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Plant Care Activity Breakdown
              </h2>
              <p className="mt-1 text-xs text-[#54685C] dark:text-[#96ACA0]">
                Scheduled vs completed actions across care categories
              </p>

              <div className="mt-5 space-y-3.5">
                {activityByType.map((item) => {
                  const pct = item.total > 0 ? Math.round((item.done / item.total) * 100) : 0;
                  return (
                    <div key={item.type}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#111E17] dark:text-[#EEF3EE]">
                          {item.type}
                        </span>
                        <span className="font-mono-data text-[#54685C] dark:text-[#96ACA0]">
                          {item.done}/{item.total} completed
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EDF2ED] dark:bg-[#1A2921]">
                        <div
                          className="h-full rounded-full bg-[#1F7A4C] dark:bg-[#34D399]"
                          style={{ width: `${Math.max(item.total > 0 ? 10 : 0, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-7 lg:col-span-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#1F7A4C] dark:text-[#4ADE80]">
                  <Activity className="h-4 w-4" />
                  <span>{range} Care Summary</span>
                </div>
                <h2 className="font-display mt-2 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Consistent care rhythm
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                  You logged <strong className="font-mono-data text-[#111E17] dark:text-white">{totalWateringsInRange}</strong> watering sessions and completed{' '}
                  <strong className="font-mono-data text-[#111E17] dark:text-white">{completedInWeek}</strong> scheduled reminders over the last {range}.
                </p>
              </div>

              <div className="mt-6 space-y-2 border-t border-[#EEF3EE] pt-4 text-xs text-[#465A4E] dark:border-[#1E2F26] dark:text-[#A3B8AC]">
                <p className="font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Priority Check
                </p>
                {statusCounts.critical > 0 ? (
                  <p>
                    {statusCounts.critical} specimen currently marked Critical Care—review drainage and run a leaf scan before next watering.
                  </p>
                ) : (
                  <p>No plants in critical status. Keep rotation and filtered-water cycles steady.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
