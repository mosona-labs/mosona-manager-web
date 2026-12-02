import type { TeamType } from '@/api/team';

import {
    Activity,
    Ban,
    CalendarClock,
    Eye,
    Globe,
    KeyRound,
    PenLine,
    Pencil,
    ShieldCheck,
    Users,
} from 'lucide-react';
import { type ReactNode, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';

import { type APIKey, type APIKeyScope } from '@/api/api-keys';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export type KeyStatus = 'active' | 'expired' | 'revoked';

const SOON_MS = 7 * 24 * 60 * 60 * 1000;

const relativeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 24 * 3600],
    ['month', 30 * 24 * 3600],
    ['day', 24 * 3600],
    ['hour', 3600],
    ['minute', 60],
];

export function keyStatus(key: APIKey): KeyStatus {
    if (key.revoked_at) return 'revoked';
    if (key.expires_at && new Date(key.expires_at).getTime() <= Date.now()) return 'expired';
    return 'active';
}

export function isWriteScope(scope: APIKeyScope) {
    return !scope.endsWith(':read');
}

export function scopeLabelKey(scope: APIKeyScope) {
    return `scopes.${scope.replace(':', '_')}`;
}

function relativeTime(value: string, language: string) {
    const diff = (new Date(value).getTime() - Date.now()) / 1000;
    const format = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
    for (const [unit, seconds] of relativeUnits) {
        if (Math.abs(diff) >= seconds) return format.format(Math.round(diff / seconds), unit);
    }
    return format.format(0, 'second');
}

const statusStyles: Record<KeyStatus, { badge: string; dot: string; tile: string }> = {
    active: {
        badge: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
        dot: 'bg-emerald-500',
        tile: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    expired: {
        badge: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
        dot: 'bg-amber-500',
        tile: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    },
    revoked: {
        badge: 'border-border bg-muted text-muted-foreground',
        dot: 'bg-muted-foreground/60',
        tile: 'bg-muted text-muted-foreground',
    },
};

export function StatusBadge({ status }: { status: KeyStatus }) {
    const { t } = useTranslation('translation', { keyPrefix: 'pages.apiKeys' });
    const style = statusStyles[status];
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium transition-colors duration-500',
                style.badge
            )}
        >
            <span className="relative flex size-1.5">
                {status === 'active' && (
                    <span
                        className={cn(
                            'absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none',
                            style.dot
                        )}
                    />
                )}
                <span className={cn('relative inline-flex size-1.5 rounded-full', style.dot)} />
            </span>
            {t(status)}
        </span>
    );
}

function Meta({
    icon,
    label,
    children,
    title,
    tone,
}: {
    icon: ReactNode;
    label: string;
    children: ReactNode;
    title?: string;
    tone?: 'warning';
}) {
    return (
        <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 text-muted-foreground [&_svg]:size-4">{icon}</span>
            <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd
                    title={title}
                    className={cn(
                        'truncate font-medium',
                        tone === 'warning' && 'text-amber-600 dark:text-amber-400'
                    )}
                >
                    {children}
                </dd>
            </div>
        </div>
    );
}

function IconAction({
    label,
    onClick,
    children,
    danger,
}: {
    label: string;
    onClick: () => void;
    children: ReactNode;
    danger?: boolean;
}) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={label}
                    onClick={onClick}
                    className={cn(
                        'text-muted-foreground transition-colors',
                        danger
                            ? 'hover:bg-destructive/10 hover:text-destructive'
                            : 'hover:text-foreground'
                    )}
                >
                    {children}
                </Button>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}

