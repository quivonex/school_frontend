/**
 * items app (item/): inventory items, monthly stock, usage, waste and the weekly day menu.
 *
 * Notes from items/views.py and models.py:
 * - Stock is kept per item and month ("Jan".."Dec") and year. stock_create ADDS to that month's
 *   quantity (whole numbers only: the view calls int()). item_update with month, year and
 *   quantity SETS the quantity (an adjustment).
 * - item_use and waste_create take quantity + unit ("kg" or "g"; grams are divided by 1000) and
 *   are refused when the month's stock is smaller. The month's quantity is the current balance.
 * - Usage dates are stored as text "DD-MM-YYYY" and times as "hh:mm:ss AM".
 * - There are no categories, units list, suppliers, locations, minimum levels, prices or
 *   allocations in the backend.
 * - DayMenu: one row per weekday (Monday..Saturday) with an English and a Hindi menu text.
 */
import { api } from './client';
import { downloadPdf } from './pdf';
import { listOrEmpty } from './lists';
import type { Filters } from './schools';

export const STOCK_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
export type StockMonth = (typeof STOCK_MONTHS)[number];
export const MENU_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export type MenuDay = (typeof MENU_DAYS)[number];

export interface Item {
  id: number;
  name: string;
  school: number | null;
}

export interface MonthlyStock {
  id: number;
  item: number;
  month: StockMonth;
  year: number | null;
  quantity: number;
  school: number | null;
}

export interface UsageRow {
  item_id: number;
  item_name: string;
  quantity_used: number;
  date: string;
  time: string;
}

export interface MonthlyUsageRow {
  item_id: number;
  item_name: string;
  total_used_kg: number;
}

export interface DayMenu {
  id: number;
  school: number | null;
  day: MenuDay;
  english_menu: string | null;
  hindi_menu: string | null;
}

export const inventoryApi = {
  items: (school: number) => listOrEmpty<Item>('item/items_name_retrieve/', { school_id: school }),
  createItem: (school: number, name: string) => api.post<Item>('item/items_create/', { school, name }),
  renameItem: (id: number, name: string) => api.post('item/item_update/', { id, name }),
  /** Stock rows for a month (ItemMonthlyStock), e.g. {month: 'Nov', year: 2026}. */
  monthlyStock: async (filters: Filters) => (await api.post<MonthlyStock[]>('item/item_monthly_filter/', { filters })).data ?? [],
  /** Adds quantity to the month's stock (creates the row if needed). Whole numbers only. */
  addStock: (item: number, month: StockMonth, year: number, quantity: number) => api.post('item/stock_create/', { id: item, month, year, quantity }),
  /** Sets the month's quantity (stock adjustment). */
  setStock: (item: number, name: string, month: StockMonth, year: number, quantity: number) => api.post('item/item_update/', { id: item, name, month, year, quantity }),
  use: (payload: { id: number; quantity: number; unit: 'kg' | 'g'; used_date: string; used_time: string; month: StockMonth; year: number }) => api.post('item/item_use/', payload),
  waste: (payload: { id: number; quantity: number; unit: 'kg' | 'g'; month: StockMonth; year: number }) => api.post('item/waste_create/', payload),
  todayUsage: () => listOrEmpty<UsageRow>('item/item_used_data/', {}),
  monthUsage: (month: string) => listOrEmpty<MonthlyUsageRow>('item/item_month_used_data/', { month }),
  stockPdf: (month: string) => downloadPdf('item/monthly_stock_pdf/', { month }, { filename: `stock_report_${month}.pdf` }),

  menus: (school: number) => listOrEmpty<DayMenu>('item/Daymenu/retrieve_All/', { school }),
  createMenu: (payload: Omit<DayMenu, 'id'>) => api.post<DayMenu>('item/Daymenu/create/', payload),
  updateMenu: (payload: Partial<DayMenu> & { id: number; school: number }) => api.post<DayMenu>('item/Daymenu/update/', payload),
};

/** "2026-11" to the backend's month code and year. */
export function stockPeriod(month: string): { month: StockMonth; year: number } {
  const [y, m] = month.split('-').map(Number);
  return { month: STOCK_MONTHS[(m || 1) - 1], year: y };
}

/** Today as "DD-MM-YYYY" and the time as "hh:mm:ss AM", the formats item_use stores. */
export function usageStamp(d = new Date()): { used_date: string; used_time: string } {
  const p = (n: number) => String(n).padStart(2, '0');
  const h = d.getHours() % 12 || 12;
  return { used_date: `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`, used_time: `${p(h)}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getHours() < 12 ? 'AM' : 'PM'}` };
}
