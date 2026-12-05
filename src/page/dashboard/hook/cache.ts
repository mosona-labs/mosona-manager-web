import type { AlertItemConfigType, AlertsType } from '@/api/alert.ts';
import type { MonitorType, ServerStatusType } from '@/api/monitor.ts';

export type DashboardMonitorCache = {
    hasData: boolean;
    time: Date;
    servers: MonitorType[];
    statuses: Record<number, ServerStatusType>;
    categoryFilter: number | null;
};

export type DashboardUiCache = {
    showAllOverviewCards: boolean;
    scrollTop: number;
    cardHeights: Record<string, number>;
    cardShowMoreOverrides: Record<number, boolean>;
    lastGlobalShowDetails: boolean | null;
};

export type DashboardAlertCache = {
    hasData: boolean;
    alerts: Record<number, AlertsType>;
    teamAlerts: AlertsType;
    itemConfigs: AlertItemConfigType[];
};

export type DashboardCacheEntry = {
    monitor: DashboardMonitorCache;
    ui: DashboardUiCache;
    alert: DashboardAlertCache;
};

let cachedKey: string | null = null;
let cachedEntry: DashboardCacheEntry | null = null;
let activeUserId: number | undefined;
let cacheEpoch = 0;

export const getDashboardCacheEpoch = (): number => cacheEpoch;

const createEmptyEntry = (): DashboardCacheEntry => ({
    monitor: {
        hasData: false,
        time: new Date(),
        servers: [],
        statuses: {},
        categoryFilter: null,
    },
    ui: {
        showAllOverviewCards: false,
        scrollTop: 0,
        cardHeights: {},
        cardShowMoreOverrides: {},
        lastGlobalShowDetails: null,
    },
    alert: {
        hasData: false,
        alerts: {},
        teamAlerts: {},
        itemConfigs: [],
    },
});

const syncActiveUser = (userId: number | undefined) => {
    if (userId === undefined) return;
    if (activeUserId !== undefined && activeUserId !== userId) {
        cachedKey = null;
        cachedEntry = null;
        cacheEpoch++;
    }
    activeUserId = userId;
};

export const getDashboardCacheKey = (
    userId: number | undefined,
    teamId: number | null | undefined,
    mockCount = 0
): string | null => {
    syncActiveUser(userId);
    if (teamId == null) return null;
    const scope = mockCount > 0 ? `mock:${mockCount}` : 'live';
    return `${userId ?? 'anon'}:${teamId}:${scope}`;
};

export const getDashboardCache = (key: string | null): DashboardCacheEntry | undefined => {
    if (!key || cachedKey !== key || !cachedEntry) return undefined;
    return cachedEntry;
};

const getOrCreateEntry = (key: string): DashboardCacheEntry => {
    if (cachedKey !== key || !cachedEntry) {
        cachedKey = key;
        cachedEntry = createEmptyEntry();
    }
    return cachedEntry;
};

export const patchDashboardMonitorCache = (
    key: string | null,
    patch: Partial<DashboardMonitorCache>
) => {
    if (!key) return;
    const entry = getOrCreateEntry(key);
    Object.assign(entry.monitor, patch);
};

export const patchDashboardUiCache = (key: string | null, patch: Partial<DashboardUiCache>) => {
    if (!key) return;
    const entry = getOrCreateEntry(key);
    Object.assign(entry.ui, patch);
};

export const setCachedScrollTop = (key: string | null, scrollTop: number) => {
    if (!key || cachedKey !== key || !cachedEntry) return;
    cachedEntry.ui.scrollTop = scrollTop;
};

export const patchDashboardAlertCache = (
    key: string | null,
    patch: Partial<DashboardAlertCache>
) => {
    if (!key) return;
    const entry = getOrCreateEntry(key);
    Object.assign(entry.alert, patch);
};

export const syncDashboardGlobalShowDetails = (key: string | null, showDetails: boolean) => {
    if (!key) return;
    const entry = getOrCreateEntry(key);
    if (entry.ui.lastGlobalShowDetails !== null && entry.ui.lastGlobalShowDetails !== showDetails) {
        entry.ui.cardShowMoreOverrides = {};
        entry.ui.cardHeights = {};
    }
    entry.ui.lastGlobalShowDetails = showDetails;
};

export const getCachedCardShowMore = (
    key: string | null,
    serverId: number
): boolean | undefined => {
    return getDashboardCache(key)?.ui.cardShowMoreOverrides[serverId];
};

export const setCachedCardShowMore = (key: string | null, serverId: number, showMore: boolean) => {
    if (!key) return;
    const entry = getOrCreateEntry(key);
    entry.ui.cardShowMoreOverrides[serverId] = showMore;
};

export const getCachedCardHeight = (
    key: string | null,
    serverId: number,
    measurementKey: string
): number | undefined => {
    return getDashboardCache(key)?.ui.cardHeights[`${serverId}:${measurementKey}`];
};

export const setCachedCardHeight = (
    key: string | null,
    serverId: number,
    measurementKey: string,
    height: number
) => {
    if (!key) return;
    const entry = getOrCreateEntry(key);
    entry.ui.cardHeights[`${serverId}:${measurementKey}`] = height;
};

export const clearDashboardCache = () => {
    cachedKey = null;
    cachedEntry = null;
    activeUserId = undefined;
    cacheEpoch++;
};
