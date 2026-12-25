import { Menu, Moon, Sun, User } from "lucide-react";
import logoImg from "../assets/logo.png";

interface TopHeaderProps {
  onBrandClick: () => void;
  onToggleSidebar: () => void;
  onToggleMobileMenu: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export function TopHeader({
  onBrandClick,
  onToggleSidebar,
  onToggleMobileMenu,
  darkMode,
  onToggleDarkMode,
}: TopHeaderProps) {
  return (
    <header className="h-[64px] bg-white dark:bg-[#1b1b29] border-b border-[#e7eaed] dark:border-[#2e3148] flex items-center sticky top-0 z-30 shadow-[0_2px_10px_rgba(15,21,49,0.04)] dark:shadow-none transition-colors">
      {/* Brand Wrapper matching Sidebar width on desktop */}
      <div className="lg:w-[255px] h-full px-4 lg:px-5 flex items-center justify-between shrink-0 border-r border-[#e7eaed] dark:border-[#2e3148] bg-white dark:bg-[#1b1b29]">
        <button
          type="button"
          onClick={onBrandClick}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <img
            src={logoImg}
            alt="Logo ISPU Udara Jakarta"
            className="w-8 h-8 rounded-full object-cover shrink-0 shadow-xs"
          />
          <div className="min-w-0 leading-tight">
            <div className="text-[16px] font-bold tracking-tight text-[#001737] dark:text-white leading-none">
              ISPU
            </div>
            <div className="text-[11px] font-normal text-[#76838f] dark:text-slate-400 mt-0.5 whitespace-nowrap">
              Udara Jakarta
            </div>
          </div>
        </button>

        {/* Desktop Sidebar Collapse Toggle */}
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Perkecil atau Perlebar Sidebar"
          className="hidden lg:inline-flex p-1.5 rounded-[3px] text-[#001737] dark:text-slate-200 hover:bg-[#e8eff9] dark:hover:bg-[#2a2d42] transition-colors cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Main Navbar Utility Wrapper */}
      <div className="flex-1 h-full px-4 lg:px-7 flex items-center justify-end gap-4 min-w-0">
        <div className="flex items-center gap-3 lg:gap-4 relative">
          {/* Dark Mode Toggle Button */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={
              darkMode ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"
            }
            title={darkMode ? "Mode Terang" : "Mode Gelap"}
            className="p-2 rounded-[4px] border border-[#e7eaed] dark:border-[#2e3148] bg-[#f8fafd] dark:bg-[#25273a] text-[#001737] dark:text-amber-300 hover:bg-[#e8eff9] dark:hover:bg-[#2e3148] transition-colors cursor-pointer"
          >
            {darkMode ? (
              <Sun className="w-[18px] h-[18px]" />
            ) : (
              <Moon className="w-[18px] h-[18px]" />
            )}
          </button>

          {/* Profile Indicator */}
          <div className="hidden sm:flex items-center gap-1.5 pl-3 border-l border-[#e7eaed] dark:border-[#2e3148] text-[13px] text-[#001737] dark:text-slate-200">
            <User className="w-4 h-4 text-[#76838f] dark:text-slate-400" />
            <span className="font-medium">Kepala DLH</span>
          </div>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Buka Menu Navigasi"
            className="lg:hidden p-1.5 rounded-[3px] text-[#001737] dark:text-slate-200 hover:bg-[#e8eff9] dark:hover:bg-[#2a2d42] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}

export function PageContentHeader({
  dateRangeLabel = "Jan 2024 – Nov 2025",
}: {
  dateRangeLabel?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-bold text-[#001737] dark:text-white leading-snug">
        Dashboard Terpadu Kualitas Udara DKI Jakarta
      </h2>
      <p className="text-xs text-[#76838f] dark:text-slate-400 mt-0.5">
        Klasterisasi wilayah stasiun, pola musim bulanan, dan kondisi harian (
        {dateRangeLabel})
      </p>
    </div>
  );
}
