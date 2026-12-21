import { cn } from '@/lib/utils';

/** First letter in a circle, like the mobile Avatar: yellow for "you", grey otherwise, dashed for a member without an account. */
export function MemberAvatar({ name, size = 40, you, dashed }: { name: string; size?: number; you?: boolean; dashed?: boolean }) {
  return (
    <div
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-extrabold',
        you ? 'bg-accent text-warning-foreground' : 'bg-muted text-foreground',
        dashed && 'border-[1.5px] border-dashed border-muted-foreground',
      )}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}
