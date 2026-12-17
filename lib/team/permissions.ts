// What staff can do. Pure (no imports) so it runs under node --test and in client components.

export const PERMISSION_GROUPS = [
  {
    name: "Orders",
    items: [
      { id: "orders.view", label: "See orders and notifications" },
      { id: "orders.take", label: "Take orders at a table" },
      { id: "orders.status", label: "Accept, cook, ready and serve orders" },
      { id: "orders.cancel", label: "Cancel orders" },
    ],
  },
  { name: "Bills", items: [{ id: "bills.pay", label: "Make bills, add deals and take payment" }] },
  {
    name: "Floor plan",
    items: [
      { id: "floor.view", label: "See the floor plan and activity" },
      { id: "floor.seat", label: "Seat guests and clear tables" },
      { id: "floor.layout", label: "Add, move and edit tables" },
    ],
  },
  {
    name: "Bookings",
    items: [
      { id: "bookings.view", label: "See bookings" },
      { id: "bookings.manage", label: "Confirm, change and cancel bookings" },
    ],
  },
  {
    name: "Kitchen",
    items: [
      { id: "kitchen.view", label: "See the kitchen board" },
      { id: "kitchen.pause", label: "Pause and resume online orders" },
    ],
  },
  {
    name: "Menu",
    items: [
      { id: "menu.availability", label: "Mark dishes sold out" },
      { id: "menu.manage", label: "Edit dishes, options and categories" },
    ],
  },
  { name: "Growth", items: [{ id: "deals.manage", label: "Manage deals, combos and the club" }] },
  { name: "Customers", items: [{ id: "customers.view", label: "See customers and reviews" }] },
  { name: "Analytics", items: [{ id: "analytics.view", label: "See analytics and revenue" }] },
  {
    name: "Settings",
    items: [
      { id: "settings.manage", label: "Change restaurant settings" },
      { id: "team.manage", label: "Invite and manage staff" },
    ],
  },
] as const;

export type Permission = (typeof PERMISSION_GROUPS)[number]["items"][number]["id"];
export const PERMISSIONS: Permission[] = PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i.id));

export type BuiltInRole = "admin" | "manager" | "floor" | "reception" | "kitchen";
export const BUILT_IN_KEYS: BuiltInRole[] = ["admin", "manager", "floor", "reception", "kitchen"];

const only = (...ids: Permission[]) => PERMISSIONS.filter((p) => ids.includes(p));

export const BUILT_IN_ROLES: Record<BuiltInRole, { name: string; blurb: string; permissions: Permission[] }> = {
  admin: { name: "Admin", blurb: "Everything, including the team. Plan and payments stay with the owner.", permissions: PERMISSIONS },
  manager: { name: "Manager", blurb: "Runs the restaurant: everything except the team.", permissions: PERMISSIONS.filter((p) => p !== "team.manage") },
  floor: {
    name: "Floor staff",
    blurb: "Seats guests, takes orders and takes payment. Can't change the layout.",
    permissions: only("orders.view", "orders.take", "orders.status", "bills.pay", "floor.view", "floor.seat", "bookings.view", "kitchen.view"),
  },
  reception: {
    name: "Receptionist",
    blurb: "Handles bookings and seats guests.",
    permissions: only("orders.view", "floor.view", "floor.seat", "bookings.view", "bookings.manage"),
  },
  kitchen: {
    name: "Kitchen",
    blurb: "Works the kitchen board and marks dishes sold out.",
    permissions: only("orders.view", "orders.status", "kitchen.view", "kitchen.pause", "menu.availability"),
  },
};

export const FREE_STAFF_LIMIT = 2;

export const isBuiltIn = (role: string): role is BuiltInRole => (BUILT_IN_KEYS as string[]).includes(role);

/** Only known permission ids, once each, in checklist order. */
export function cleanPermissions(input: unknown): Permission[] {
  if (!Array.isArray(input)) return [];
  return PERMISSIONS.filter((p) => input.includes(p));
}

/** A custom role works on Pro; on Free its members get the built-in role it was copied from. */
export function effectivePermissions(m: { role: string; custom: { permissions: string[]; basedOn: string } | null }, pro: boolean): Permission[] {
  if (m.role === "custom" && m.custom) {
    if (pro) return cleanPermissions(m.custom.permissions);
    return isBuiltIn(m.custom.basedOn) ? BUILT_IN_ROLES[m.custom.basedOn].permissions : [];
  }
  return isBuiltIn(m.role) ? BUILT_IN_ROLES[m.role].permissions : [];
}

