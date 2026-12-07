import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarClock,
  Camera,
  Droplets,
  Leaf,
  Stethoscope,
  Sun,
} from 'lucide-react';
import { motion } from 'motion/react';
import { BOTANICAL_IMAGES } from '../data/botanicalData';
import { NavSection, UserPlant } from '../types/plant';
import { HealthStatusLabel, PlantVisual } from './BotanicalPrimitives';

interface HomeSectionProps {
  plants: UserPlant[];
  dueTasksCount: number;
  onNavigate: (section: NavSection) => void;
  onQuickDemoScan: (imageUrl: string, label: string) => void;
}

function AnimatedStatNumber({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let frame = 0;
    const totalFrames = 28;
    const timer = window.setInterval(() => {
      frame += 1;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      setValue(Math.round(target * progress));
      if (frame >= totalFrames) {
        window.clearInterval(timer);
        setValue(target);
      }
    }, 22);
    return () => window.clearInterval(timer);
  }, [target]);

  return (
    <span className="font-mono-data text-2xl font-semibold tracking-tight text-[#111E17] sm:text-3xl dark:text-[#EEF3EE]">
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}

export function HomeSection({
  plants,
  dueTasksCount,
  onNavigate,
  onQuickDemoScan,
}: HomeSectionProps) {
  const avgHealth = plants.length
    ? Math.round(plants.reduce((sum, p) => sum + p.healthScore, 0) / plants.length)
    : 0;

  const featuredPlant = plants[0];

  return (
    <div className="space-y-16 pb-20">
      {/* Hero Split */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 lg:pt-12">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Proposition */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-between rounded-3xl border border-[#DDE4DC] bg-white p-7 sm:p-10 lg:col-span-6 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md"
          >
            <div>
              <p className="text-xs font-medium tracking-wide text-[#1F7A4C] dark:text-[#4ADE80]">
                Botanical Vision · Care Scheduling · Diagnostics
              </p>

              <h1
                className="font-display mt-4 font-semibold tracking-tight text-[#111E17] dark:text-[#F0F5F1]"
                style={{
                  fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)',
                  lineHeight: 1.08,
                  textWrap: 'balance',
                }}
              >
                Grow Smarter. Keep Your Plants Happier.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#465A4E] sm:text-lg dark:text-[#A9BEB1]">
                Your personal AI plant care companion to identify plants, detect diseases, and help your plants thrive.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('scanner')}
                  className="inline-flex h-12 items-center gap-2.5 whitespace-nowrap rounded-xl bg-[#133C2B] px-6 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1A4E38] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F7A4C] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                >
                  <Camera className="h-4 w-4" />
                  <span>Scan My Plant</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('care')}
                  className="inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-xl border border-[#CED9CE] bg-[#F7F9F7] px-5 text-sm font-semibold text-[#133C2B] transition-colors duration-150 hover:bg-[#E9F0EA] focus-visible:outline-2 focus-visible:outline-[#1F7A4C] dark:border-[#273B30] dark:bg-[#17261E] dark:text-[#D5E6DB] dark:hover:bg-[#1E3127]"
                >
                  <span>Explore Plant Care</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Live Collection Summary Bar */}
            <div className="mt-10 border-t border-[#E6ECE6] pt-6 dark:border-[#1E2F26]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
                    Collection Health Index
                  </p>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <span className="font-mono-data text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                      {avgHealth}%
                    </span>
                    <span className="text-xs text-[#54685C] dark:text-[#96ACA0]">
                      across {plants.length} tracked plants
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-5 text-xs text-[#465A4E] dark:text-[#A3B8AC]">
                  <div className="flex items-center gap-1.5">
                    <Droplets className="h-4 w-4 text-[#1F7A4C] dark:text-[#34D399]" />
                    <span className="font-mono-data font-medium">{dueTasksCount} due tasks</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Sun className="h-4 w-4 text-[#D97706] dark:text-[#FBBF24]" />
                    <span>Gemini Vision AI</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Sunlit Conservatory Visual + Floating Glassmorphic Health Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative min-h-[380px] overflow-hidden rounded-3xl border border-[#DDE4DC] bg-[#E8EFE9] lg:col-span-6 lg:min-h-[490px] dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md"
          >
            <PlantVisual
              imageUrl={BOTANICAL_IMAGES.heroConservatory}
              alt="Sunlit modern botanical conservatory filled with Monstera and Fiddle Leaf Fig"
              className="h-full w-full lg:h-full"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
              aria-hidden="true"
            />

            {/* Floating Glassmorphic Specimen Health Readout */}
            {featuredPlant && (
              <div className="absolute right-4 bottom-4 left-4 rounded-2xl border border-white/25 bg-white/85 p-4 text-[#111E17] shadow-xl backdrop-blur-md sm:right-6 sm:bottom-6 sm:left-6 sm:p-5 dark:border-white/15 dark:bg-[#0D1611]/85 dark:text-[#EEF3EE]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#4C6155] dark:text-[#A3B8AC]">
                      <span>Live Specimen Monitor</span>
                      <span aria-hidden="true">·</span>
                      <span>{featuredPlant.location}</span>
                    </div>
                    <p className="font-display mt-0.5 text-lg font-semibold">
                      {featuredPlant.name}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <HealthStatusLabel status={featuredPlant.healthStatus} />
                    <div className="text-right">
                      <span className="font-mono-data text-lg font-semibold">
                        {featuredPlant.healthScore}/100
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-3 text-xs text-[#3F5347] dark:border-white/10 dark:text-[#B2C6BA]">
                  <span>
                    {featuredPlant.species} · Water every {featuredPlant.wateringIntervalDays}d ·{' '}
                    {featuredPlant.sunlightRequirement}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('my-plants')}
                    className="font-semibold text-[#133C2B] underline-offset-4 hover:underline dark:text-[#6EE7B7]"
                  >
                    Inspect collection
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {/* Full-Width 4-Column Animated Botanical Statistics Strip */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#DDE4DC] bg-white p-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <p className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
              Botanical Species Profiles
            </p>
            <div className="mt-2">
              <AnimatedStatNumber target={1240} suffix="+" />
            </div>
            <p className="mt-1 text-xs text-[#6A7F72] dark:text-[#849A8E]">
              Curated light & hydration baselines
            </p>
          </div>

          <div className="rounded-2xl border border-[#DDE4DC] bg-white p-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <p className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
              Foliar Symptom Patterns
            </p>
            <div className="mt-2">
              <AnimatedStatNumber target={48} />
            </div>
            <p className="mt-1 text-xs text-[#6A7F72] dark:text-[#849A8E]">
              Chlorosis, rot & pest triage guides
            </p>
          </div>

          <div className="rounded-2xl border border-[#DDE4DC] bg-white p-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <p className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
              Average Vitality Score
            </p>
            <div className="mt-2">
              <AnimatedStatNumber target={avgHealth || 88} suffix="%" />
            </div>
            <p className="mt-1 text-xs text-[#6A7F72] dark:text-[#849A8E]">
              Live average across your plants
            </p>
          </div>

          <div className="rounded-2xl border border-[#DDE4DC] bg-white p-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <p className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
              Active Care Reminders
            </p>
            <div className="mt-2">
              <AnimatedStatNumber target={dueTasksCount} />
            </div>
            <p className="mt-1 text-xs text-[#6A7F72] dark:text-[#849A8E]">
              Scheduled tasks ready today
            </p>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#1F7A4C] dark:text-[#4ADE80]">
              Platform Capabilities
            </p>
            <h2 className="font-display mt-1 text-2xl font-semibold tracking-tight text-[#111E17] sm:text-3xl dark:text-[#EEF3EE]">
              Four botanical workspaces, connected.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#133C2B] hover:underline dark:text-[#6EE7B7]"
          >
            <span>Open health analytics</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Card 1: Main Scanner Feature */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-8 lg:col-span-7 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <span className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
                  01. Live Camera & Upload Vision
                </span>
                <h3 className="font-display mt-2 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Instant Leaf Scan & Health Report
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                  Use your device camera or drag in a leaf photograph to preview our animated diagnostic scanner, health score gauge, and step-by-step recovery plan.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('scanner')}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#133C2B] px-4 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Launch Live Scanner</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onQuickDemoScan(BOTANICAL_IMAGES.leafDiagnostics, 'Pothos Leaf Sample')
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#CED9CE] px-3.5 text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#273B30] dark:text-[#CFE3D6] dark:hover:bg-[#1A2B22]"
                  >
                    <span>Try Diagnostic Sample</span>
                  </button>
                </div>
              </div>
              <div className="overflow-hidden rounded-2xl border border-[#DDE4DC] sm:col-span-5 dark:border-[#22352A]">
                <PlantVisual
                  imageUrl={BOTANICAL_IMAGES.leafDiagnostics}
                  alt="Macro pothos leaf showing yellow chlorosis and brown tip for diagnostic scan"
                  className="h-52 w-full"
                />
              </div>
            </div>
          </div>

          {/* Card 2: AI Plant Doctor */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-8 lg:col-span-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
                  02. Clinical Symptom Triage
                </span>
                <Stethoscope className="h-5 w-5 text-[#1F7A4C] dark:text-[#34D399]" />
              </div>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                AI Plant Doctor
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                Select visible symptoms like yellowing leaves, wilting, or root stress, add notes, and review ranked causes with preventive adjustments.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#E6ECE6] pt-4 dark:border-[#1E2F26]">
              <span className="text-xs text-[#54685C] dark:text-[#96ACA0]">
                8 symptom checklists · Treatment builder
              </span>
              <button
                type="button"
                onClick={() => onNavigate('doctor')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#133C2B] hover:underline dark:text-[#6EE7B7]"
              >
                <span>Start triage</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Card 3: Smart Reminders & Growth Journal */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-8 lg:col-span-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
                  03. Rhythmic Care & Journal
                </span>
                <CalendarClock className="h-5 w-5 text-[#1F7A4C] dark:text-[#34D399]" />
              </div>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Smart Reminders & Growth Log
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                Track watering, fertilizing, repotting, sunlight rotation, and pruning on an interactive calendar alongside photo growth milestones.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-[#E6ECE6] pt-4 dark:border-[#1E2F26]">
              <span className="text-xs text-[#54685C] dark:text-[#96ACA0]">
                Snooze, complete & timeline logs
              </span>
              <button
                type="button"
                onClick={() => onNavigate('care')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#133C2B] hover:underline dark:text-[#6EE7B7]"
              >
                <span>Open care hub</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Card 4: Botanical Library + Analytics */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-8 lg:col-span-7 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
            <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
              <div className="overflow-hidden rounded-2xl border border-[#DDE4DC] sm:col-span-5 dark:border-[#22352A]">
                <PlantVisual
                  imageUrl={BOTANICAL_IMAGES.calathea}
                  alt="Calathea Orbifolia botanical portrait"
                  className="h-48 w-full"
                />
              </div>
              <div className="sm:col-span-7">
                <span className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
                  04. Species Index & Health Telemetry
                </span>
                <h3 className="font-display mt-2 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Botanical Library & Analytics
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                  Browse care guides by difficulty and light level, add species straight to your home collection, and review weekly hydration trends.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('library')}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#CED9CE] bg-[#F7F9F7] px-4 text-xs font-semibold text-[#133C2B] hover:bg-[#E9F0EA] dark:border-[#273B30] dark:bg-[#17261E] dark:text-[#CFE3D6]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Browse Library</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#CED9CE] bg-white px-4 text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#273B30] dark:bg-[#121D17] dark:text-[#CFE3D6]"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    <span>View Analytics</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Sample Specimens Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#DDE4DC] bg-[#EEF3EE]/70 p-6 sm:p-8 dark:border-[#1E3F2C] dark:bg-[#091F13]/72 dark:backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Leaf className="h-5 w-5 text-[#1F7A4C] dark:text-[#4ADE80]" />
              <div>
                <h2 className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Test the Live Plant Scanner Instantly
                </h2>
                <p className="text-xs text-[#54685C] dark:text-[#96ACA0]">
                  No webcam nearby? Select a specimen below to run a full demo scan report.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              {
                label: 'Monstera Deliciosa',
                sub: 'Healthy canopy check',
                img: BOTANICAL_IMAGES.monstera,
              },
              {
                label: 'Pothos Leaf Diagnostic',
                sub: 'Chlorosis & brown tip check',
                img: BOTANICAL_IMAGES.leafDiagnostics,
              },
              {
                label: 'Fiddle Leaf Fig',
                sub: 'Hydration & light check',
                img: BOTANICAL_IMAGES.fiddleLeaf,
              },
            ].map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => onQuickDemoScan(sample.img, sample.label)}
                className="group flex items-center gap-4 rounded-2xl border border-[#D4DFD5] bg-white p-3 text-left transition-colors hover:border-[#1F7A4C] dark:border-[#1E3F2C] dark:bg-[#0D281A]/85 dark:hover:border-[#34D399]"
              >
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl">
                  <PlantVisual imageUrl={sample.img} alt={sample.label} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#111E17] group-hover:text-[#1F7A4C] dark:text-[#EEF3EE] dark:group-hover:text-[#6EE7B7]">
                    {sample.label}
                  </p>
                  <p className="truncate text-xs text-[#54685C] dark:text-[#96ACA0]">{sample.sub}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#54685C] transition-transform group-hover:translate-x-0.5 dark:text-[#96ACA0]" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
