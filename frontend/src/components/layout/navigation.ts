import { BarChart3, CalendarDays, History, LayoutDashboard, Settings, Users, type LucideIcon } from 'lucide-react';
import type { Messages } from '@/i18n/en';

export interface NavItem {
  to: string;
  labelKey: keyof Omit<Messages['nav'], 'main'>;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'dashboard', icon: LayoutDashboard },
  { to: '/season', labelKey: 'season', icon: History },
  { to: '/calendar', labelKey: 'calendar', icon: CalendarDays },
  { to: '/statistics', labelKey: 'statistics', icon: BarChart3 },
  { to: '/squad', labelKey: 'squad', icon: Users },
  { to: '/settings', labelKey: 'settings', icon: Settings },
];
