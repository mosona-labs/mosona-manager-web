import React, {
    createContext,
    type Dispatch,
    type SetStateAction,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react';

import {
    getDashboardCache,
    getDashboardCacheEpoch,
    getDashboardCacheKey,
    patchDashboardAlertCache,
} from './cache.ts';

import { useUser } from '@/context/useUser.tsx';
import { ToastError } from '@/utils/toast.ts';
import ApiAlert, { type AlertItemConfigType, type AlertsType } from '@/api/alert.ts';

interface AlertContextValue {
    alerts: Record<number, AlertsType>;
    teamAlerts: AlertsType;
    itemConfigs: AlertItemConfigType[];
    loading: boolean;
    refresh: () => Promise<void>;
    setAlerts: Dispatch<SetStateAction<Record<number, AlertsType>>>;
    setTeamAlerts: Dispatch<SetStateAction<AlertsType>>;
    setItemConfigs: Dispatch<SetStateAction<AlertItemConfigType[]>>;
}

const AlertContext = createContext<AlertContextValue | undefined>(undefined);

export const AlertProvider: React.FC<React.PropsWithChildren<{ cacheKey?: string | null }>> = ({
    children,
    cacheKey: providedCacheKey,
}) => {
    const { user, team } = useUser();
    const cacheKey =
        providedCacheKey !== undefined
            ? providedCacheKey
            : getDashboardCacheKey(user?.id, team?.id);
    const initialAlertCache = getDashboardCache(cacheKey)?.alert;

    const [alerts, setAlertsState] = useState<Record<number, AlertsType>>(
        () => initialAlertCache?.alerts ?? {}
    );
    const [teamAlerts, setTeamAlertsState] = useState<AlertsType>(
        () => initialAlertCache?.teamAlerts ?? {}
    );
    const [itemConfigs, setItemConfigsState] = useState<AlertItemConfigType[]>(
        () => initialAlertCache?.itemConfigs ?? []
    );
    const [loading, setLoading] = useState<boolean>(false);

    const cacheKeyRef = useRef<string | null>(cacheKey);
    const prevCacheKeyRef = useRef<string | null>(cacheKey);
    const isMountedRef = useRef(false);
    const requestIdRef = useRef(0);
    const abortControllerRef = useRef<AbortController | null>(null);

    const cancelPendingFetch = useCallback(() => {
        requestIdRef.current++;
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
    }, []);

    const setAlerts = useCallback<Dispatch<SetStateAction<Record<number, AlertsType>>>>((next) => {
        setAlertsState((prev) => {
            const resolved = typeof next === 'function' ? next(prev) : next;
            if (isMountedRef.current) {
                patchDashboardAlertCache(cacheKeyRef.current, { alerts: resolved });
            }
            return resolved;
        });
    }, []);

    const setTeamAlerts = useCallback<Dispatch<SetStateAction<AlertsType>>>((next) => {
        setTeamAlertsState((prev) => {
            const resolved = typeof next === 'function' ? next(prev) : next;
            if (isMountedRef.current) {
                patchDashboardAlertCache(cacheKeyRef.current, { teamAlerts: resolved });
            }
            return resolved;
        });
    }, []);

    const setItemConfigs = useCallback<Dispatch<SetStateAction<AlertItemConfigType[]>>>((next) => {
        setItemConfigsState((prev) => {
            const resolved = typeof next === 'function' ? next(prev) : next;
            if (isMountedRef.current) {
                patchDashboardAlertCache(cacheKeyRef.current, { itemConfigs: resolved });
            }
            return resolved;
        });
    }, []);

    const fetchAlerts = useCallback(
        async (targetCacheKey: string | null, silent: boolean) => {
            cancelPendingFetch();
            if (!isMountedRef.current) return;

            const requestId = ++requestIdRef.current;
            const startEpoch = getDashboardCacheEpoch();
            const controller = new AbortController();
            abortControllerRef.current = controller;

            const isActiveRequest = () =>
                isMountedRef.current &&
                !controller.signal.aborted &&
                requestIdRef.current === requestId &&
                cacheKeyRef.current === targetCacheKey &&
                getDashboardCacheEpoch() === startEpoch;

            if (!silent) {
                setLoading(true);
            }
            try {
                const res = await ApiAlert.list(controller.signal);
                if (!isActiveRequest() || !res?.data) return;
                const nextAlerts = res.data.alerts;
                const nextTeamAlerts = res.data.team_alerts;
                const nextItemConfigs = res.data.item_configs || [];
                setAlertsState(nextAlerts);
                setTeamAlertsState(nextTeamAlerts);
                setItemConfigsState(nextItemConfigs);
                patchDashboardAlertCache(targetCacheKey, {
                    hasData: true,
                    alerts: nextAlerts,
                    teamAlerts: nextTeamAlerts,
                    itemConfigs: nextItemConfigs,
                });
            } catch (err) {
                if (isActiveRequest()) {
                    ToastError(err);
                }
            } finally {
                if (abortControllerRef.current === controller) {
                    abortControllerRef.current = null;
                }
                if (!silent && isActiveRequest()) {
                    setLoading(false);
                }
            }
        },
        [cancelPendingFetch]
    );

    const refresh = useCallback(async () => {
        await fetchAlerts(cacheKeyRef.current, false);
    }, [fetchAlerts]);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            cancelPendingFetch();
        };
    }, [cancelPendingFetch]);

    useEffect(() => {
        cacheKeyRef.current = cacheKey;
        const cached = getDashboardCache(cacheKey)?.alert;

        if (prevCacheKeyRef.current !== cacheKey) {
            prevCacheKeyRef.current = cacheKey;
            setAlertsState(cached?.alerts ?? {});
            setTeamAlertsState(cached?.teamAlerts ?? {});
            setItemConfigsState(cached?.itemConfigs ?? []);
        }

        void fetchAlerts(cacheKey, Boolean(cached?.hasData));
        return cancelPendingFetch;
    }, [cacheKey, fetchAlerts, cancelPendingFetch]);

    const value: AlertContextValue = {
        alerts,
        teamAlerts,
        itemConfigs,
        loading,
        refresh,
        setAlerts,
        setTeamAlerts,
        setItemConfigs,
    };

    return <AlertContext.Provider value={value}>{children}</AlertContext.Provider>;
};

export function useAlert(): AlertContextValue {
    const ctx = useContext(AlertContext);
    if (!ctx) {
        throw new Error('useAlert must be used within an AlertProvider');
    }
    return ctx;
}
