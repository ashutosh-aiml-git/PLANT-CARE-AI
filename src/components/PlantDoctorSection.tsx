import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Info,
  ShieldCheck,
  Stethoscope,
  Upload,
  X,
} from 'lucide-react';
import { diagnosePlantSymptoms, diagnosePlantSymptomsDemo } from '../services/plantAiService';
import { DoctorDiagnosisResult, ReminderType, ScanReport, UserPlant } from '../types/plant';
import { HealthStatusLabel, SkeletonCard } from './BotanicalPrimitives';

const SYMPTOM_OPTIONS = [
  'Yellow leaves',
  'Brown leaf tips',
  'Wilting',
  'Leaf spots',
  'Slow growth',
  'Root problems',
  'Curling foliage',
  'Pests or webbing',
];

interface PlantDoctorSectionProps {
  plants: UserPlant[];
  prefillReport?: ScanReport | null;
  onConsumePrefill: () => void;
  onCreateReminder: (
    plantName: string,
    type: ReminderType,
    notes: string,
    daysFromNow: number
  ) => void;
}

export function PlantDoctorSection({
  plants,
  prefillReport,
  onConsumePrefill,
  onCreateReminder,
}: PlantDoctorSectionProps) {
  const [plantName, setPlantName] = useState(plants[0]?.name || 'Monstera Deliciosa');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['Yellow leaves', 'Brown leaf tips']);
  const [description, setDescription] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [diagnosis, setDiagnosis] = useState<DoctorDiagnosisResult | null>(null);
  const [doctorError, setDoctorError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (prefillReport) {
      setPlantName(prefillReport.plantName);
      setImagePreview(prefillReport.imagePreviewUrl);
      const mapped: string[] = [];
      const joined = prefillReport.symptomsDetected.join(' ').toLowerCase();
      if (joined.includes('yellow')) mapped.push('Yellow leaves');
      if (joined.includes('brown') || joined.includes('tip')) mapped.push('Brown leaf tips');
      if (joined.includes('curl')) mapped.push('Curling foliage');
      if (joined.includes('spot')) mapped.push('Leaf spots');
      if (mapped.length > 0) setSelectedSymptoms(mapped);
      setDescription(`Follow-up from Live Scanner: ${prefillReport.detectedIssue}`);
      onConsumePrefill();
    }
  }, [prefillReport, onConsumePrefill]);

  const toggleSymptom = (symptom: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((item) => item !== symptom) : [...prev, symptom]
    );
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const runDiagnosis = async (forceDemo = false) => {
    if (selectedSymptoms.length === 0 && !description.trim()) return;

    setLoading(true);
    setDoctorError(null);
    try {
      const req = {
        plantName: plantName.trim() || 'Indoor Specimen',
        symptoms: selectedSymptoms,
        description,
        imagePreviewUrl: imagePreview || undefined,
      };
      const result = forceDemo
        ? await diagnosePlantSymptomsDemo(req)
        : await diagnosePlantSymptoms(req);
      setDiagnosis(result);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to complete plant diagnosis right now.';
      setDoctorError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await runDiagnosis(false);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div>
        <p className="text-xs font-medium text-[#1F7A4C] dark:text-[#4ADE80]">
          Clinical Botanical Triage · Symptom Differential
        </p>
        <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#111E17] sm:text-4xl dark:text-[#EEF3EE]">
          AI Plant Doctor
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#4C6155] dark:text-[#A3B8AC]">
          Combine leaf photography with observed symptoms to review ranked causes, immediate treatments, and preventive adjustments.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Intake Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-8 lg:col-span-5 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md"
        >
          <div>
            <label
              htmlFor="doctor-plant-name"
              className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]"
            >
              Plant Name or Species
            </label>
            <input
              id="doctor-plant-name"
              type="text"
              value={plantName}
              onChange={(e) => setPlantName(e.target.value)}
              list="user-plants-datalist"
              placeholder="e.g., Studio Fiddle Leaf or Golden Pothos"
              className="mt-2 h-11 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3.5 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
            />
            <datalist id="user-plants-datalist">
              {plants.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
          </div>

          {/* Optional Photo Upload */}
          <div>
            <span className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
              Affected Leaf Photo (Optional)
            </span>
            {imagePreview ? (
              <div className="relative mt-2 overflow-hidden rounded-2xl border border-[#CED9CE] dark:border-[#24382D]">
                <img
                  src={imagePreview}
                  alt="Uploaded leaf symptom"
                  className="h-40 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImagePreview(null)}
                  aria-label="Remove leaf photo"
                  className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/65 text-white hover:bg-black/80"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#B7C7B9] bg-[#F7F9F7] px-4 py-5 text-xs font-medium text-[#4C6155] transition-colors hover:border-[#1F7A4C] hover:text-[#111E17] dark:border-[#2A4034] dark:bg-[#16241D] dark:text-[#96ACA0]"
              >
                <Upload className="h-4 w-4" />
                <span>Upload leaf close-up for context</span>
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>

          {/* Symptom Checkboxes */}
          <div>
            <span className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
              Select Observed Symptoms
            </span>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {SYMPTOM_OPTIONS.map((symptom) => {
                const selected = selectedSymptoms.includes(symptom);
                return (
                  <button
                    key={symptom}
                    type="button"
                    onClick={() => toggleSymptom(symptom)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[#133C2B] bg-[#133C2B] text-white dark:border-[#1F7A4C] dark:bg-[#1F7A4C]'
                        : 'border-[#D4DFD5] bg-[#FAFBF9] text-[#3F5347] hover:border-[#1F7A4C] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#B9CBC0]'
                    }`}
                  >
                    {symptom}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="doctor-description"
              className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]"
            >
              Describe Soil, Light & Timeline
            </label>
            <textarea
              id="doctor-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Bottom two leaves turned yellow after moving near a sunny window last week..."
              className="mt-2 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] p-3.5 text-sm text-[#111E17] placeholder:text-[#788D80] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
            />
          </div>

          <button
            type="submit"
            disabled={loading || (selectedSymptoms.length === 0 && !description.trim())}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#133C2B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1A4E38] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
          >
            <Stethoscope className="h-4 w-4" />
            <span>{loading ? 'Generating Triage Report…' : 'Run AI Diagnosis'}</span>
          </button>
        </form>

        {/* Medical Diagnosis Dashboard Output */}
        <div className="lg:col-span-7">
          {loading ? (
            <SkeletonCard />
          ) : doctorError ? (
            <div className="flex h-full min-h-[420px] flex-col justify-center rounded-3xl border border-[#E5C6C6] bg-white p-8 dark:border-[#4A2323] dark:bg-[#091F13]/82 dark:backdrop-blur-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#3A1A1A] dark:text-[#F87171]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h2 className="font-display mt-4 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Diagnosis Could Not Complete
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                {doctorError}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void runDiagnosis(false)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#133C2B] px-4 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C]"
                >
                  <span>Retry AI Diagnosis</span>
                </button>
                <button
                  type="button"
                  onClick={() => void runDiagnosis(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#CED9CE] px-4 text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#244A34] dark:text-[#CFE3D6]"
                >
                  <span>Run Demo Preview</span>
                </button>
              </div>
            </div>
          ) : diagnosis ? (
            <div className="space-y-6 rounded-3xl border border-[#DDE4DC] bg-white p-6 sm:p-8 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#D4DFD5] bg-[#F3F7F4] px-3.5 py-2.5 text-xs text-[#314439] dark:border-[#24382D] dark:bg-[#17261E] dark:text-[#B9CBC0]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1F7A4C] dark:text-[#4ADE80]" />
                <span>
                  {diagnosis.isDemo ? (
                    <>
                      <strong>Demo Clinical Triage:</strong> Simulated diagnostic guidance for offline preview.
                    </>
                  ) : (
                    <>
                      <strong>Live AI Clinical Triage:</strong> Differential assessment tailored to your symptoms and notes.
                    </>
                  )}
                </span>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6ECE6] pb-5 dark:border-[#1E2F26]">
                <div>
                  <HealthStatusLabel status={diagnosis.severity} />
                  <h2 className="font-display mt-1.5 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    {diagnosis.summaryTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onCreateReminder(
                      plantName || 'Indoor Specimen',
                      diagnosis.suggestedReminder.type,
                      diagnosis.suggestedReminder.notes,
                      diagnosis.suggestedReminder.daysFromNow
                    )
                  }
                  className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl border border-[#133C2B] px-4 text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#34D399] dark:text-[#6EE7B7] dark:hover:bg-[#1A2B22]"
                >
                  <CalendarPlus className="h-4 w-4" />
                  <span>Schedule Follow-Up Reminder</span>
                </button>
              </div>

              {/* Ranked Differential Causes */}
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  <ClipboardList className="h-4 w-4 text-[#1F7A4C] dark:text-[#34D399]" />
                  <span>Differential Causes</span>
                </h3>
                <div className="mt-3 space-y-3">
                  {diagnosis.possibleCauses.map((item) => (
                    <div
                      key={item.cause}
                      className="rounded-2xl border border-[#E3EAE3] bg-[#FAFBF9] p-4 dark:border-[#22352A] dark:bg-[#16231C]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                          {item.cause}
                        </p>
                        <span className="font-mono-data text-xs font-semibold text-[#1F7A4C] dark:text-[#4ADE80]">
                          {item.likelihoodLabel} · {item.likelihoodPercent}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E3EAE3] dark:bg-[#22352A]">
                        <div
                          className="h-full rounded-full bg-[#1F7A4C] dark:bg-[#34D399]"
                          style={{ width: `${item.likelihoodPercent}%` }}
                        />
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                        {item.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Treatment & Preventive Care Grid */}
              <div className="grid grid-cols-1 gap-6 border-t border-[#E6ECE6] pt-5 sm:grid-cols-2 dark:border-[#1E2F26]">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A] dark:text-[#4ADE80]" />
                    <span>Immediate Treatment</span>
                  </h3>
                  <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#3F5347] dark:text-[#B9CBC0]">
                    {diagnosis.immediateTreatments.map((t, i) => (
                      <li key={t} className="flex gap-2">
                        <span className="font-mono-data font-semibold text-[#1F7A4C] dark:text-[#4ADE80]">
                          0{i + 1}.
                        </span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    <ShieldCheck className="h-4 w-4 text-[#1F7A4C] dark:text-[#34D399]" />
                    <span>Environment & Prevention</span>
                  </h3>
                  <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                    {[...diagnosis.environmentAdjustments, ...diagnosis.preventiveCare].map(
                      (item) => (
                        <li key={item} className="flex gap-2">
                          <span aria-hidden="true">·</span>
                          <span>{item}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[420px] flex-col justify-center rounded-3xl border border-[#DDE4DC] bg-white p-8 dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
              <Stethoscope className="h-8 w-8 text-[#1F7A4C] dark:text-[#4ADE80]" />
              <h2 className="font-display mt-4 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Diagnostic Triage Panel
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                Select one or more symptoms on the left—such as yellow leaves, brown leaf tips, or root stress—and click Run AI Diagnosis to inspect ranked causes and a treatment plan.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
