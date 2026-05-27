import { useEffect, useRef } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';

type LogTailPanelProps = {
  logTail: string[];
  streamConnected: boolean;
};

export function LogTailPanel({ logTail, streamConnected }: LogTailPanelProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!streamConnected) return;
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [logTail, streamConnected]);

  const text = logTail.length > 0 ? logTail.join('\n') : ' ';

  return (
    <ScrollArea className="h-[120px] w-full rounded-md border border-border/60 bg-muted/30">
      <div className="p-2">
        <pre
          aria-live="polite"
          className="font-mono text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground"
          style={{ fontFamily: 'var(--mono)' }}
        >
          {text}
        </pre>
        <div ref={endRef} aria-hidden />
      </div>
    </ScrollArea>
  );
}
