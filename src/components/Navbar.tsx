import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Heart,
  Menu,
  Moon,
  Sun,
  User,
  X,
} from 'lucide-react';
import { NavSection, UserProfile } from '../types/plant';

interface NavbarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  profile: UserProfile;
  onOpenProfileModal: () => void;
  onOpenFavorites: () => void;
  dueRemindersCount: number;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'scanner', label: 'Plant Scanner' },
  { id: 'doctor', label: 'Plant Doctor' },
  { id: 'my-plants', label: 'My Plants' },
  { id: 'library', label: 'Plant Library' },
  { id: 'care', label: 'Plant Care' },
  { id: 'dashboard', label: 'Dashboard' },
];

export function Navbar({
  activeSection,
  onNavigate,
  darkMode,
  onToggleDarkMode,
  profile,
  onOpenProfileModal,
  onOpenFavorites,
  dueRemindersCount,
}: NavbarProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSelectSection = (id: NavSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDE4DC] bg-[#F7F8F5]/90 backdrop-blur-md dark:border-[#1B3927] dark:bg-[#06180E]/82">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelectSection('home')}
          className="font-display shrink-0 whitespace-nowrap text-lg font-semibold tracking-tight text-[#133C2B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F7A4C] dark:text-[#ECF5EE]"
        >
          Plant Care AI
        </button>

        {/* Zone 2: Clean single-line typography navigation */}
        <nav className="hidden items-center gap-5 lg:flex xl:gap-6" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                className={`relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F7A4C] ${
                  active
                    ? 'text-[#133C2B] dark:text-[#6EE7B7]'
                    : 'text-[#4C6155] hover:text-[#111E17] dark:text-[#9CB2A5] dark:hover:text-white'
                }`}
              >
                {item.label}
                {item.id === 'care' && dueRemindersCount > 0 && (
                  <span className="font-mono-data ml-1.5 text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                    ({dueRemindersCount})
                  </span>
                )}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#1F7A4C] dark:bg-[#34D399]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Profile Menu + Primary Scan Plant Action */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              aria-label="Open profile and theme menu"
              className="flex h-10 items-center gap-2 rounded-lg border border-[#D4DFD5] bg-white px-3 text-sm font-medium text-[#111E17] transition-colors hover:bg-[#EEF3EE] focus-visible:outline-2 focus-visible:outline-[#1F7A4C] dark:border-[#24382D] dark:bg-[#132019] dark:text-[#EEF3EE] dark:hover:bg-[#1B2C23]"
            >
              <User className="h-4 w-4 text-[#1F7A4C] dark:text-[#34D399]" />
              <span className="hidden max-w-[110px] truncate whitespace-nowrap sm:inline">
                {profile.name.split(' ')[0]}
              </span>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#DDE4DC] bg-white p-2 shadow-xl dark:border-[#1E3F2C] dark:bg-[#092014]/95 dark:backdrop-blur-md">
                <div className="border-b border-[#EEF3EE] px-3 py-2.5 dark:border-[#203228]">
                  <p className="truncate text-sm font-semibold text-[#111E17] dark:text-[#EEF3EE]">
                    {profile.name}
                  </p>
                  <p className="truncate text-xs text-[#54685C] dark:text-[#96ACA0]">
                    {profile.experienceLevel} · {profile.email}
                  </p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onOpenProfileModal();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#111E17] transition-colors hover:bg-[#F2F6F3] dark:text-[#EEF3EE] dark:hover:bg-[#1B2C23]"
                  >
                    <User className="h-4 w-4 text-[#54685C] dark:text-[#96ACA0]" />
                    <span>Profile & Preferences</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onOpenFavorites();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[#111E17] transition-colors hover:bg-[#F2F6F3] dark:text-[#EEF3EE] dark:hover:bg-[#1B2C23]"
                  >
                    <Heart className="h-4 w-4 text-[#54685C] dark:text-[#96ACA0]" />
                    <span>Saved Favorites</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleDarkMode}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-[#111E17] transition-colors hover:bg-[#F2F6F3] dark:text-[#EEF3EE] dark:hover:bg-[#1B2C23]"
                  >
                    <span className="flex items-center gap-2.5">
                      {darkMode ? (
                        <Sun className="h-4 w-4 text-[#FBBF24]" />
                      ) : (
                        <Moon className="h-4 w-4 text-[#54685C]" />
                      )}
                      <span>{darkMode ? 'Light Mode' : 'Dark Green Canopy'}</span>
                    </span>
                    <span className="text-xs font-medium text-[#54685C] dark:text-[#96ACA0]">
                      {darkMode ? 'Dark Green' : 'Light'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleSelectSection('scanner')}
            className="flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#133C2B] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1B513A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F7A4C] dark:bg-[#1F7A4C] dark:hover:bg-[#25915B]"
          >
            <Camera className="h-4 w-4" />
            <span>Scan Plant</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4DFD5] bg-white text-[#111E17] lg:hidden dark:border-[#24382D] dark:bg-[#132019] dark:text-[#EEF3EE]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          className="border-t border-[#DDE4DC] bg-[#F7F8F5] px-4 py-3 lg:hidden dark:border-[#1B3927] dark:bg-[#06180E]/95"
          aria-label="Mobile navigation"
        >
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#133C2B] text-white dark:bg-[#1F7A4C]'
                      : 'text-[#314439] hover:bg-[#E7EEE8] dark:text-[#B9CBC0] dark:hover:bg-[#15231C]'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.id === 'care' && dueRemindersCount > 0 && (
                    <span className="font-mono-data text-xs">{dueRemindersCount}</span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
