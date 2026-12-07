import { ChangeEvent, FormEvent, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellRing,
  CalendarDays,
  Check,
  Download,
  Droplets,
  Flower2,
  Leaf,
  Plus,
  Scissors,
  Sprout,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { addDaysIso, BOTANICAL_IMAGES, todayIso } from '../data/botanicalData';
import {
  CareReminder,
  GrowthJournalEntry,
  ReminderType,
  UserPlant,
} from '../types/plant';
import { PlantVisual } from './BotanicalPrimitives';

interface PlantCareHubSectionProps {
  plants: UserPlant[];
  reminders: CareReminder[];
  journalEntries: GrowthJournalEntry[];
  onCompleteReminder: (id: string) => void;
  onSnoozeReminder: (id: string, days: number) => void;
  onAddReminder: (reminder: Omit<CareReminder, 'id' | 'completed' | 'snoozedCount'>) => void;
  onDeleteReminder: (id: string) => void;
  onAddJournalEntry: (entry: Omit<GrowthJournalEntry, 'id'>) => void;
  onNotify?: (title: string, message?: string, variant?: 'success' | 'info' | 'warning') => void;
}

const REMINDER_TYPES: ReminderType[] = [
  'Watering',
  'Fertilizing',
  'Repotting',
  'Sunlight',
  'Pruning',
];

function ReminderIcon({ type }: { type: ReminderType }) {
  switch (type) {
    case 'Watering':
      return <Droplets className="h-4 w-4 text-[#0284C7] dark:text-[#38BDF8]" />;
    case 'Fertilizing':
      return <Sprout className="h-4 w-4 text-[#16A34A] dark:text-[#4ADE80]" />;
    case 'Repotting':
      return <Flower2 className="h-4 w-4 text-[#B45309] dark:text-[#FBBF24]" />;
    case 'Sunlight':
      return <Sun className="h-4 w-4 text-[#D97706] dark:text-[#FCD34D]" />;
    case 'Pruning':
      return <Scissors className="h-4 w-4 text-[#7C3AED] dark:text-[#C4B5FD]" />;
  }
}

export function PlantCareHubSection({
  plants,
  reminders,
  journalEntries,
  onCompleteReminder,
  onSnoozeReminder,
  onAddReminder,
  onDeleteReminder,
  onAddJournalEntry,
  onNotify,
}: PlantCareHubSectionProps) {
  const [activeTab, setActiveTab] = useState<'reminders' | 'journal'>('reminders');
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  // Reminders state
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<'All' | ReminderType>('All');
  const [showCompleted, setShowCompleted] = useState(false);

  const [remPlantId, setRemPlantId] = useState(plants[0]?.id || '');
  const [remType, setRemType] = useState<ReminderType>('Watering');
  const [remDate, setRemDate] = useState(todayIso());
  const [remTime, setRemTime] = useState('09:00 AM');
  const [remNotes, setRemNotes] = useState('');

  // Journal state
  const [journalFilterPlant, setJournalFilterPlant] = useState<string>('All');
  const [jPlantId, setJPlantId] = useState(plants[0]?.id || '');
  const [jHeight, setJHeight] = useState(plants[0]?.heightCm || 60);
  const [jLeaves, setJLeaves] = useState(1);
  const [jHealth, setJHealth] = useState(90);
  const [jNotes, setJNotes] = useState('');
  const [jImage, setJImage] = useState<string>('');
  const journalFileRef = useRef<HTMLInputElement>(null);

  const today = todayIso();

  // 7-day interactive calendar strip
  const calendarDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysIso(today, i);
      const dateObj = new Date(`${iso}T12:00:00Z`);
      const count = reminders.filter((r) => !r.completed && r.dueDate === iso).length;
      return {
        iso,
        dayName: dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
        dayNum: dateObj.getUTCDate(),
        count,
      };
    });
  }, [today, reminders]);

  const dueTodayOrOverdue = useMemo(
    () => reminders.filter((r) => !r.completed && r.dueDate <= today),
    [reminders, today]
  );

  const visibleReminders = useMemo(() => {
    return reminders
      .filter((r) => (showCompleted ? true : !r.completed))
      .filter((r) => (typeFilter === 'All' ? true : r.type === typeFilter))
      .filter((r) => (selectedCalendarDate ? r.dueDate === selectedCalendarDate : true))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [reminders, showCompleted, typeFilter, selectedCalendarDate]);

  const handleAddReminderSubmit = (e: FormEvent) => {
    e.preventDefault();
    const plant = plants.find((p) => p.id === remPlantId) || plants[0];
    if (!plant) return;
    onAddReminder({
      plantId: plant.id,
      plantName: plant.name,
      type: remType,
      dueDate: remDate,
      timeLabel: remTime,
      notes: remNotes.trim() || `${remType} care session for ${plant.name}.`,
    });
    setRemNotes('');
  };

  const handleJournalPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setJImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddJournalSubmit = (e: FormEvent) => {
    e.preventDefault();
    const plant = plants.find((p) => p.id === jPlantId) || plants[0];
    if (!plant) return;
    onAddJournalEntry({
      plantId: plant.id,
      plantName: plant.name,
      date: todayIso(),
      heightCm: Number(jHeight),
      newLeavesCount: Number(jLeaves),
      healthScore: Number(jHealth),
      notes: jNotes.trim() || 'Steady foliar growth and healthy turgor observed.',
      imageUrl: jImage || plant.imageUrl || BOTANICAL_IMAGES.monstera,
      specimenKind: plant.specimenKind,
    });
    setJNotes('');
    setJImage('');
  };

  const visibleJournal = useMemo(() => {
    return journalEntries
      .filter((entry) => journalFilterPlant === 'All' || entry.plantId === journalFilterPlant)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [journalEntries, journalFilterPlant]);

  const handleExportIcs = () => {
    const active = reminders.filter((r) => !r.completed);
    if (active.length === 0) {
      onNotify?.('Nothing to export', 'Add an upcoming care reminder first.', 'info');
      return;
    }

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Plant Care AI//Botanical Schedule//EN',
      'CALSCALE:GREGORIAN',
    ];

    active.forEach((rem) => {
      const dateCompact = rem.dueDate.replace(/-/g, '');
      const summary = `${rem.type}: ${rem.plantName}`.replace(/[,;\\]/g, ' ');
      const desc = (rem.notes || '').replace(/[\r\n]+/g, ' ').replace(/[,;\\]/g, ' ');
      lines.push(
        'BEGIN:VEVENT',
        `UID:${rem.id}@plantcare-ai`,
        `DTSTART;VALUE=DATE:${dateCompact}`,
        `SUMMARY:${summary}`,
        `DESCRIPTION:${desc}`,
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `plant-care-schedule-${today}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify?.('Calendar exported', `Saved ${active.length} upcoming task(s) to .ics file.`);
  };

  const handleTriggerCareAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onNotify?.('Browser alerts unavailable', 'This browser does not support native notifications.', 'warning');
      return;
    }

    let permission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
      setNotifPermission(permission);
    }

    if (permission !== 'granted') {
      onNotify?.(
        'Notifications blocked',
        'Enable notifications in browser site settings to receive watering alerts.',
        'warning'
      );
      return;
    }

    const summaryText =
      dueTodayOrOverdue.length > 0
        ? `${dueTodayOrOverdue.length} care task(s) due: ${dueTodayOrOverdue
            .slice(0, 3)
            .map((r) => `${r.plantName} (${r.type})`)
            .join(', ')}`
        : 'All scheduled plant care tasks are up to date.';

    new Notification('Plant Care AI Reminder', {
      body: summaryText,
    });
    onNotify?.('Care alert sent', summaryText);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header & Workspace Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1F7A4C] dark:text-[#4ADE80]">
            Rhythmic Care & Milestones · Local Storage
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#111E17] sm:text-4xl dark:text-[#EEF3EE]">
            Plant Care & Growth Journal
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4C6155] dark:text-[#A3B8AC]">
            Manage upcoming watering, fertilizing, and repotting schedules alongside a visual timeline of plant progress.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[#D4DFD5] bg-white p-1 dark:border-[#24382D] dark:bg-[#121D17]">
          <button
            type="button"
            onClick={() => setActiveTab('reminders')}
            className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-xs font-semibold transition-colors ${
              activeTab === 'reminders'
                ? 'bg-[#133C2B] text-white dark:bg-[#1F7A4C]'
                : 'text-[#4C6155] hover:text-[#111E17] dark:text-[#96ACA0]'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Care Reminders</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('journal')}
            className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-4 text-xs font-semibold transition-colors ${
              activeTab === 'journal'
                ? 'bg-[#133C2B] text-white dark:bg-[#1F7A4C]'
                : 'text-[#4C6155] hover:text-[#111E17] dark:text-[#96ACA0]'
            }`}
          >
            <Leaf className="h-3.5 w-3.5" />
            <span>Growth Journal</span>
          </button>
        </div>
      </div>

      {activeTab === 'reminders' ? (
        <div className="mt-8 space-y-6">
          {/* Due Today Notification Banner */}
          {dueTodayOrOverdue.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7D6B3] bg-[#FDF9EE] px-5 py-3.5 text-sm text-[#785312] dark:border-[#493A1D] dark:bg-[#241C0F] dark:text-[#FCD34D]">
              <div className="flex items-center gap-2.5">
                <Bell className="h-4 w-4 shrink-0" />
                <span>
                  <strong className="font-semibold">
                    {dueTodayOrOverdue.length} care task{dueTodayOrOverdue.length > 1 ? 's' : ''} due today:
                  </strong>{' '}
                  {dueTodayOrOverdue.map((r) => `${r.plantName} (${r.type})`).join(' · ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCalendarDate(today)}
                className="text-xs font-semibold underline underline-offset-4"
              >
                Focus today
              </button>
            </div>
          )}

          {/* 7-Day Interactive Calendar Strip */}
          <div className="rounded-2xl border border-[#DDE4DC] bg-white p-4 sm:p-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                7-Day Care Calendar
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {selectedCalendarDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedCalendarDate(null)}
                    className="text-xs font-semibold text-[#1F7A4C] hover:underline dark:text-[#4ADE80]"
                  >
                    Show all upcoming dates
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleTriggerCareAlerts()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CED9CE] bg-[#FAFBF9] px-3 text-xs font-medium text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#244A34] dark:bg-[#0D281A] dark:text-[#CFE3D6]"
                >
                  <BellRing className="h-3.5 w-3.5 text-[#1F7A4C] dark:text-[#4ADE80]" />
                  <span>
                    {notifPermission === 'granted' ? 'Send Due Alert' : 'Enable Alerts'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleExportIcs}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CED9CE] bg-[#FAFBF9] px-3 text-xs font-medium text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#244A34] dark:bg-[#0D281A] dark:text-[#CFE3D6]"
                >
                  <Download className="h-3.5 w-3.5 text-[#1F7A4C] dark:text-[#4ADE80]" />
                  <span>Export .ics Calendar</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((day) => {
                const isSelected = selectedCalendarDate === day.iso;
                const isToday = day.iso === today;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() =>
                      setSelectedCalendarDate(isSelected ? null : day.iso)
                    }
                    className={`flex flex-col items-center rounded-xl border py-3 transition-colors ${
                      isSelected
                        ? 'border-[#133C2B] bg-[#133C2B] text-white dark:border-[#1F7A4C] dark:bg-[#1F7A4C]'
                        : isToday
                        ? 'border-[#1F7A4C] bg-[#EDF5EF] text-[#111E17] dark:border-[#34D399] dark:bg-[#17281F] dark:text-[#EEF3EE]'
                        : 'border-[#E6ECE6] bg-[#FAFBF9] text-[#3F5347] hover:border-[#B6C7B9] dark:border-[#213329] dark:bg-[#16231C] dark:text-[#B9CBC0]'
                    }`}
                  >
                    <span className="text-[11px] font-medium opacity-80">{day.dayName}</span>
                    <span className="font-mono-data mt-1 text-base font-semibold">{day.dayNum}</span>
                    <span className="font-mono-data mt-1 text-[10px] opacity-85">
                      {day.count > 0 ? `${day.count} due` : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Task List */}
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1 rounded-xl bg-[#EEF3EE] p-1 dark:bg-[#16241D]">
                  {(['All', ...REMINDER_TYPES] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTypeFilter(t)}
                      className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        typeFilter === t
                          ? 'bg-white text-[#111E17] shadow-sm dark:bg-[#1F7A4C] dark:text-white'
                          : 'text-[#4C6155] hover:text-[#111E17] dark:text-[#96ACA0]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#4C6155] dark:text-[#96ACA0]">
                  <input
                    type="checkbox"
                    checked={showCompleted}
                    onChange={(e) => setShowCompleted(e.target.checked)}
                    className="rounded accent-[#1F7A4C]"
                  />
                  <span>Show completed</span>
                </label>
              </div>

              {visibleReminders.length === 0 ? (
                <div className="rounded-2xl border border-[#DDE4DC] bg-white p-10 text-center dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
                  <p className="font-display text-lg font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    No reminders in this view
                  </p>
                  <p className="mt-1 text-xs text-[#54685C] dark:text-[#96ACA0]">
                    Add a custom care task or clear your active date filter.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleReminders.map((rem) => {
                    const isOverdue = !rem.completed && rem.dueDate < today;
                    const isToday = !rem.completed && rem.dueDate === today;
                    return (
                      <div
                        key={rem.id}
                        className={`flex flex-col justify-between gap-4 rounded-2xl border bg-white p-4 sm:flex-row sm:items-center dark:bg-[#121D17] ${
                          rem.completed
                            ? 'border-[#E6ECE6] opacity-70 dark:border-[#1B2B22]'
                            : 'border-[#DDE4DC] dark:border-[#1E2F26]'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E6ECE6] bg-[#F7F9F7] dark:border-[#24382D] dark:bg-[#16241D]">
                            <ReminderIcon type={rem.type} />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                                {rem.type}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-data text-[#54685C] dark:text-[#96ACA0]">
                                {isToday ? 'Today' : isOverdue ? `Overdue (${rem.dueDate})` : rem.dueDate} at {rem.timeLabel}
                              </span>
                              {rem.snoozedCount > 0 && (
                                <span className="text-[11px] text-[#B45309] dark:text-[#FBBF24]">
                                  · Snoozed {rem.snoozedCount}x
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                              {rem.plantName}
                            </p>
                            <p className="mt-0.5 text-xs text-[#4C6155] dark:text-[#A3B8AC]">
                              {rem.notes}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {!rem.completed && (
                            <>
                              <button
                                type="button"
                                onClick={() => onCompleteReminder(rem.id)}
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#133C2B] px-3.5 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Done</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onSnoozeReminder(rem.id, 1)}
                                title="Snooze 1 day"
                                className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#CED9CE] px-3 text-xs font-medium text-[#4C6155] hover:bg-[#EEF3EE] dark:border-[#24382D] dark:text-[#A3B8AC]"
                              >
                                <AlarmClock className="h-3.5 w-3.5" />
                                <span>+1d</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteReminder(rem.id)}
                            aria-label="Delete reminder"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CED9CE] text-[#B91C1C] hover:bg-[#FEE2E2] dark:border-[#24382D] dark:text-[#F87171]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Create Reminder Form */}
            <form
              onSubmit={handleAddReminderSubmit}
              className="h-fit space-y-4 rounded-2xl border border-[#DDE4DC] bg-white p-5 sm:p-6 lg:col-span-4 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md"
            >
              <h2 className="font-display text-lg font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Schedule Care Task
              </h2>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Plant
                </label>
                <select
                  value={remPlantId}
                  onChange={(e) => setRemPlantId(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                >
                  {plants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    Care Type
                  </label>
                  <select
                    value={remType}
                    onChange={(e) => setRemType(e.target.value as ReminderType)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                  >
                    {REMINDER_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={remDate}
                    onChange={(e) => setRemDate(e.target.value)}
                    className="font-mono-data mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-2.5 text-xs text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Time Window
                </label>
                <input
                  type="text"
                  value={remTime}
                  onChange={(e) => setRemTime(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Care Instructions
                </label>
                <textarea
                  rows={2}
                  value={remNotes}
                  onChange={(e) => setRemNotes(e.target.value)}
                  placeholder="e.g., Dilute liquid fertilizer to 50% strength..."
                  className="mt-1.5 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] p-3 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>

              <button
                type="submit"
                disabled={plants.length === 0}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#133C2B] text-xs font-semibold text-white hover:bg-[#1A4E38] disabled:opacity-45 dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
              >
                <Plus className="h-4 w-4" />
                <span>Add Reminder</span>
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Plant Growth Journal View */
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Log New Growth Update Form */}
          <form
            onSubmit={handleAddJournalSubmit}
            className="h-fit space-y-4 rounded-2xl border border-[#DDE4DC] bg-white p-5 sm:p-6 lg:col-span-4 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md"
          >
            <h2 className="font-display text-lg font-semibold text-[#111E17] dark:text-[#EEF3EE]">
              Record Growth Milestone
            </h2>

            <div>
              <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Plant
              </label>
              <select
                value={jPlantId}
                onChange={(e) => {
                  setJPlantId(e.target.value);
                  const found = plants.find((p) => p.id === e.target.value);
                  if (found) {
                    setJHeight(found.heightCm);
                    setJHealth(found.healthScore);
                  }
                }}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
              >
                {plants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Height (cm)
                </label>
                <input
                  type="number"
                  min={1}
                  value={jHeight}
                  onChange={(e) => setJHeight(Number(e.target.value))}
                  className="font-mono-data mt-1 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-2.5 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  New Leaves
                </label>
                <input
                  type="number"
                  min={0}
                  value={jLeaves}
                  onChange={(e) => setJLeaves(Number(e.target.value))}
                  className="font-mono-data mt-1 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-2.5 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Health Score
                </label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={jHealth}
                  onChange={(e) => setJHealth(Number(e.target.value))}
                  className="font-mono-data mt-1 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-2.5 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Progress Photo (Optional)
              </label>
              <button
                type="button"
                onClick={() => journalFileRef.current?.click()}
                className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#B7C7B9] bg-[#F7F9F7] px-3 py-3 text-xs font-medium text-[#4C6155] hover:border-[#1F7A4C] dark:border-[#2A4034] dark:bg-[#16241D] dark:text-[#96ACA0]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{jImage ? 'Photo selected (click to change)' : 'Upload progress photo'}</span>
              </button>
              <input
                ref={journalFileRef}
                type="file"
                accept="image/*"
                onChange={handleJournalPhoto}
                className="hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Observation Notes
              </label>
              <textarea
                rows={3}
                value={jNotes}
                onChange={(e) => setJNotes(e.target.value)}
                placeholder="Note unfurling leaves, root growth, or light changes..."
                className="mt-1.5 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] p-3 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
              />
            </div>

            <button
              type="submit"
              disabled={plants.length === 0}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#133C2B] text-xs font-semibold text-white hover:bg-[#1A4E38] disabled:opacity-45 dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
            >
              <Plus className="h-4 w-4" />
              <span>Save Journal Entry</span>
            </button>
          </form>

          {/* Visual Growth Timeline */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Visual Growth Timeline
              </h2>
              <select
                aria-label="Filter journal by plant"
                value={journalFilterPlant}
                onChange={(e) => setJournalFilterPlant(e.target.value)}
                className="h-9 rounded-xl border border-[#CED9CE] bg-white px-3 text-xs font-medium text-[#111E17] dark:border-[#24382D] dark:bg-[#121D17] dark:text-[#EEF3EE]"
              >
                <option value="All">All Plants</option>
                {plants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4">
              {visibleJournal.map((entry) => (
                <article
                  key={entry.id}
                  className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#DDE4DC] bg-white sm:grid-cols-12 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md"
                >
                  <div className="h-44 sm:col-span-4 sm:h-full">
                    <PlantVisual
                      imageUrl={entry.imageUrl}
                      specimenKind={entry.specimenKind}
                      alt={`${entry.plantName} on ${entry.date}`}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-5 sm:col-span-8">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#54685C] dark:text-[#96ACA0]">
                        <span className="font-mono-data">{entry.date}</span>
                        <span className="font-mono-data font-semibold text-[#16803C] dark:text-[#4ADE80]">
                          Vitality {entry.healthScore}/100
                        </span>
                      </div>
                      <h3 className="font-display mt-1 text-lg font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                        {entry.plantName}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                        {entry.notes}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-4 border-t border-[#EEF3EE] pt-3 text-xs text-[#465A4E] dark:border-[#1E2F26] dark:text-[#A3B8AC]">
                      <span>
                        Height:{' '}
                        <strong className="font-mono-data text-[#111E17] dark:text-[#EEF3EE]">
                          {entry.heightCm} cm
                        </strong>
                      </span>
                      <span>
                        New Leaves:{' '}
                        <strong className="font-mono-data text-[#16803C] dark:text-[#4ADE80]">
                          +{entry.newLeavesCount}
                        </strong>
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
