import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, Volume2, VolumeX, X } from 'lucide-react';
import { BRAND_IDENTITY } from '../assets/brandAssets';
import { isSoundEnabled, playUiOpen, playUiTick, subscribeSound, toggleSound } from '../utils/uiSound';

export type NavSectionId = 'showcase' | 'menu-browser' | 'print-menus';

export interface NavbarProps {
  onNavigate: (id: string) => void;
  activeSection?: NavSectionId;
  activeMenuTab?: 'drink' | 'food';
  introRevealed?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigate,
  activeSection = 'showcase',
  activeMenuTab = 'drink',
  introRevealed = true,
}) => {
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => subscribeSound(setSoundOn), []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleNavClick = (target: string) => {
    playUiTick();
    setMobileMenuOpen(false);
    onNavigate(target);
  };

  const overHero = activeSection === 'showcase';

  const navItems: Array<{ key: string; target: string; label: string; active: boolean }> = [
    { key: 'featured', target: 'showcase', label: 'Featured', active: activeSection === 'showcase' },
    {
      key: 'drinks',
      target: 'drink-menu',
      label: 'Drinks',
      active: activeSection === 'menu-browser' && activeMenuTab === 'drink',
    },
    {
      key: 'food',
      target: 'food-menu',
      label: 'Food',
      active: activeSection === 'menu-browser' && activeMenuTab === 'food',
    },
    {
      key: 'print',
      target: 'print-menus',
      label: 'Print Menus',
      active: activeSection === 'print-menus',
    },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 border-b transition-[opacity,transform,background-color,border-color,color] duration-500 ease-out ${
        overHero
          ? 'border-[#F7F2EA]/12 bg-[#120C08]/50 text-[#F7F2EA]'
          : 'border-[#24160F]/10 bg-[#FBF7F0]/96 text-[#24160F]'
      } ${
        introRevealed ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-3 pointer-events-none'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-6 px-5 sm:px-10 lg:px-12">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('showcase')}
          className={`bb-press flex items-center gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 ${
            overHero ? 'focus-visible:outline-[#FAF6EF]' : 'focus-visible:outline-[#24160F]'
          }`}
        >
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-300 ${
              overHero ? 'bg-[#FAF6EF] text-[#17100B]' : 'bg-[#24160F] text-[#FBF7F0]'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M7 5v2M10 4v3M13 5v2M16 4v3" />
              <path d="M6 10h11v2a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-2Z" />
              <path d="M8 17l-1.5 3M15 17l1.5 3" />
            </svg>
          </span>
          <span
            className={`font-editorial text-xl sm:text-[1.4rem] font-semibold tracking-tight lowercase leading-none transition-colors duration-300 ${
              overHero ? 'text-[#FAF6EF]' : 'text-[#24160F]'
            }`}
          >
            {BRAND_IDENTITY.name}
          </span>
        </button>

        {/* Zone 2: Plain, Instant Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8 text-[13px] font-medium">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-current={item.active ? 'page' : undefined}
              onClick={() => handleNavClick(item.target)}
              className={`bb-press relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 ${
                overHero
                  ? item.active
                    ? 'text-[#FAF6EF] focus-visible:outline-[#FAF6EF]'
                    : 'text-[#E6DACB]/72 hover:text-[#FAF6EF] focus-visible:outline-[#FAF6EF]'
                  : item.active
                    ? 'text-[#24160F] focus-visible:outline-[#24160F]'
                    : 'text-[#24160F]/60 hover:text-[#24160F] focus-visible:outline-[#24160F]'
              }`}
            >
              <span>{item.label}</span>
              {item.active && (
                <motion.span
                  layoutId="navbar-active-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className={`absolute bottom-0 left-0 right-0 h-[1.5px] ${
                    overHero ? 'bg-[#E0B98C]' : 'bg-[#8B4D24]'
                  }`}
                />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Sound Toggle + Mobile Menu Button */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => toggleSound()}
            aria-pressed={soundOn}
            aria-label={soundOn ? 'Mute subtle interface sounds' : 'Enable subtle interface sounds'}
            title={soundOn ? 'Sound on' : 'Sound off'}
            className={`bb-press flex h-9 w-9 items-center justify-center rounded-[2px] border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              overHero
                ? soundOn
                  ? 'border-[#E0B98C]/65 bg-[#E0B98C]/18 text-[#E0B98C] focus-visible:outline-[#FAF6EF]'
                  : 'border-[#F7F2EA]/22 bg-transparent text-[#E6DACB]/78 hover:border-[#F7F2EA]/50 hover:text-[#FAF6EF] focus-visible:outline-[#FAF6EF]'
                : soundOn
                  ? 'border-[#8B4D24]/45 bg-[#EFE8DC] text-[#8B4D24] focus-visible:outline-[#24160F]'
                  : 'border-[#24160F]/14 bg-transparent text-[#24160F]/65 hover:border-[#24160F]/35 hover:text-[#24160F] focus-visible:outline-[#24160F]'
            }`}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('menu-browser')}
            className={`bb-press hidden sm:inline-flex h-9 items-center rounded-[2px] px-4 text-xs font-medium tracking-[0.04em] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              overHero
                ? 'bg-[#FAF6EF] text-[#17100B] hover:bg-[#E7D5BD] focus-visible:outline-[#FAF6EF]'
                : 'bg-[#24160F] text-[#FBF7F0] hover:bg-[#3A2419] focus-visible:outline-[#24160F]'
            }`}
          >
            Browse Menu
          </button>

          <button
            type="button"
            onClick={() => {
              playUiOpen();
              setMobileMenuOpen((prev) => !prev);
            }}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`bb-press flex md:hidden h-9 w-9 items-center justify-center rounded-[2px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
              overHero
                ? 'bg-[#FAF6EF] text-[#17100B] focus-visible:outline-[#FAF6EF]'
                : 'bg-[#24160F] text-[#FBF7F0] focus-visible:outline-[#24160F]'
            }`}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Simple Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            id="mobile-nav-drawer"
            aria-label="Mobile menu navigation"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden border-t border-[#24160F]/10 bg-[#FBF7F0] text-[#24160F] px-6 py-4 shadow-[0_18px_40px_rgba(36,22,15,0.14)]"
          >
            <div className="divide-y divide-[#24160F]/10">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.target)}
                  className={`bb-press flex min-h-[48px] w-full items-center justify-between py-3 text-left cursor-pointer ${
                    item.active ? 'text-[#8B4D24] font-semibold' : 'text-[#24160F]'
                  }`}
                >
                  <span className="font-editorial text-2xl font-medium">{item.label}</span>
                  <ArrowUpRight className="h-4 w-4 opacity-55" />
                </button>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
