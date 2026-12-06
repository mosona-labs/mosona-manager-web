import {
    Ban,
    BookOpen,
    CloudOff,
    ExternalLink,
    KeyRound,
    Plus,
    RotateCw,
    Users,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import apiKeys, { type APIKey } from '@/api/api-keys';
import LoadingButton from '@/components/loading-button';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
import { useUser } from '@/context/useUser';
import { cn } from '@/lib/utils';
import APIKeyForm from './form';
import KeyCard, { keyStatus } from './key-card';
import TokenDialog from './token-dialog';

const enter =
    'animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-both animation-duration-500 motion-reduce:animate-none';

const AUTOMATION_API_DOCS_URL = 'https://manager.mosona.cc/docs/api/automation-api';

function SkeletonCard({ index }: { index: number }) {
    return (
        <div
            className="rounded-xl border bg-card p-4 animate-in fade-in-0 fill-mode-both"
            style={{ animationDelay: `${index * 80}ms` }}
        >
            <div className="flex items-start gap-3">
                <div className="size-10 animate-pulse rounded-lg bg-muted" />
                <div className="grid flex-1 gap-2 pt-0.5">
                    <div className="h-4 w-40 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-56 animate-pulse rounded bg-muted/70" />
                </div>
            </div>
            <div className="mt-4 h-16 animate-pulse rounded-lg bg-muted/50" />
            <div className="mt-3 flex gap-1.5">
                {[64, 88, 72].map((width) => (
                    <div
                        key={width}
                        className="h-5 animate-pulse rounded-md bg-muted/70"
                        style={{ width }}
                    />
                ))}
            </div>
        </div>
    );
}

export default function APIKeysPage() {
    const { t } = useTranslation('translation', { keyPrefix: 'pages.apiKeys' });
    const { team, teams } = useUser();
    const [keys, setKeys] = useState<APIKey[]>();
    const [listError, setListError] = useState(false);
    const [form, setForm] = useState<{ key?: APIKey }>();
    const [token, setToken] = useState<string>();
    const [revoking, setRevoking] = useState<APIKey>();
    const [busy, setBusy] = useState(false);
    const [highlight, setHighlight] = useState<number>();
    const highlightTimer = useRef<number>(undefined);
    const activeCount = keys?.filter((key) => keyStatus(key) === 'active').length ?? 0;

    const load = useCallback(async () => {
        setListError(false);
        try {
            const result = await apiKeys.list();
            if (result?.code === 'ok') setKeys(result.data);
            else setListError(true);
        } catch {
            setListError(true);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    useEffect(() => () => window.clearTimeout(highlightTimer.current), []);

    function flash(id: number) {
        window.clearTimeout(highlightTimer.current);
        setHighlight(id);
        highlightTimer.current = window.setTimeout(() => setHighlight(undefined), 2400);
    }

    async function revoke(key: APIKey) {
        setBusy(true);
        try {
            const result = await apiKeys.revoke(key.id);
            if (result?.code !== 'ok') return;
            setRevoking(undefined);
            toast.success(t('revokedToast'));
            flash(key.id);
            await load();
        } catch {
            toast.error(t('requestError'));
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="h-[calc(100%-4.5rem)] overflow-y-auto p-5 pb-16">
            <div className="mx-auto grid max-w-5xl gap-4">
                <header
                    className={cn(
                        'flex flex-wrap items-center justify-between gap-3',
                        'animate-in fade-in-0 slide-in-from-bottom-1 animation-duration-400 motion-reduce:animate-none'
                    )}
                >
                    <div className="min-w-0">
                        <h1 className="flex items-center gap-2 text-2xl font-bold">
                            {t('title')}
                            {keys && keys.length > 0 && (
                                <span
                                    className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground animate-in zoom-in-75 fade-in-0 motion-reduce:animate-none"
                                    title={t('active')}
                                >
                                    {activeCount}/{keys.length}
                                </span>
                            )}
                        </h1>
                        <p className="opacity-65">{t('description')}</p>
                    </div>
                    <Button disabled={teams.length === 0} onClick={() => setForm({})}>
                        <Plus />
                        {t('create')}
                    </Button>
                </header>

                <Card
                    className={cn(
                        'flex-row flex-wrap items-center justify-between gap-3 px-4 py-3 shadow-none',
                        enter
                    )}
                >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <BookOpen className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-medium leading-snug text-foreground">
                                {t('docsGuideTitle')}
                            </p>
                            <p className="text-xs leading-snug text-muted-foreground">
                                {t('docsGuideDescription')}
                            </p>
                        </div>
                    </div>
                    <Button asChild variant="outline" size="sm" className="shrink-0">
                        <a href={AUTOMATION_API_DOCS_URL} target="_blank" rel="noopener noreferrer">
                            {t('docsGuideAction')}
                            <ExternalLink className="size-3.5" />
                        </a>
                    </Button>
                </Card>

                {listError ? (
                    <Empty className={cn('border', enter)}>
                        <EmptyHeader>
                            <EmptyMedia variant="icon" className="text-destructive">
                                <CloudOff />
                            </EmptyMedia>
                            <EmptyTitle role="alert">{t('requestError')}</EmptyTitle>
                        </EmptyHeader>
                        <EmptyContent>
                            <Button variant="outline" onClick={() => void load()}>
                                <RotateCw />
                                {t('retry')}
                            </Button>
                        </EmptyContent>
                    </Empty>
                ) : !keys ? (
                    <div role="status" aria-label={t('loading')} className="grid gap-3">
                        {Array.from({ length: 3 }).map((_, index) => (
                            <SkeletonCard key={index} index={index} />
                        ))}
                    </div>
                ) : keys.length === 0 ? (
                    <Empty className={cn('border bg-card', enter)}>
                        <EmptyHeader>
                            <EmptyMedia
                                variant="icon"
                                className="size-12 rounded-xl animate-in zoom-in-50 fade-in-0 fill-mode-both animation-duration-500 delay-150 motion-reduce:animate-none"
                            >
                                {teams.length === 0 ? <Users /> : <KeyRound />}
                            </EmptyMedia>
                            <EmptyTitle>
                                {teams.length === 0 ? t('noTeamTitle') : t('emptyTitle')}
                            </EmptyTitle>
                            <EmptyDescription>
                                {teams.length === 0 ? t('noTeam') : t('empty')}
                            </EmptyDescription>
                        </EmptyHeader>
                        <EmptyContent>
                            {teams.length === 0 ? (
                                <Button asChild variant="outline">
                                    <Link to="/create-team">{t('createTeam')}</Link>
                                </Button>
                            ) : (
                                <Button onClick={() => setForm({})}>
                                    <Plus />
                                    {t('create')}
                                </Button>
                            )}
                        </EmptyContent>
                    </Empty>
                ) : (
                    <div className="grid gap-3">
                        {keys.map((key, index) => (
                            <KeyCard
                                key={key.id}
                                apiKey={key}
                                teams={teams}
                                index={index}
                                highlighted={highlight === key.id}
                                onEdit={() => setForm({ key })}
                                onRevoke={() => setRevoking(key)}
                            />
                        ))}
                    </div>
                )}
            </div>

            {form && (
                <APIKeyForm
                    apiKey={form.key}
                    teams={teams}
                    currentTeamID={team?.id}
                    onClose={() => setForm(undefined)}
                    onSaved={(key, secret) => {
                        setForm(undefined);
                        if (secret) setToken(secret);
                        else toast.success(t('savedToast'));
                        flash(key.id);
                        void load();
                    }}
                />
            )}
            {token && <TokenDialog token={token} onClose={() => setToken(undefined)} />}
            {revoking && (
                <Dialog open onOpenChange={(open) => !open && !busy && setRevoking(undefined)}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader className="flex-row items-start gap-3 text-start">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive animate-in zoom-in-75 fade-in-0 animation-duration-300 motion-reduce:animate-none">
                                <Ban className="size-5" />
                            </div>
                            <div className="grid gap-1.5">
                                <DialogTitle>{t('revokeTitle')}</DialogTitle>
                                <DialogDescription>
                                    {t('revokeConfirm', { name: revoking.name })}
                                </DialogDescription>
                            </div>
                        </DialogHeader>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button variant="outline" disabled={busy}>
                                    {t('cancel')}
                                </Button>
                            </DialogClose>
                            <LoadingButton
                                variant="destructive"
                                isLoading={busy}
                                onClick={() => void revoke(revoking)}
                            >
                                {t('revoke')}
                            </LoadingButton>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </main>
    );
}
