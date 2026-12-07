import { ChangeEvent, FormEvent, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Droplets,
  Edit3,
  Heart,
  Plus,
  Search,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { addDaysIso, BOTANICAL_IMAGES, todayIso } from '../data/botanicalData';
import { HealthStatus, SvgSpecimenKind, UserPlant } from '../types/plant';
import { HealthStatusLabel, PlantVisual, RadialHealthGauge } from './BotanicalPrimitives';

interface MyPlantsSectionProps {
  plants: UserPlant[];
  initialFavoritesOnly?: boolean;
  onAddPlant: (plant: Omit<UserPlant, 'id'>) => void;
  onUpdatePlant: (plant: UserPlant) => void;
  onDeletePlant: (id: string) => void;
  onMarkWatered: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

const SPECIMEN_OPTIONS: { label: string; value: SvgSpecimenKind }[] = [
  { label: 'Pothos Illustration', value: 'pothos' },
  { label: 'ZZ Plant Illustration', value: 'zz-plant' },
  { label: 'Peace Lily Illustration', value: 'peace-lily' },
  { label: 'Boston Fern Illustration', value: 'boston-fern' },
  { label: 'Aloe Vera Illustration', value: 'aloe-vera' },
  { label: 'Rubber Tree Illustration', value: 'rubber-tree' },
];

export function MyPlantsSection({
  plants,
  initialFavoritesOnly = false,
  onAddPlant,
  onUpdatePlant,
  onDeletePlant,
  onMarkWatered,
  onToggleFavorite,
}: MyPlantsSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | HealthStatus>('All');
  const [onlyFavorites, setOnlyFavorites] = useState(initialFavoritesOnly);

  const [detailPlant, setDetailPlant] = useState<UserPlant | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPlant, setEditingPlant] = useState<UserPlant | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [location, setLocation] = useState('');
  const [healthStatus, setHealthStatus] = useState<HealthStatus>('Healthy');
  const [healthScore, setHealthScore] = useState(88);
  const [wateringIntervalDays, setWateringIntervalDays] = useState(7);
  const [sunlightRequirement, setSunlightRequirement] = useState('Bright indirect light');
  const [heightCm, setHeightCm] = useState(45);
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [specimenKind, setSpecimenKind] = useState<SvgSpecimenKind>('pothos');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const openAddModal = () => {
    setEditingPlant(null);
    setName('');
    setSpecies('');
    setLocation('Living Room Window');
    setHealthStatus('Healthy');
    setHealthScore(90);
    setWateringIntervalDays(7);
    setSunlightRequirement('Bright indirect light');
    setHeightCm(40);
    setNotes('');
    setImageUrl('');
    setSpecimenKind('pothos');
    setFormOpen(true);
  };

  const openEditModal = (plant: UserPlant) => {
    setEditingPlant(plant);
    setName(plant.name);
    setSpecies(plant.species);
    setLocation(plant.location);
    setHealthStatus(plant.healthStatus);
    setHealthScore(plant.healthScore);
    setWateringIntervalDays(plant.wateringIntervalDays);
    setSunlightRequirement(plant.sunlightRequirement);
    setHeightCm(plant.heightCm);
    setNotes(plant.notes);
    setImageUrl(plant.imageUrl || '');
    setSpecimenKind(plant.specimenKind || 'pothos');
    setFormOpen(true);
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const today = todayIso();

    if (editingPlant) {
      const updated: UserPlant = {
        ...editingPlant,
        name: name.trim(),
        species: species.trim() || 'Indoor Botanical',
        location: location.trim() || 'Home Collection',
        healthStatus,
        healthScore: Number(healthScore),
        wateringIntervalDays: Math.max(1, Number(wateringIntervalDays)),
        sunlightRequirement,
        nextWatering: addDaysIso(editingPlant.lastWatered, Math.max(1, Number(wateringIntervalDays))),
        heightCm: Math.max(5, Number(heightCm)),
        notes: notes.trim(),
        imageUrl: imageUrl || undefined,
        specimenKind: imageUrl ? editingPlant.specimenKind : specimenKind,
      };
      onUpdatePlant(updated);
    } else {
      onAddPlant({
        name: name.trim(),
        species: species.trim() || 'Indoor Botanical',
        location: location.trim() || 'Home Collection',
        imageUrl: imageUrl || undefined,
        specimenKind: imageUrl ? undefined : specimenKind,
        healthStatus,
        healthScore: Number(healthScore),
        wateringIntervalDays: Math.max(1, Number(wateringIntervalDays)),
        sunlightRequirement,
        lastWatered: today,
        nextWatering: addDaysIso(today, Math.max(1, Number(wateringIntervalDays))),
        favorite: false,
        notes: notes.trim() || 'Added to personal collection.',
        heightCm: Math.max(5, Number(heightCm)),
        wateringHistory: [today],
      });
    }

    setFormOpen(false);
  };

  const filteredPlants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plants.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.species.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || p.healthStatus === statusFilter;
      const matchesFav = !onlyFavorites || p.favorite;
      return matchesSearch && matchesStatus && matchesFav;
    });
  }, [plants, search, statusFilter, onlyFavorites]);

  const today = todayIso();

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1F7A4C] dark:text-[#4ADE80]">
            Personal Collection · Saved Locally
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#111E17] sm:text-4xl dark:text-[#EEF3EE]">
            My Plant Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4C6155] dark:text-[#A3B8AC]">
            Manage your indoor plants, log waterings in one click, and track individual light and health needs.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-[#133C2B] px-5 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Plant</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#DDE4DC] bg-white p-4 lg:flex-row lg:items-center lg:justify-between dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6A7F72]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, species, or room..."
            className="h-10 w-full rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] pr-4 pl-10 text-sm text-[#111E17] placeholder:text-[#788D80] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl bg-[#F2F6F3] p-1 dark:bg-[#16241D]">
            {(['All', 'Healthy', 'Needs Attention', 'Critical'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === status
                    ? 'bg-white text-[#111E17] shadow-sm dark:bg-[#1F7A4C] dark:text-white'
                    : 'text-[#4C6155] hover:text-[#111E17] dark:text-[#96ACA0] dark:hover:text-white'
                }`}
              >
                {status === 'Healthy' ? 'Thriving' : status}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
              onlyFavorites
                ? 'border-[#133C2B] bg-[#133C2B] text-white dark:border-[#1F7A4C] dark:bg-[#1F7A4C]'
                : 'border-[#D4DFD5] bg-[#FAFBF9] text-[#3F5347] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#B9CBC0]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
            <span>Favorites</span>
          </button>
        </div>
      </div>

      {/* Plant Cards Grid */}
      {filteredPlants.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-[#DDE4DC] bg-white p-12 text-center dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
          <p className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
            {plants.length === 0 ? 'Your plant collection is empty' : 'No plants match your filters'}
          </p>
          <p className="mt-2 text-sm text-[#54685C] dark:text-[#96ACA0]">
            {plants.length === 0
              ? 'Add your first houseplant or scan one with the camera to begin tracking.'
              : 'Adjust your search query or clear the status filter.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {plants.length === 0 ? (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#133C2B] px-5 text-xs font-semibold text-white dark:bg-[#1F7A4C]"
              >
                <Plus className="h-4 w-4" />
                <span>Add First Plant</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('All');
                  setOnlyFavorites(false);
                }}
                className="inline-flex h-10 items-center rounded-xl bg-[#133C2B] px-5 text-xs font-semibold text-white dark:bg-[#1F7A4C]"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredPlants.map((plant) => {
            const isDueTodayOrPast = plant.nextWatering <= today;
            return (
              <article
                key={plant.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#DDE4DC] bg-white dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md"
              >
                <div className="relative h-52 w-full overflow-hidden border-b border-[#E6ECE6] dark:border-[#1E2F26]">
                  <PlantVisual
                    imageUrl={plant.imageUrl}
                    specimenKind={plant.specimenKind}
                    alt={plant.name}
                    className="h-full w-full"
                  />
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(plant.id)}
                    aria-label={plant.favorite ? 'Remove favorite' : 'Favorite plant'}
                    className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-white/90 text-[#133C2B] backdrop-blur-sm hover:bg-white dark:border-white/10 dark:bg-[#121D17]/90 dark:text-[#EEF3EE]"
                  >
                    <Heart
                      className={`h-4 w-4 ${plant.favorite ? 'fill-[#DC2626] text-[#DC2626]' : ''}`}
                    />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <HealthStatusLabel status={plant.healthStatus} />
                      <span className="font-mono-data text-xs font-semibold text-[#54685C] dark:text-[#96ACA0]">
                        {plant.healthScore}/100
                      </span>
                    </div>

                    <h2 className="font-display mt-2 text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                      {plant.name}
                    </h2>
                    <p className="text-xs text-[#54685C] dark:text-[#96ACA0]">
                      <span className="italic">{plant.species}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{plant.location}</span>
                    </p>

                    <div className="mt-4 space-y-2 border-t border-[#EEF3EE] pt-3.5 text-xs dark:border-[#1E2F26]">
                      <div className="flex items-center justify-between text-[#465A4E] dark:text-[#A3B8AC]">
                        <span className="flex items-center gap-1.5">
                          <Droplets className="h-3.5 w-3.5 text-[#1F7A4C] dark:text-[#4ADE80]" />
                          Schedule
                        </span>
                        <span className="font-mono-data font-medium text-[#111E17] dark:text-[#EEF3EE]">
                          Every {plant.wateringIntervalDays} days
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[#465A4E] dark:text-[#A3B8AC]">
                        <span className="flex items-center gap-1.5">
                          <Sun className="h-3.5 w-3.5 text-[#D97706]" />
                          Sunlight
                        </span>
                        <span className="max-w-[170px] truncate font-medium text-[#111E17] dark:text-[#EEF3EE]">
                          {plant.sunlightRequirement}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[#465A4E] dark:text-[#A3B8AC]">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#54685C]" />
                          Last Watered
                        </span>
                        <span className="font-mono-data text-[#111E17] dark:text-[#EEF3EE]">
                          {plant.lastWatered}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[#465A4E] dark:text-[#A3B8AC]">
                        <span>Next Watering</span>
                        <span
                          className={`font-mono-data font-semibold ${
                            isDueTodayOrPast
                              ? 'text-[#B45309] dark:text-[#FBBF24]'
                              : 'text-[#16803C] dark:text-[#4ADE80]'
                          }`}
                        >
                          {plant.nextWatering <= today ? 'Due Today' : plant.nextWatering}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="mt-5 space-y-2">
                    <button
                      type="button"
                      onClick={() => onMarkWatered(plant.id)}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#133C2B] text-xs font-semibold text-white transition-colors hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                    >
                      <Droplets className="h-3.5 w-3.5" />
                      <span>Mark as Watered</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailPlant(plant)}
                        className="h-9 flex-1 rounded-xl border border-[#CED9CE] text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#273B30] dark:text-[#CFE3D6] dark:hover:bg-[#1A2B22]"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(plant)}
                        aria-label={`Edit ${plant.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CED9CE] text-[#4C6155] hover:bg-[#EEF3EE] hover:text-[#111E17] dark:border-[#273B30] dark:text-[#96ACA0] dark:hover:bg-[#1A2B22]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePlant(plant.id)}
                        aria-label={`Remove ${plant.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CED9CE] text-[#B91C1C] hover:bg-[#FEE2E2] dark:border-[#273B30] dark:text-[#F87171] dark:hover:bg-[#3A1A1A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Plant Details Modal */}
      {detailPlant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${detailPlant.name} details`}
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#DDE4DC] bg-white p-6 shadow-2xl sm:p-8 dark:border-[#24382D] dark:bg-[#121D17]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <HealthStatusLabel status={detailPlant.healthStatus} />
                <h2 className="font-display mt-1 text-2xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  {detailPlant.name}
                </h2>
                <p className="text-xs text-[#54685C] dark:text-[#96ACA0]">
                  <span className="italic">{detailPlant.species}</span> · {detailPlant.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailPlant(null)}
                aria-label="Close plant details"
                className="rounded-lg p-2 text-[#54685C] hover:bg-[#EEF3EE] dark:text-[#96ACA0] dark:hover:bg-[#1B2C23]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex items-center gap-6 rounded-2xl border border-[#E6ECE6] bg-[#FAFBF9] p-4 dark:border-[#213329] dark:bg-[#16231C]">
              <RadialHealthGauge score={detailPlant.healthScore} size={86} />
              <div className="space-y-1 text-xs text-[#465A4E] dark:text-[#A3B8AC]">
                <p>
                  <strong className="text-[#111E17] dark:text-[#EEF3EE]">Height:</strong>{' '}
                  <span className="font-mono-data">{detailPlant.heightCm} cm</span>
                </p>
                <p>
                  <strong className="text-[#111E17] dark:text-[#EEF3EE]">Light:</strong>{' '}
                  {detailPlant.sunlightRequirement}
                </p>
                <p>
                  <strong className="text-[#111E17] dark:text-[#EEF3EE]">Next watering:</strong>{' '}
                  <span className="font-mono-data">{detailPlant.nextWatering}</span>
                </p>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">Care Notes</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4C6155] dark:text-[#A3B8AC]">
                {detailPlant.notes || 'No care notes recorded yet.'}
              </p>
            </div>

            <div className="mt-5 border-t border-[#E6ECE6] pt-4 dark:border-[#1E2F26]">
              <p className="text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Recent Watering History
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {detailPlant.wateringHistory.slice(-6).map((d) => (
                  <span
                    key={d}
                    className="font-mono-data rounded-lg border border-[#D4DFD5] bg-[#F7F9F7] px-2.5 py-1 text-xs text-[#314439] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#B9CBC0]"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Plant Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={editingPlant ? 'Edit plant' : 'Add new plant'}
        >
          <form
            onSubmit={handleFormSubmit}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl border border-[#DDE4DC] bg-white p-6 shadow-2xl sm:p-7 dark:border-[#24382D] dark:bg-[#121D17]"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                {editingPlant ? 'Edit Plant Details' : 'Add New Plant'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#54685C] hover:bg-[#EEF3EE] dark:text-[#96ACA0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Plant Nickname *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Sunny Window Pothos"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Botanical Species
                </label>
                <input
                  type="text"
                  value={species}
                  onChange={(e) => setSpecies(e.target.value)}
                  placeholder="e.g., Epipremnum aureum"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Room / Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., East Window"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Sunlight Requirement
                </label>
                <input
                  type="text"
                  value={sunlightRequirement}
                  onChange={(e) => setSunlightRequirement(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Watering Interval (Days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={wateringIntervalDays}
                  onChange={(e) => setWateringIntervalDays(Number(e.target.value))}
                  className="font-mono-data mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Health Status
                </label>
                <select
                  value={healthStatus}
                  onChange={(e) => setHealthStatus(e.target.value as HealthStatus)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                >
                  <option value="Healthy">Thriving</option>
                  <option value="Needs Attention">Needs Attention</option>
                  <option value="Critical">Critical Care</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Health Score (0–100)
                </label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={healthScore}
                  onChange={(e) => setHealthScore(Number(e.target.value))}
                  className="font-mono-data mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Height (cm)
                </label>
                <input
                  type="number"
                  min={5}
                  max={400}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="font-mono-data mt-1.5 h-10 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] px-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                />
              </div>
            </div>

            {/* Visual Selector or Upload */}
            <div>
              <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Plant Image
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 rounded-lg border border-[#CED9CE] px-3 text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#24382D] dark:text-[#CFE3D6]"
                >
                  Upload Photo
                </button>
                <button
                  type="button"
                  onClick={() => setImageUrl(BOTANICAL_IMAGES.monstera)}
                  className="h-9 rounded-lg border border-[#CED9CE] px-3 text-xs text-[#4C6155] hover:bg-[#EEF3EE] dark:border-[#24382D] dark:text-[#96ACA0]"
                >
                  Use Monstera Photo
                </button>
                <select
                  aria-label="Or pick botanical plate"
                  value={specimenKind}
                  onChange={(e) => {
                    setImageUrl('');
                    setSpecimenKind(e.target.value as SvgSpecimenKind);
                  }}
                  className="h-9 rounded-lg border border-[#CED9CE] bg-[#FAFBF9] px-2.5 text-xs text-[#111E17] dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
                >
                  {SPECIMEN_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                Care Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes on soil mix, pot drainage, or growth..."
                className="mt-1.5 w-full rounded-xl border border-[#CED9CE] bg-[#FAFBF9] p-3 text-sm text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="h-10 rounded-xl border border-[#CED9CE] px-4 text-xs font-semibold text-[#4C6155] dark:border-[#24382D] dark:text-[#96ACA0]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#133C2B] px-5 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
              >
                {editingPlant ? 'Save Changes' : 'Add Plant'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
