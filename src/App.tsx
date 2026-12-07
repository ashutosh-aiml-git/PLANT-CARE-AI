/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { BotanicalCanopyBackground } from './components/BotanicalCanopyBackground';
import { HealthAnalyticsSection } from './components/HealthAnalyticsSection';
import { HomeSection } from './components/HomeSection';
import { LivePlantScanner } from './components/LivePlantScanner';
import { MyPlantsSection } from './components/MyPlantsSection';
import { Navbar } from './components/Navbar';
import { PlantAssistantChat } from './components/PlantAssistantChat';
import { PlantCareHubSection } from './components/PlantCareHubSection';
import { PlantDoctorSection } from './components/PlantDoctorSection';
import { PlantLibrarySection } from './components/PlantLibrarySection';
import { ProfileModal } from './components/ProfileModal';
import { ToastStack } from './components/BotanicalPrimitives';
import {
  addDaysIso,
  INITIAL_JOURNAL_ENTRIES,
  INITIAL_REMINDERS,
  INITIAL_USER_PLANTS,
  INITIAL_USER_PROFILE,
  todayIso,
} from './data/botanicalData';
import {
  CanopyPreset,
  CareReminder,
  ChatMessage,
  GrowthJournalEntry,
  LibraryPlant,
  NavSection,
  ReminderType,
  ScanReport,
  ToastNotification,
  UserPlant,
  UserProfile,
} from './types/plant';

