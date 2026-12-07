import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload, User, X } from 'lucide-react';
import { CanopyPreset, UserProfile } from '../types/plant';

interface ProfileModalProps {
  open: boolean;
  profile: UserProfile;
  darkMode: boolean;
  interactiveBg: boolean;
  canopyPreset: CanopyPreset;
  leafDensity: number;
  onClose: () => void;
  onSaveProfile: (next: UserProfile) => void;
  onToggleDarkMode: () => void;
  onToggleInteractiveBg: () => void;
  onChangeCanopyPreset: (preset: CanopyPreset) => void;
  onChangeLeafDensity: (density: number) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onResetDemoData: () => void;
}

const CANOPY_PRESETS: { id: CanopyPreset; label: string }[] = [
  { id: 'emerald-rainforest', label: 'Emerald Rainforest' },
  { id: 'moonlit-fern', label: 'Moonlit Fern' },
  { id: 'deep-moss', label: 'Deep Moss' },
];

export function ProfileModal({
  open,
  profile,
  darkMode,
  interactiveBg,
  canopyPreset,
  leafDensity,
  onClose,
  onSaveProfile,
  onToggleDarkMode,
  onToggleInteractiveBg,
  onChangeCanopyPreset,
  onChangeLeafDensity,
  onExportBackup,
  onImportBackup,
  onResetDemoData,
}: ProfileModalProps) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [location, setLocation] = useState(profile.location);
  const [experienceLevel, setExperienceLevel] = useState(profile.experienceLevel);
  const [remindersEnabled, setRemindersEnabled] = useState(profile.remindersEnabled);
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackup(reader.result);
        onClose();
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      name: name.trim() || profile.name,
      email: email.trim() || profile.email,
      location: location.trim() || profile.location,
      experienceLevel,
      remindersEnabled,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="User Profile and Preferences"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#DDE4DC] bg-white p-6 shadow-2xl sm:p-7 dark:border-[#1E3F2C] dark:bg-[#092014]/95 dark:backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-[#EEF3EE] pb-4 dark:border-[#1E2F26]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#133C2B] text-white dark:bg-[#1F7A4C]">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Gardener Profile
              </h2>
              <p className="text-xs text-[#54685C] dark:text-[#96ACA0]">
                Preferences & Demo Workspace Settings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="rounded-lg p-1.5 text-[#54685C] hover:bg-[#EEF3EE] dark:text-[#96ACA0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Experience Level
              </label>
              <select
                value={experienceLevel}
                onChange={(e) =>
                  setExperienceLevel(e.target.value as UserProfile['experienceLevel'])
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Botanical Enthusiast">Botanical Enthusiast</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
              Home Climate / Growing Space
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
            />
          </div>

          {/* Theme, Canopy Controls & Collection Backup */}
          <div className="space-y-3 rounded-2xl border border-[#E6ECE6] bg-[#FAFBF9] p-4 dark:border-[#1E3F2C] dark:bg-[#0D281A]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Background Theme
              </span>
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#CED9CE] bg-white px-3 text-xs font-medium text-[#111E17] dark:border-[#244A34] dark:bg-[#081A10] dark:text-[#EEF3EE]"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5 text-[#FBBF24]" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{darkMode ? 'Switch to Light' : 'Dark Green Canopy'}</span>
              </button>
            </div>

            {darkMode && (
              <div className="space-y-2 border-t border-[#E6ECE6] pt-2.5 dark:border-[#1E3F2C]">
                <span className="block text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
                  Dark Green Canopy Palette
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {CANOPY_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeCanopyPreset(preset.id)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        canopyPreset === preset.id
                          ? 'border-[#34D399] bg-[#1F7A4C] text-white'
                          : 'border-[#244A34] bg-[#081A10] text-[#B9CBC0] hover:border-[#34D399]/60'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5 border-t border-[#E6ECE6] pt-2.5 dark:border-[#1E3F2C]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#111E17] dark:text-[#EEF3EE]">Leaf Structure Density</span>
                <span className="font-mono-data text-[#54685C] dark:text-[#96ACA0]">
                  {Math.round(leafDensity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.6"
                max="1.4"
                step="0.1"
                value={leafDensity}
                onChange={(e) => onChangeLeafDensity(Number(e.target.value))}
                className="w-full accent-[#1F7A4C]"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between border-t border-[#E6ECE6] pt-2.5 text-xs dark:border-[#1E3F2C]">
              <span className="text-[#111E17] dark:text-[#EEF3EE]">Live Interactive Leaf Motion</span>
              <input
                type="checkbox"
                checked={interactiveBg}
                onChange={onToggleInteractiveBg}
                className="accent-[#1F7A4C]"
              />
            </label>

            <div className="flex items-center justify-between border-t border-[#E6ECE6] pt-2.5 text-xs dark:border-[#1E3F2C]">
              <span className="text-[#54685C] dark:text-[#96ACA0]">AI Analysis Engine</span>
              <span className="font-mono-data font-medium text-[#111E17] dark:text-[#EEF3EE]">
                Gemini Vision &amp; Triage
              </span>
            </div>

            <label className="flex cursor-pointer items-center justify-between border-t border-[#E6ECE6] pt-2.5 text-xs dark:border-[#1E3F2C]">
              <span className="text-[#111E17] dark:text-[#EEF3EE]">Care Reminder Banners</span>
              <input
                type="checkbox"
                checked={remindersEnabled}
                onChange={(e) => setRemindersEnabled(e.target.checked)}
                className="accent-[#1F7A4C]"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6ECE6] pt-3 dark:border-[#1E3F2C]">
              <span className="text-xs font-medium text-[#111E17] dark:text-[#EEF3EE]">
                Portable Garden Backup
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CED9CE] bg-white px-2.5 text-xs font-medium text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#244A34] dark:bg-[#081A10] dark:text-[#CFE3D6]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export .json</span>
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CED9CE] bg-white px-2.5 text-xs font-medium text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#244A34] dark:bg-[#081A10] dark:text-[#CFE3D6]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import .json</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                onResetDemoData();
                onClose();
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E5C6C6] px-3.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] dark:border-[#4A2323] dark:text-[#F87171] dark:hover:bg-[#3A1A1A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo Data</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-xl border border-[#CED9CE] px-4 text-xs font-semibold text-[#4C6155] dark:border-[#24382D] dark:text-[#96ACA0]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#133C2B] px-5 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
              >
                Save Profile
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
