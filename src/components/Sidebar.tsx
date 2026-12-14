import React from 'react';
import { 
  Home, 
  Video, 
  Trophy, 
  CreditCard, 
  ShieldCheck, 
  User, 
  LogOut, 
  Menu, 
  X,
  Flame,
  Award
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  userRole?: string;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export function Sidebar({ currentTab, onSelectTab, userRole, mobileOpen, setMobileOpen }: SidebarProps) {
  const navItems = [
    { id: 'dashboard', label: 'داشبورد و دروس', icon: Video },
    { id: 'challenges', label: 'چالش‌ها و جدول', icon: Trophy },
    { id: 'subscriptions', label: 'اشتراک‌ها و پلن‌ها', icon: CreditCard },
    ...(userRole === 'owner' ? [{ id: 'admin', label: 'پنل مدیریت مالک', icon: ShieldCheck }] : [])
  ];

  const content = (
    <div className="flex h-full flex-col justify-between bg-neutral-900 border-e border-[#7C3AED]/20 p-4 text-neutral-100">
      <div className="space-y-6">
        <div className="flex items-center gap-3 px-2 py-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-white shadow-lg shadow-[#7C3AED]/30">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-wide text-white">اسکیت‌لاین</h1>
            <p className="text-xs text-[#EC4899] font-medium">آکادمی حرفه‌ای اسکیت</p>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab?.(item.id);
                  setMobileOpen?.(false);
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  active 
                    ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/30' 
                    : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-[#EC4899]' : 'text-neutral-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-[#7C3AED]/10 to-[#EC4899]/10 border border-[#7C3AED]/20 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Flame className="h-5 w-5 text-[#EC4899]" />
          <span className="text-xs font-bold text-white">چالش هفته</span>
        </div>
        <p className="text-xs text-neutral-300 leading-relaxed">
          پرش مانع شهری را کامل کن و ۵۰۰ امتیاز XP ویژه هدیه بگیر!
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:block w-64 min-h-screen sticky top-0 shrink-0">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen?.(false)} />
          <div className="relative w-72 bg-neutral-900 h-full shadow-2xl z-10">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
