import { Check, CircleCheck, Copy, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export default function TokenDialog({ token, onClose }: { token: string; onClose: () => void }) {
    const { t } = useTranslation('translation', { keyPrefix: 'pages.apiKeys' });
    const [copied, setCopied] = useState(false);
    const timer = useRef<number>(undefined);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    async function copy() {
        try {
            await navigator.clipboard.writeText(token);
            setCopied(true);
            toast.success(t('copied'));
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error(t('copyFailed'));
        }
    }

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader className="items-center sm:items-start">
                    <div className="mb-1 flex size-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 animate-in zoom-in-50 fade-in-0 duration-500 ease-out motion-reduce:animate-none dark:text-emerald-400">
                        <CircleCheck className="size-6" />
                    </div>
                    <DialogTitle>{t('created')}</DialogTitle>
                    <DialogDescription className="sr-only">{t('oneTime')}</DialogDescription>
                </DialogHeader>
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 text-sm text-amber-800 animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-both delay-150 duration-500 motion-reduce:animate-none dark:text-amber-300">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                    <p>{t('oneTime')}</p>
                </div>
                <div className="group relative animate-in fade-in-0 slide-in-from-bottom-1 fill-mode-both delay-250 duration-500 motion-reduce:animate-none">
                    <code
                        dir="ltr"
                        className="block max-h-40 overflow-y-auto break-all rounded-lg border bg-muted/60 p-3 pe-24 font-mono text-sm select-all"
                    >
                        {token}
                    </code>
                    <Button
                        size="sm"
                        variant={copied ? 'secondary' : 'outline'}
                        className="absolute end-2 top-2 h-7 gap-1.5 px-2 text-xs transition-colors"
                        onClick={() => void copy()}
                        aria-label={t('copy')}
                    >
                        <span className="relative size-3.5">
                            <Copy
                                className={cn(
                                    'absolute inset-0 size-3.5 transition-all duration-200',
                                    copied ? 'scale-50 opacity-0' : 'scale-100 opacity-100'
                                )}
                            />
                            <Check
                                className={cn(
                                    'absolute inset-0 size-3.5 text-emerald-600 transition-all duration-200 dark:text-emerald-400',
                                    copied ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                                )}
                            />
                        </span>
                        {copied ? t('copiedShort') : t('copy')}
                    </Button>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button>{t('done')}</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
