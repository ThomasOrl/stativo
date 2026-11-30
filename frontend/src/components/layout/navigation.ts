import { CalendarDays, LayoutDashboard, ListOrdered, Settings, Trophy, Users, type LucideIcon } from 'lucide-react';
import type { Messages } from '@/i18n/en';

export interface NavItem {
  to: string;
  labelKey: keyof Omit<Messages['nav'], 'main'>;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'dashboard', icon: LayoutDashboard },
  { to: '/standings', labelKey: 'standings', icon: ListOrdered },
  { to: '/calendar', labelKey: 'calendar', icon: CalendarDays },
  { to: '/champions-league', labelKey: 'champions', icon: Trophy },
  { to: '/squad', labelKey: 'squad', icon: Users },
  { to: '/settings', labelKey: 'settings', icon: Settings },
];
