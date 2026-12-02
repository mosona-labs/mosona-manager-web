import type { TeamType } from '@/api/team';

import { isAxiosError } from 'axios';
import { CircleAlert, Eye, KeyRound, PenLine, RotateCw } from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { isWriteScope, scopeLabelKey } from './key-card';

import apiKeys, { type APIKey, type APIKeyScope } from '@/api/api-keys';
import LoadingButton from '@/components/loading-button';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

const reveal =
    'animate-in fade-in-0 slide-in-from-top-1 animation-duration-300 motion-reduce:animate-none';

type Expiry = 'default' | 'custom' | 'never';

function ScopeGroup({
    icon,
    title,
    children,
}: {
    icon: ReactNode;
    title: string;
    children: ReactNode;
}) {
    return (
        <div className="grid gap-1.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground [&_svg]:size-3.5">
                {icon}
                {title}
            </p>
            <div className="grid gap-1.5 sm:grid-cols-2">{children}</div>
        </div>
    );
}

export default function APIKeyForm({
    apiKey,
    teams,
    currentTeamID,
    onClose,
    onSaved,
}: {
    apiKey?: APIKey;
    teams: TeamType[];
    currentTeamID?: number;
    onClose: () => void;
    onSaved: (key: APIKey, token?: string) => void;
}) {
    const { t } = useTranslation('translation', { keyPrefix: 'pages.apiKeys' });
    const [teamID, setTeamID] = useState(apiKey?.team_id ?? currentTeamID ?? teams[0]?.id);
    const [name, setName] = useState(apiKey?.name ?? '');
    const [scopes, setScopes] = useState<APIKeyScope[]>(apiKey?.scopes ?? []);
    const [scopesChanged, setScopesChanged] = useState(false);
    const [roleScopes, setRoleScopes] = useState<{ teamID: number; scopes: APIKeyScope[] }>();
    const [scopeError, setScopeError] = useState<number>();
    const [scopeAttempt, setScopeAttempt] = useState(0);
    const [expiry, setExpiry] = useState<Expiry>('default');
    const [expiryDate, setExpiryDate] = useState('');
    const [restricted, setRestricted] = useState(Boolean(apiKey?.ip_allowlist.length));
    const [allowlist, setAllowlist] = useState(apiKey?.ip_allowlist.join('\n') ?? '');
    const [error, setError] = useState<{ message: string; seq: number }>();
    const [saving, setSaving] = useState(false);
    const available = roleScopes?.teamID === teamID ? roleScopes?.scopes : undefined;
    const allowedSelection = scopes.filter((scope) => available?.includes(scope));
    const allSelected = Boolean(available?.length) && allowedSelection.length === available?.length;

    useEffect(() => {
        if (!teamID) return;
        let cancelled = false;
        apiKeys
            .scopes(teamID)
            .then((result) => {
                if (!cancelled && result?.code === 'ok') {
                    setRoleScopes({ teamID, scopes: result.data });
                    setScopeError(undefined);
                }
            })
            .catch(() => {
                if (!cancelled) setScopeError(teamID);
            });
        return () => {
            cancelled = true;
        };
    }, [teamID, scopeAttempt]);

    function fail(message: string) {
        setError((previous) => ({ message, seq: (previous?.seq ?? 0) + 1 }));
    }

    function toggleScope(scope: APIKeyScope, checked: boolean) {
        setScopes((previous) =>
            checked ? [...previous, scope] : previous.filter((item) => item !== scope)
        );
        setScopesChanged(true);
    }

    function toggleAll() {
        if (!available) return;
        setScopes(allSelected ? [] : [...available]);
        setScopesChanged(true);
    }

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!teamID || !available || saving) return;
        setError(undefined);
        const networks = restricted
            ? allowlist
                  .split(/[\n,]+/)
                  .map((item) => item.trim())
                  .filter(Boolean)
            : [];
        if (restricted && (networks.length === 0 || networks.length > 32)) {
            fail(t('invalidAllowlist'));
            return;
        }
        if ((!apiKey || scopesChanged) && allowedSelection.length === 0) {
            fail(t('choosePermissions'));
            return;
        }
        let expiresAt: string | null | undefined;
        if (!apiKey && expiry === 'custom') {
            const timestamp = new Date(expiryDate);
            if (!(timestamp.getTime() > Date.now())) {
                fail(t('invalidExpiration'));
                return;
            }
            expiresAt = timestamp.toISOString();
        } else if (!apiKey && expiry === 'never') {
            expiresAt = null;
        }

        setSaving(true);
        const settings = {
            name,
            scopes: !apiKey || scopesChanged ? allowedSelection : undefined,
            ip_allowlist: networks,
        };
        try {
            if (apiKey) {
                const result = await apiKeys.update(apiKey.id, settings);
                if (result?.code === 'ok') onSaved(result.data);
                else fail(t('requestError'));
            } else {
                const result = await apiKeys.create(teamID, settings, expiresAt);
                if (result?.code === 'ok') onSaved(result.data.key, result.data.token);
                else fail(t('requestError'));
            }
        } catch (err) {
            fail(
                isAxiosError<{ msg?: string }>(err)
                    ? err.response?.data.msg || t('requestError')
                    : t('requestError')
            );
        } finally {
            setSaving(false);
        }
    }

    function renderScope(scope: APIKeyScope) {
        const checked = scopes.includes(scope);
        return (
            <Label
                key={scope}
                className={cn(
                    'cursor-pointer gap-2.5 rounded-lg border px-3 py-2 font-normal transition-colors duration-200',
                    'hover:bg-accent/60 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
                    checked && 'border-primary/40 bg-primary/5 hover:bg-primary/10'
                )}
            >
                <Checkbox
                    checked={checked}
                    onCheckedChange={(value) => toggleScope(scope, value === true)}
                />
                {t(scopeLabelKey(scope))}
            </Label>
        );
    }

    const expiryOptions: { value: Expiry; label: string }[] = [
        { value: 'default', label: t('defaultExpiration') },
        { value: 'custom', label: t('customExpiration') },
        { value: 'never', label: t('noExpiration') },
    ];

    return (
        <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
                <DialogHeader className="flex-row items-center gap-3 text-start">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/5 text-primary animate-in zoom-in-75 fade-in-0 animation-duration-300 motion-reduce:animate-none">
                        <KeyRound className="size-5" />
                    </div>
                    <div className="grid gap-1">
                        <DialogTitle>{apiKey ? t('edit') : t('create')}</DialogTitle>
                        <DialogDescription>{t('teamBinding')}</DialogDescription>
                    </div>
                </DialogHeader>
                <form onSubmit={(event) => void save(event)} className="grid gap-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="api-key-name">{t('name')}</Label>
                            <Input
                                id="api-key-name"
                                value={name}
                                placeholder={t('namePlaceholder')}
                                onChange={(event) => setName(event.target.value)}
                                maxLength={100}
                                required
                                autoFocus
                                disabled={saving}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="api-key-team">{t('team')}</Label>
                            <Select
                                value={teamID?.toString()}
                                disabled={Boolean(apiKey) || saving}
                                onValueChange={(value) => {
                                    setTeamID(Number(value));
                                    setScopes([]);
                                    setRoleScopes(undefined);
                                    setScopeError(undefined);
                                }}
                            >
                                <SelectTrigger id="api-key-team" className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {teams.map((team) => (
                                        <SelectItem key={team.id} value={String(team.id)}>
                                            {team.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <fieldset disabled={saving} className="min-w-0">
                        <legend className="float-left mb-3 flex w-full items-center justify-between gap-2 text-sm font-medium">
                            {t('permissions')}
                            {available && available.length > 0 && (
                                <span className="flex items-center gap-2 text-xs font-normal text-muted-foreground">
                                    <span className="tabular-nums">
                                        {t('selectedCount', {
                                            count: allowedSelection.length,
                                            total: available.length,
                                        })}
                                    </span>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        className="h-6 px-2 text-xs"
                                        onClick={toggleAll}
                                    >
                                        {allSelected ? t('clearAll') : t('selectAll')}
                                    </Button>
                                </span>
                            )}
                        </legend>
                        <div className="clear-both">
                            {scopeError === teamID && teamID !== undefined ? (
                                <div
                                    role="alert"
                                    className={cn(
                                        'flex items-center justify-between gap-3 rounded-lg border border-dashed p-3 text-sm text-muted-foreground',
                                        reveal
                                    )}
                                >
                                    {t('requestError')}
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            setScopeError(undefined);
                                            setScopeAttempt((value) => value + 1);
                                        }}
                                    >
                                        <RotateCw />
                                        {t('retry')}
                                    </Button>
                                </div>
                            ) : !available ? (
                                <div
                                    role="status"
                                    aria-label={t('loading')}
                                    className="grid gap-1.5 sm:grid-cols-2"
                                >
                                    {Array.from({ length: 4 }).map((_, index) => (
                                        <div
                                            key={index}
                                            className="h-9 animate-pulse rounded-lg bg-muted"
                                            style={{ animationDelay: `${index * 120}ms` }}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="grid gap-3 animate-in fade-in-0 animation-duration-300 motion-reduce:animate-none">
                                    {available.some((scope) => !isWriteScope(scope)) && (
                                        <ScopeGroup icon={<Eye />} title={t('readAccess')}>
                                            {available
                                                .filter((scope) => !isWriteScope(scope))
                                                .map(renderScope)}
                                        </ScopeGroup>
                                    )}
                                    {available.some(isWriteScope) && (
                                        <ScopeGroup icon={<PenLine />} title={t('writeAccess')}>
                                            {available.filter(isWriteScope).map(renderScope)}
                                        </ScopeGroup>
                                    )}
                                </div>
                            )}
                        </div>
                    </fieldset>

                    {!apiKey && (
                        <fieldset disabled={saving} className="grid gap-2">
                            <legend className="mb-2 text-sm font-medium">{t('expiration')}</legend>
                            <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                                {expiryOptions.map((option) => (
                                    <label
                                        key={option.value}
                                        className={cn(
                                            'flex cursor-pointer items-center justify-center rounded-md px-2 py-1.5 text-center text-sm text-muted-foreground transition-all duration-200',
                                            'hover:text-foreground has-[:checked]:bg-background has-[:checked]:text-foreground has-[:checked]:shadow-sm',
                                            'has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50'
                                        )}
                                    >
                                        <input
                                            type="radio"
                                            name="api-key-expiry"
                                            value={option.value}
                                            checked={expiry === option.value}
                                            onChange={() => setExpiry(option.value)}
                                            className="sr-only"
                                        />
                                        {option.label}
                                    </label>
                                ))}
                            </div>
                            {expiry === 'custom' && (
                                <Input
                                    aria-label={t('customExpiration')}
                                    type="datetime-local"
                                    value={expiryDate}
                                    onChange={(event) => setExpiryDate(event.target.value)}
                                    required
                                    className={reveal}
                                />
                            )}
                        </fieldset>
                    )}

                    <div
                        className={cn(
                            'rounded-lg border p-3 transition-colors duration-300',
                            restricted && 'border-primary/30 bg-primary/[0.02]'
                        )}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="grid gap-1">
                                <Label htmlFor="api-key-restricted">{t('enableAllowlist')}</Label>
                                <p className="text-xs text-muted-foreground">
                                    {t('allowlistDescription')}
                                </p>
                            </div>
                            <Switch
                                id="api-key-restricted"
                                checked={restricted}
                                onCheckedChange={setRestricted}
                                disabled={saving}
                            />
                        </div>
                        {restricted && (
                            <div className={cn('mt-3 grid gap-1.5', reveal)}>
                                <Textarea
                                    aria-label={t('allowlist')}
                                    placeholder={'192.0.2.10\n2001:db8::/32'}
                                    value={allowlist}
                                    onChange={(event) => setAllowlist(event.target.value)}
                                    dir="ltr"
                                    className="min-h-24 font-mono text-sm"
                                    required
                                    disabled={saving}
                                />
                                <p className="text-xs text-muted-foreground">
                                    {t('allowlistHint')}
                                </p>
                            </div>
                        )}
                    </div>

                    {error && (
                        <div
                            key={error.seq}
                            role="alert"
                            className={cn(
                                'flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive',
                                reveal
                            )}
                        >
                            <CircleAlert className="mt-0.5 size-4 shrink-0" />
                            {error.message}
                        </div>
                    )}

                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={saving}>
                                {t('cancel')}
                            </Button>
                        </DialogClose>
                        <LoadingButton
                            type="submit"
                            isLoading={saving}
                            disabled={!teamID || !available}
                        >
                            {apiKey ? t('save') : t('create')}
                        </LoadingButton>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
