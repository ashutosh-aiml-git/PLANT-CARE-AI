import { useMemo, useState } from 'react';
import {
  Droplets,
  Heart,
  Plus,
  Search,
  ShieldAlert,
  Sun,
  Thermometer,
  X,
} from 'lucide-react';
import { PLANT_LIBRARY_DATA } from '../data/botanicalData';
import { CareDifficulty, LibraryPlant, PlantCategory } from '../types/plant';
import { PlantVisual } from './BotanicalPrimitives';

const CATEGORIES: ('All' | PlantCategory)[] = [
  'All',
  'Tropical',
  'Foliage & Fern',
  'Succulent & Arid',
  'Low Light',
];

interface PlantLibrarySectionProps {
  favoriteSpeciesIds: string[];
  onToggleFavoriteSpecies: (id: string) => void;
  onAddPlantFromLibrary: (plant: LibraryPlant) => void;
}

export function PlantLibrarySection({
  favoriteSpeciesIds,
  onToggleFavoriteSpecies,
  onAddPlantFromLibrary,
}: PlantLibrarySectionProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | PlantCategory>('All');
  const [difficulty, setDifficulty] = useState<'All' | CareDifficulty>('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [selectedPlant, setSelectedPlant] = useState<LibraryPlant | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PLANT_LIBRARY_DATA.filter((item) => {
      const matchesSearch =
        !q ||
        item.commonName.toLowerCase().includes(q) ||
        item.scientificName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchesCat = category === 'All' || item.category === category;
      const matchesDiff = difficulty === 'All' || item.difficulty === difficulty;
      const matchesFav = !onlyFavorites || favoriteSpeciesIds.includes(item.id);
      return matchesSearch && matchesCat && matchesDiff && matchesFav;
    });
  }, [search, category, difficulty, onlyFavorites, favoriteSpeciesIds]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1F7A4C] dark:text-[#4ADE80]">
            Curated Botanical Index · Care Baselines
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#111E17] sm:text-4xl dark:text-[#EEF3EE]">
            Plant Identification Library
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4C6155] dark:text-[#A3B8AC]">
            Explore verified sunlight, watering, and soil baselines across indoor species and add plants directly to your home dashboard.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOnlyFavorites((prev) => !prev)}
          className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors ${
            onlyFavorites
              ? 'border-[#133C2B] bg-[#133C2B] text-white dark:border-[#1F7A4C] dark:bg-[#1F7A4C]'
              : 'border-[#CED9CE] bg-white text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#24382D] dark:bg-[#121D17] dark:text-[#CFE3D6]'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
          <span>Saved ({favoriteSpeciesIds.length})</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-[#DDE4DC] bg-white p-4 lg:flex-row lg:items-center lg:justify-between dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
        <div className="relative flex-1 lg:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6A7F72]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search common or scientific name..."
            className="h-10 w-full rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] pr-4 pl-10 text-sm text-[#111E17] placeholder:text-[#788D80] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl bg-[#F2F6F3] p-1 dark:bg-[#16241D]">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === cat
                    ? 'bg-white text-[#111E17] shadow-sm dark:bg-[#1F7A4C] dark:text-white'
                    : 'text-[#4C6155] hover:text-[#111E17] dark:text-[#96ACA0] dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as 'All' | CareDifficulty)}
            className="h-9 rounded-xl border border-[#D4DFD5] bg-[#FAFBF9] px-3 text-xs font-medium text-[#111E17] focus:border-[#1F7A4C] focus:outline-none dark:border-[#24382D] dark:bg-[#16241D] dark:text-[#EEF3EE]"
          >
            <option value="All">All Difficulties</option>
            <option value="Beginner">Beginner</option>
            <option value="Moderate">Moderate</option>
            <option value="Collector">Collector</option>
          </select>
        </div>
      </div>

      {/* Library Grid */}
      {filtered.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-[#DDE4DC] bg-white p-12 text-center dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md">
          <p className="font-display text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
            No matching plant species found
          </p>
          <p className="mt-2 text-sm text-[#54685C] dark:text-[#96ACA0]">
            Try clearing your search or switching botanical categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setDifficulty('All');
              setOnlyFavorites(false);
            }}
            className="mt-5 inline-flex h-10 items-center rounded-xl bg-[#133C2B] px-5 text-xs font-semibold text-white dark:bg-[#1F7A4C]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((plant) => {
            const isFav = favoriteSpeciesIds.includes(plant.id);
            return (
              <article
                key={plant.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#DDE4DC] bg-white transition-colors hover:border-[#9EB5A3] dark:border-[#1E3F2C] dark:bg-[#091F13]/78 dark:backdrop-blur-md dark:hover:border-[#324E3E]"
              >
                <div className="relative h-52 w-full overflow-hidden border-b border-[#E6ECE6] dark:border-[#1E2F26]">
                  <PlantVisual
                    imageUrl={plant.imageUrl}
                    specimenKind={plant.specimenKind}
                    alt={`${plant.commonName} (${plant.scientificName})`}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteSpecies(plant.id)}
                    aria-label={isFav ? 'Remove from saved plants' : 'Save plant to favorites'}
                    className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 bg-white/90 text-[#133C2B] backdrop-blur-sm transition-colors hover:bg-white dark:border-white/10 dark:bg-[#121D17]/90 dark:text-[#EEF3EE]"
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-[#DC2626] text-[#DC2626]' : ''}`} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#54685C] dark:text-[#96ACA0]">
                      <span>{plant.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{plant.difficulty}</span>
                    </div>
                    <h2 className="font-display mt-1.5 text-xl font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                      {plant.commonName}
                    </h2>
                    <p className="text-xs italic text-[#54685C] dark:text-[#96ACA0]">
                      {plant.scientificName}
                    </p>

                    <div className="mt-4 space-y-1.5 border-t border-[#EEF3EE] pt-3 text-xs text-[#465A4E] dark:border-[#1E2F26] dark:text-[#A3B8AC]">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Sun className="h-3.5 w-3.5 text-[#D97706]" />
                          Sunlight
                        </span>
                        <span className="font-medium text-[#111E17] dark:text-[#EEF3EE]">
                          {plant.sunlight}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Droplets className="h-3.5 w-3.5 text-[#1F7A4C] dark:text-[#4ADE80]" />
                          Watering
                        </span>
                        <span className="font-mono-data font-medium text-[#111E17] dark:text-[#EEF3EE]">
                          {plant.wateringFrequency}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPlant(plant)}
                      className="h-10 flex-1 rounded-xl border border-[#CED9CE] text-xs font-semibold text-[#133C2B] hover:bg-[#EEF3EE] dark:border-[#273B30] dark:text-[#CFE3D6] dark:hover:bg-[#1A2B22]"
                    >
                      Care Guide
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddPlantFromLibrary(plant)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#133C2B] px-3.5 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Plant Details Modal */}
      {selectedPlant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedPlant.commonName} care guide`}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#DDE4DC] bg-white shadow-2xl dark:border-[#24382D] dark:bg-[#121D17]">
            <div className="relative h-60 w-full overflow-hidden border-b border-[#E6ECE6] dark:border-[#1E2F26]">
              <PlantVisual
                imageUrl={selectedPlant.imageUrl}
                specimenKind={selectedPlant.specimenKind}
                alt={selectedPlant.commonName}
                className="h-full w-full"
              />
              <button
                type="button"
                onClick={() => setSelectedPlant(null)}
                aria-label="Close modal"
                className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-xl bg-black/60 text-white hover:bg-black/80"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#54685C] dark:text-[#96ACA0]">
                    <span>{selectedPlant.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedPlant.difficulty} Care</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedPlant.petFriendly ? 'Pet Safe' : 'Keep Away from Pets'}</span>
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-semibold text-[#111E17] sm:text-3xl dark:text-[#EEF3EE]">
                    {selectedPlant.commonName}
                  </h2>
                  <p className="text-sm italic text-[#54685C] dark:text-[#96ACA0]">
                    {selectedPlant.scientificName}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#3F5347] dark:text-[#B9CBC0]">
                {selectedPlant.overview}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#E6ECE6] p-3 dark:border-[#213329]">
                  <p className="text-[11px] text-[#54685C] dark:text-[#96ACA0]">Watering</p>
                  <p className="font-mono-data mt-1 text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    {selectedPlant.wateringFrequency}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6ECE6] p-3 dark:border-[#213329]">
                  <p className="text-[11px] text-[#54685C] dark:text-[#96ACA0]">Sunlight</p>
                  <p className="mt-1 text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    {selectedPlant.sunlight}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6ECE6] p-3 dark:border-[#213329]">
                  <p className="text-[11px] text-[#54685C] dark:text-[#96ACA0]">Humidity</p>
                  <p className="font-mono-data mt-1 text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    {selectedPlant.humidity}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6ECE6] p-3 dark:border-[#213329]">
                  <p className="text-[11px] text-[#54685C] dark:text-[#96ACA0]">Temperature</p>
                  <p className="font-mono-data mt-1 flex items-center gap-1 text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    <Thermometer className="h-3.5 w-3.5 text-[#1F7A4C]" />
                    {selectedPlant.temperature}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-[#E6ECE6] bg-[#FAFBF9] p-4 dark:border-[#213329] dark:bg-[#16231C]">
                <p className="text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  Ideal Soil Mix
                </p>
                <p className="mt-1 text-xs text-[#4C6155] dark:text-[#A3B8AC]">
                  {selectedPlant.soilMix}
                </p>
                <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#D97706]" />
                  Watch Out For
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-[#4C6155] dark:text-[#A3B8AC]">
                  {selectedPlant.commonIssues.map((issue) => (
                    <li key={issue}>· {issue}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedPlant(null)}
                  className="h-10 rounded-xl border border-[#CED9CE] px-4 text-xs font-semibold text-[#4C6155] hover:bg-[#EEF3EE] dark:border-[#24382D] dark:text-[#96ACA0]"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAddPlantFromLibrary(selectedPlant);
                    setSelectedPlant(null);
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#133C2B] px-5 text-xs font-semibold text-white hover:bg-[#1A4E38] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add to My Plants</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