export default function KeyCard({
    apiKey,
    teams,
    index,
    highlighted,
    onEdit,
    onRevoke,
}: {
    apiKey: APIKey;
    teams: TeamType[];
    index: number;
    highlighted: boolean;
    onEdit: () => void;
    onRevoke: () => void;
}) {
    const { t, i18n } = useTranslation('translation', { keyPrefix: 'pages.apiKeys' });
    const status = keyStatus(apiKey);
    const inactive = status !== 'active';
    const teamName = teams.find((item) => item.id === apiKey.team_id)?.name;
    const expiresSoon =
        status === 'active' &&
        apiKey.expires_at !== null &&
        new Date(apiKey.expires_at).getTime() - Date.now() < SOON_MS;
    const scopes = Array.from(new Set([...apiKey.scopes, ...apiKey.effective_scopes]));
    const fullDate = (value: string) => new Date(value).toLocaleString(i18n.language);
    const style: CSSProperties = { animationDelay: `${Math.min(index, 8) * 60}ms` };

    return (
        <article
            style={style}
            className={cn(
                'group relative rounded-xl border bg-card p-4 transition-[border-color,box-shadow,background-color] duration-300',
                'animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-both animation-duration-500 motion-reduce:animate-none',
                'hover:border-primary/25 hover:shadow-sm',
                highlighted && 'border-primary/40 ring-4 ring-primary/10',
                inactive && 'bg-muted/20'
            )}
        >
            <div className="flex items-start gap-3">
                <div
                    className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-lg transition-[transform,background-color,color] duration-300 group-hover:scale-105 motion-reduce:group-hover:scale-100',
                        statusStyles[status].tile
                    )}
                >
                    <KeyRound className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h2
                            className={cn(
                                'min-w-0 truncate font-semibold transition-colors',
                                inactive && 'text-muted-foreground'
                            )}
                        >
                            {apiKey.name}
                        </h2>
                        <StatusBadge status={status} />
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                        <code dir="ltr" className="font-mono">
                            {apiKey.prefix}
                            <span className="tracking-widest opacity-50">••••••••</span>
                        </code>
                        <span aria-hidden>·</span>
                        <span title={fullDate(apiKey.created_at)}>
                            {t('createdAt', {
                                date: new Date(apiKey.created_at).toLocaleDateString(i18n.language),
                            })}
                        </span>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                    {status === 'active' && (
                        <IconAction label={t('edit')} onClick={onEdit}>
                            <Pencil />
                        </IconAction>
                    )}
                    {!apiKey.revoked_at && (
                        <IconAction label={t('revoke')} onClick={onRevoke} danger>
                            <Ban />
                        </IconAction>
                    )}
                </div>
            </div>

            <dl
                className={cn(
                    'mt-4 grid gap-3 rounded-lg bg-muted/50 p-3 text-sm sm:grid-cols-3',
                    inactive && 'opacity-70'
                )}
            >
                <Meta icon={<Users />} label={t('team')}>
                    {teamName ?? `#${apiKey.team_id}`}
                </Meta>
                <Meta
                    icon={<CalendarClock />}
                    label={t('expiration')}
                    title={apiKey.expires_at ? fullDate(apiKey.expires_at) : undefined}
                    tone={expiresSoon || status === 'expired' ? 'warning' : undefined}
                >
                    {apiKey.expires_at
                        ? relativeTime(apiKey.expires_at, i18n.language)
                        : t('noExpiration')}
                </Meta>
                <Meta
                    icon={<Activity />}
                    label={t('lastUsed')}
                    title={apiKey.last_used_at ? fullDate(apiKey.last_used_at) : undefined}
                >
                    {apiKey.last_used_at
                        ? relativeTime(apiKey.last_used_at, i18n.language)
                        : t('neverUsed')}
                </Meta>
            </dl>

            <div className={cn('mt-3 grid gap-2.5 text-sm', inactive && 'opacity-70')}>
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="me-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <ShieldCheck className="size-3.5" />
                        {t('permissions')}
                    </span>
                    {scopes.length === 0 ? (
                        <span className="text-xs text-muted-foreground">{t('noPermissions')}</span>
                    ) : (
                        scopes.map((scope) => {
                            const suspended = !apiKey.effective_scopes.includes(scope);
                            const chip = (
                                <span
                                    key={scope}
                                    tabIndex={suspended ? 0 : undefined}
                                    className={cn(
                                        'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs',
                                        isWriteScope(scope)
                                            ? 'border-primary/15 bg-primary/5'
                                            : 'bg-background',
                                        suspended &&
                                            'border-dashed bg-transparent text-muted-foreground line-through'
                                    )}
                                >
                                    {isWriteScope(scope) ? (
                                        <PenLine className="size-3 opacity-60" />
                                    ) : (
                                        <Eye className="size-3 opacity-60" />
                                    )}
                                    {t(scopeLabelKey(scope))}
                                </span>
                            );
                            return suspended ? (
                                <Tooltip key={scope}>
                                    <TooltipTrigger asChild>{chip}</TooltipTrigger>
                                    <TooltipContent>{t('scopeSuspended')}</TooltipContent>
                                </Tooltip>
                            ) : (
                                chip
                            );
                        })
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="me-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Globe className="size-3.5" />
                        {t('allowlist')}
                    </span>
                    {apiKey.ip_allowlist.length === 0 ? (
                        <span className="text-xs text-muted-foreground">{t('unrestricted')}</span>
                    ) : (
                        apiKey.ip_allowlist.map((network) => (
                            <code
                                key={network}
                                dir="ltr"
                                className="rounded-md border bg-background px-1.5 py-0.5 font-mono text-xs"
                            >
                                {network}
                            </code>
                        ))
                    )}
                </div>
            </div>
        </article>
    );
}