const STORAGE_KEYS = {
  plants: 'plantcare_v1_plants',
  reminders: 'plantcare_v1_reminders',
  journal: 'plantcare_v1_journal',
  favorites: 'plantcare_v1_fav_species',
  profile: 'plantcare_v1_profile',
  chat: 'plantcare_v1_chat',
  theme: 'plantcare_v2_dark_canopy',
  interactiveBg: 'plantcare_v2_interactive_bg',
  canopyPreset: 'plantcare_v2_canopy_preset',
  leafDensity: 'plantcare_v2_leaf_density',
} as const;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const INITIAL_CHAT: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'assistant',
    content:
      'Hello! Ask me about yellowing leaves, watering schedules, indoor lighting, or fungal leaf spots—I can tailor advice to your tracked plants.',
    timestamp: '09:00 AM',
    isDemo: false,
  },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.theme, true)
  );
  const [interactiveBg, setInteractiveBg] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.interactiveBg, true)
  );
  const [canopyPreset, setCanopyPreset] = useState<CanopyPreset>(() =>
    readStorage<CanopyPreset>(STORAGE_KEYS.canopyPreset, 'emerald-rainforest')
  );
  const [leafDensity, setLeafDensity] = useState<number>(() =>
    readStorage<number>(STORAGE_KEYS.leafDensity, 1)
  );

  const [plants, setPlants] = useState<UserPlant[]>(() =>
    readStorage<UserPlant[]>(STORAGE_KEYS.plants, INITIAL_USER_PLANTS)
  );
  const [reminders, setReminders] = useState<CareReminder[]>(() =>
    readStorage<CareReminder[]>(STORAGE_KEYS.reminders, INITIAL_REMINDERS)
  );
  const [journalEntries, setJournalEntries] = useState<GrowthJournalEntry[]>(() =>
    readStorage<GrowthJournalEntry[]>(STORAGE_KEYS.journal, INITIAL_JOURNAL_ENTRIES)
  );
  const [favoriteSpeciesIds, setFavoriteSpeciesIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.favorites, ['lib-monstera', 'lib-calathea'])
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    readStorage<UserProfile>(STORAGE_KEYS.profile, INITIAL_USER_PROFILE)
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    readStorage<ChatMessage[]>(STORAGE_KEYS.chat, INITIAL_CHAT)
  );

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [plantsFavoritesJump, setPlantsFavoritesJump] = useState(false);
  const [pendingSampleScan, setPendingSampleScan] = useState<{
    imageUrl: string;
    label: string;
  } | null>(null);
  const [doctorPrefill, setDoctorPrefill] = useState<ScanReport | null>(null);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.interactiveBg, JSON.stringify(interactiveBg));
  }, [interactiveBg]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.canopyPreset, JSON.stringify(canopyPreset));
  }, [canopyPreset]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.leafDensity, JSON.stringify(leafDensity));
  }, [leafDensity]);

  // Persist domain state
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.plants, JSON.stringify(plants));
    } catch {
      // Ignore quota errors on large uploaded images
    }
  }, [plants]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.journal, JSON.stringify(journalEntries));
    } catch {
      // Ignore quota errors
    }
  }, [journalEntries]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteSpeciesIds));
  }, [favoriteSpeciesIds]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.chat, JSON.stringify(chatMessages));
  }, [chatMessages]);

  const notify = (
    title: string,
    message?: string,
    variant: ToastNotification['variant'] = 'success'
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'my-plants') {
      setPlantsFavoritesJump(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Plant actions
  const handleAddPlant = (newPlant: Omit<UserPlant, 'id'>) => {
    const created: UserPlant = { ...newPlant, id: `plant-${Date.now()}` };
    setPlants((prev) => [created, ...prev]);
    notify('Plant added', `${created.name} is now tracked in My Plants.`);
  };

  const handleUpdatePlant = (updated: UserPlant) => {
    setPlants((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    notify('Plant updated', `${updated.name} saved.`);
  };

  const handleDeletePlant = (id: string) => {
    const target = plants.find((p) => p.id === id);
    setPlants((prev) => prev.filter((p) => p.id !== id));
    setReminders((prev) => prev.filter((r) => r.plantId !== id));
    notify('Plant removed', target ? `${target.name} removed from collection.` : undefined, 'info');
  };

  const handleMarkWatered = (id: string) => {
    const today = todayIso();
    setPlants((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextWatering = addDaysIso(today, p.wateringIntervalDays);
        return {
          ...p,
          lastWatered: today,
          nextWatering,
          wateringHistory: [...p.wateringHistory, today],
          healthScore: Math.min(100, p.healthScore + 2),
        };
      })
    );
    const target = plants.find((p) => p.id === id);
    notify('Watering logged', target ? `${target.name} marked watered today.` : undefined);
  };

  const handleTogglePlantFavorite = (id: string) => {
    setPlants((prev) => prev.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)));
  };

  // Scanner integrations
  const handleSaveScannedPlant = (report: ScanReport) => {
    const today = todayIso();
    const created: UserPlant = {
      id: `plant-${Date.now()}`,
      name: report.plantName,
      species: report.scientificName,
      location: 'Scanned Specimen',
      imageUrl: report.imagePreviewUrl,
      healthStatus: report.healthStatus,
      healthScore: report.healthScore,
      wateringIntervalDays: report.recommendedWateringDays,
      sunlightRequirement: report.recommendedSunlight,
      lastWatered: today,
      nextWatering: addDaysIso(today, report.recommendedWateringDays),
      favorite: false,
      notes: `${report.detectedIssue}. ${report.treatmentRecommendations[0] || ''}`,
      heightCm: 45,
      wateringHistory: [today],
    };
    setPlants((prev) => [created, ...prev]);
    notify('Saved from Scanner', `${report.plantName} added to My Plants.`);
    navigateTo('my-plants');
  };

  const handleSendScanToDoctor = (report: ScanReport) => {
    setDoctorPrefill(report);
    navigateTo('doctor');
  };

  // Reminder actions
  const handleCompleteReminder = (id: string) => {
    const today = todayIso();
    const target = reminders.find((r) => r.id === id);
    setReminders((prev) =>
      prev.map((r) => (r.id === id ? { ...r, completed: true, completedAt: today } : r))
    );
    if (target?.type === 'Watering') {
      handleMarkWatered(target.plantId);
    } else {
      notify('Care task completed', target ? `${target.type} for ${target.plantName}.` : undefined);
    }
  };

  const handleSnoozeReminder = (id: string, days: number) => {
    setReminders((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              dueDate: addDaysIso(r.dueDate, days),
              snoozedCount: r.snoozedCount + 1,
            }
          : r
      )
    );
    notify('Reminder snoozed', `Rescheduled +${days} day.`, 'info');
  };

  const handleAddReminder = (rem: Omit<CareReminder, 'id' | 'completed' | 'snoozedCount'>) => {
    const created: CareReminder = {
      ...rem,
      id: `rem-${Date.now()}`,
      completed: false,
      snoozedCount: 0,
    };
    setReminders((prev) => [created, ...prev]);
    notify('Reminder scheduled', `${rem.type} for ${rem.plantName} on ${rem.dueDate}.`);
  };

  const handleCreateDoctorReminder = (
    plantName: string,
    type: ReminderType,
    notes: string,
    daysFromNow: number
  ) => {
    const match = plants.find((p) => p.name.toLowerCase() === plantName.toLowerCase()) || plants[0];
    handleAddReminder({
      plantId: match?.id || 'custom-plant',
      plantName,
      type,
      dueDate: addDaysIso(todayIso(), daysFromNow),
      timeLabel: '09:00 AM',
      notes,
    });
  };

  const handleDeleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
    notify('Reminder removed', undefined, 'info');
  };

  // Journal actions
  const handleAddJournalEntry = (entry: Omit<GrowthJournalEntry, 'id'>) => {
    const created: GrowthJournalEntry = { ...entry, id: `journal-${Date.now()}` };
    setJournalEntries((prev) => [created, ...prev]);
    setPlants((prev) =>
      prev.map((p) =>
        p.id === entry.plantId
          ? { ...p, heightCm: entry.heightCm, healthScore: entry.healthScore }
          : p
      )
    );
    notify('Journal entry saved', `Recorded ${entry.plantName} progress.`);
  };

  // Library actions
  const handleToggleFavoriteSpecies = (id: string) => {
    setFavoriteSpeciesIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddPlantFromLibrary = (lib: LibraryPlant) => {
    const today = todayIso();
    handleAddPlant({
      name: lib.commonName,
      species: lib.scientificName,
      location: 'Indoor Collection',
      imageUrl: lib.imageUrl,
      specimenKind: lib.specimenKind,
      healthStatus: 'Healthy',
      healthScore: 92,
      wateringIntervalDays: lib.wateringIntervalDays,
      sunlightRequirement: lib.sunlight,
      lastWatered: today,
      nextWatering: addDaysIso(today, lib.wateringIntervalDays),
      favorite: false,
      notes: lib.overview,
      heightCm: 38,
      wateringHistory: [today],
    });
  };

  const handleResetDemoData = () => {
    setPlants(INITIAL_USER_PLANTS);
    setReminders(INITIAL_REMINDERS);
    setJournalEntries(INITIAL_JOURNAL_ENTRIES);
    setFavoriteSpeciesIds(['lib-monstera', 'lib-calathea']);
    setProfile(INITIAL_USER_PROFILE);
    setChatMessages(INITIAL_CHAT);
    notify('Demo data restored', 'Starter plants, reminders, and journal logs reset.', 'info');
  };

  const handleExportBackup = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      plants,
      reminders,
      journalEntries,
      favoriteSpeciesIds,
      profile,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `plant-care-backup-${todayIso()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify('Garden backup exported', `Saved ${plants.length} plants and ${reminders.length} reminders.`);
  };

  const handleImportBackup = (rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      if (!Array.isArray(parsed.plants) || !Array.isArray(parsed.reminders)) {
        notify('Invalid backup file', 'Expected a Plant Care AI backup JSON file.', 'warning');
        return;
      }
      setPlants(parsed.plants as UserPlant[]);
      setReminders(parsed.reminders as CareReminder[]);
      if (Array.isArray(parsed.journalEntries)) {
        setJournalEntries(parsed.journalEntries as GrowthJournalEntry[]);
      }
      if (Array.isArray(parsed.favoriteSpeciesIds)) {
        setFavoriteSpeciesIds(parsed.favoriteSpeciesIds.map(String));
      }
      if (parsed.profile && typeof parsed.profile === 'object') {
        setProfile(parsed.profile as UserProfile);
      }
      notify('Garden backup restored', `Imported ${parsed.plants.length} plants.`);
    } catch {
      notify('Import failed', 'Could not parse the selected JSON backup file.', 'warning');
    }
  };

  const today = todayIso();
  const dueRemindersCount = reminders.filter((r) => !r.completed && r.dueDate <= today).length;

  return (
    <div className="relative min-h-screen bg-[#F7F8F5] text-[#111E17] transition-colors duration-200 dark:bg-[#04120A] dark:text-[#EEF3EE]">
      <BotanicalCanopyBackground
        darkMode={darkMode}
        interactiveMotion={interactiveBg}
        canopyPreset={canopyPreset}
        leafDensity={leafDensity}
      />
      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
        activeSection={activeSection}
        onNavigate={navigateTo}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        profile={profile}
        onOpenProfileModal={() => setProfileModalOpen(true)}
        onOpenFavorites={() => {
          setPlantsFavoritesJump(true);
          navigateTo('my-plants');
        }}
        dueRemindersCount={dueRemindersCount}
      />

      <main className="flex-1">
        {activeSection === 'home' && (
          <HomeSection
            plants={plants}
            dueTasksCount={dueRemindersCount}
            onNavigate={navigateTo}
            onQuickDemoScan={(imageUrl, label) => {
              setPendingSampleScan({ imageUrl, label });
              navigateTo('scanner');
            }}
          />
        )}

        {activeSection === 'scanner' && (
          <LivePlantScanner
            pendingSample={pendingSampleScan}
            onConsumePendingSample={() => setPendingSampleScan(null)}
            onSaveScannedPlant={handleSaveScannedPlant}
            onSendToDoctor={handleSendScanToDoctor}
            onNotify={notify}
          />
        )}

        {activeSection === 'doctor' && (
          <PlantDoctorSection
            plants={plants}
            prefillReport={doctorPrefill}
            onConsumePrefill={() => setDoctorPrefill(null)}
            onCreateReminder={handleCreateDoctorReminder}
          />
        )}

        {activeSection === 'my-plants' && (
          <MyPlantsSection
            key={plantsFavoritesJump ? 'fav-jump' : 'all-plants'}
            plants={plants}
            initialFavoritesOnly={plantsFavoritesJump}
            onAddPlant={handleAddPlant}
            onUpdatePlant={handleUpdatePlant}
            onDeletePlant={handleDeletePlant}
            onMarkWatered={handleMarkWatered}
            onToggleFavorite={handleTogglePlantFavorite}
          />
        )}

        {activeSection === 'library' && (
          <PlantLibrarySection
            favoriteSpeciesIds={favoriteSpeciesIds}
            onToggleFavoriteSpecies={handleToggleFavoriteSpecies}
            onAddPlantFromLibrary={handleAddPlantFromLibrary}
          />
        )}

        {activeSection === 'care' && (
          <PlantCareHubSection
            plants={plants}
            reminders={reminders}
            journalEntries={journalEntries}
            onCompleteReminder={handleCompleteReminder}
            onSnoozeReminder={handleSnoozeReminder}
            onAddReminder={handleAddReminder}
            onDeleteReminder={handleDeleteReminder}
            onAddJournalEntry={handleAddJournalEntry}
            onNotify={notify}
          />
        )}

        {activeSection === 'dashboard' && (
          <HealthAnalyticsSection
            plants={plants}
            reminders={reminders}
            journalEntries={journalEntries}
            onNavigateToPlants={() => navigateTo('my-plants')}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-auto border-t border-[#DDE4DC] bg-white/90 py-8 backdrop-blur-md dark:border-[#1B3927] dark:bg-[#06180E]/80">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-base font-semibold text-[#133C2B] dark:text-[#EEF3EE]">
              Plant Care AI
            </p>
            <p className="mt-0.5 text-xs text-[#54685C] dark:text-[#96ACA0]">
              Your Intelligent Plant Companion · Powered by Gemini Botanical Vision
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#4C6155] dark:text-[#96ACA0]">
            <button type="button" onClick={() => navigateTo('scanner')} className="hover:text-[#111E17] dark:hover:text-white">
              Scanner
            </button>
            <button type="button" onClick={() => navigateTo('doctor')} className="hover:text-[#111E17] dark:hover:text-white">
              Plant Doctor
            </button>
            <button type="button" onClick={() => navigateTo('library')} className="hover:text-[#111E17] dark:hover:text-white">
              Library
            </button>
            <button type="button" onClick={() => navigateTo('dashboard')} className="hover:text-[#111E17] dark:hover:text-white">
              Analytics
            </button>
          </div>
        </div>
      </footer>

      {/* Floating AI Plant Assistant Chatbot */}
      <PlantAssistantChat
        messages={chatMessages}
        plants={plants}
        onUpdateMessages={setChatMessages}
        onNotify={(title, msg) => notify(title, msg, 'info')}
      />

      {/* Profile & Preferences Modal */}
      <ProfileModal
        open={profileModalOpen}
        profile={profile}
        darkMode={darkMode}
        interactiveBg={interactiveBg}
        canopyPreset={canopyPreset}
        leafDensity={leafDensity}
        onClose={() => setProfileModalOpen(false)}
        onSaveProfile={(next) => {
          setProfile(next);
          notify('Profile updated');
        }}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onToggleInteractiveBg={() => setInteractiveBg((prev) => !prev)}
        onChangeCanopyPreset={setCanopyPreset}
        onChangeLeafDensity={setLeafDensity}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onResetDemoData={handleResetDemoData}
      />

      {/* Toast Notifications */}
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
      </div>
    </div>
  );
}