/** Ids that keep access. On Free only the first FREE_STAFF_LIMIT (joined first, then invited first). */
export function withinStaffLimit<T extends { id: string; joinedAt: Date | null; invitedAt: Date }>(members: T[], pro: boolean): Set<string> {
  if (pro) return new Set(members.map((m) => m.id));
  const order = [...members].sort((a, b) => {
    if (a.joinedAt && b.joinedAt) return a.joinedAt.getTime() - b.joinedAt.getTime();
    if (a.joinedAt || b.joinedAt) return a.joinedAt ? -1 : 1;
    return a.invitedAt.getTime() - b.invitedAt.getTime();
  });
  return new Set(order.slice(0, FREE_STAFF_LIMIT).map((m) => m.id));
}

/** Dashboard path (after /[restaurantId]/) a person opens by default; "none" when they can see nothing. */
export function firstAllowedPath(perms: readonly Permission[]): string {
  if (perms.includes("analytics.view")) return "";
  const order: [string, Permission][] = [
    ["table-status", "floor.view"],
    ["kitchen", "kitchen.view"],
    ["bookings", "bookings.view"],
    ["orders", "orders.view"],
  ];
  return order.find(([, p]) => perms.includes(p))?.[0] ?? "none";
}

/** Sidebar href (after /[restaurantId]/) → what opening it needs. */
export const PAGE_PERMISSION: Record<string, Permission | "owner"> = {
  "": "analytics.view",
  analytics: "analytics.view",
  customers: "customers.view",
  reviews: "customers.view",
  chats: "customers.view",
  orders: "orders.view",
  notifications: "orders.view",
  messages: "orders.view",
  bookings: "bookings.view",
  "table-status": "floor.view",
  kitchen: "kitchen.view",
  waiter: "orders.take",
  pos: "orders.take",
  deals: "deals.manage",
  club: "deals.manage",
  categories: "menu.manage",
  menues: "menu.manage",
  create_menu: "menu.manage",
  profile: "settings.manage",
  settings: "settings.manage",
  "settings/hours": "settings.manage",
  "settings/emails": "settings.manage",
  "settings/appearance": "settings.manage",
  "settings/alerts": "settings.manage",
  "settings/assistant": "settings.manage",
  "settings/team": "team.manage",
  "settings/plan": "owner",
  "settings/payments": "owner",
};

export function canOpen(perms: readonly Permission[], owner: boolean, href: string): boolean {
  const need = PAGE_PERMISSION[href];
  if (need === undefined) return owner;
  return need === "owner" ? owner : owner || perms.includes(need);
}

export type Access = {
  kind: "owner" | "staff";
  userId: string;
  memberId: string | null;
  /** Shown in the navbar and on activity-log lines. */
  name: string;
  role: string;
  roleName: string;
  permissions: Permission[];
};

type MemberFacts = {
  id: string;
  name: string | null;
  email: string;
  role: string;
  status: string;
  custom: { name: string; permissions: string[]; basedOn: string } | null;
};

/** Who this signed-in user is in one restaurant, or null when they have no access. */
export function resolveAccess(input: { userId: string; ownerId: string; pro: boolean; member: MemberFacts | null; keeps: boolean }): Access | null {
  const { userId, ownerId, pro, member, keeps } = input;
  if (userId === ownerId) return { kind: "owner", userId, memberId: null, name: "Owner", role: "owner", roleName: "Owner", permissions: PERMISSIONS };
  if (!member || member.status !== "ACTIVE" || !keeps) return null;
  const custom = member.role === "custom" && pro ? member.custom : null;
  const base = member.role === "custom" ? member.custom?.basedOn ?? "" : member.role;
  return {
    kind: "staff",
    userId,
    memberId: member.id,
    name: member.name?.trim() || member.email.split("@")[0],
    role: member.role,
    roleName: custom?.name ?? (isBuiltIn(base) ? BUILT_IN_ROLES[base].name : "No role"),
    permissions: effectivePermissions(member, pro),
  };
}

export type SearchSection = "orders" | "bookings" | "menus" | "categories";

/** ⌘K result groups this person may see. Dishes show for sold-out toggling as well as editing. */
export function searchSections(perms: readonly Permission[]): SearchSection[] {
  const on: Record<SearchSection, boolean> = {
    orders: perms.includes("orders.view"),
    bookings: perms.includes("bookings.view"),
    menus: perms.includes("menu.manage") || perms.includes("menu.availability"),
    categories: perms.includes("menu.manage"),
  };
  return (Object.keys(on) as SearchSection[]).filter((k) => on[k]);
}
