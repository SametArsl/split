"use client"

// What? A client-side form component for creating a new group.
// Why? We need interactive validation and submission state handling using React Hook Form, Zod, and Server Actions.
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { groupSchema, GroupFormValues, GROUP_FORM_DEFAULTS, GROUP_TYPES, type GroupType } from '@/lib/validations/group';
import { CURRENCIES, currencySymbol } from '@/lib/currencies';
import { cn } from '@/lib/utils';
import { usePreferences } from '@/store/preferences';
import { Globe, BedDouble, Heart, Star, Box } from 'lucide-react';
import { createGroup } from '@/app/actions/group';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useTranslation } from '@/context/language-context';

import { guestStorage } from '@/lib/guest-storage';

interface CreateGroupFormProps {
  onSuccess?: (groupId: string) => void;
  isGuest?: boolean;
}

export function CreateGroupForm({ onSuccess, isGuest }: CreateGroupFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { t } = useTranslation();
  const defaultCurrency = usePreferences(st => st.defaultCurrency);

  const form = useForm<GroupFormValues>({
    resolver: zodResolver(groupSchema),
    defaultValues: { ...GROUP_FORM_DEFAULTS, currency: defaultCurrency },
  });

  async function onSubmit(data: GroupFormValues) {
    setIsSubmitting(true);
    setError(null);
    
    if (isGuest) {
      try {
        const newGroup = guestStorage.addGroup(data.name, data.currency, t('common.me'));
        setIsSubmitting(false);
        form.reset();
        onSuccess?.(newGroup.id);
      } catch (e: any) {
        setError(e.message || 'common.error');
        setIsSubmitting(false);
      }
      return;
    }

    // What? Call the Next.js server action to interact with Supabase securely.
    const result = await createGroup(data);
    
    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
    } else if (result.success && result.groupId) {
      form.reset();
      onSuccess?.(result.groupId);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground">{t('forms.group_name')}</FormLabel>
              <FormControl>
                <Input placeholder={t('forms.group_placeholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {!isGuest && (
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-foreground">{t('groups.type_label')}</FormLabel>
                <div className="flex flex-wrap gap-2" role="radiogroup">
                  {GROUP_TYPES.map(type => {
                    const Icon = TYPE_ICONS[type];
                    return (
                      <Chip key={type} selected={field.value === type} onClick={() => field.onChange(type)}>
                        <Icon className="h-4 w-4" />
                        {t(`groups.type_${type}`)}
                      </Chip>
                    );
                  })}
                </div>
              </FormItem>
            )}
          />
        )}
        <FormField
          control={form.control}
          name="currency"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground">{t('forms.currency')}</FormLabel>
              <div className="flex flex-wrap items-center gap-2" role="radiogroup">
                {[...new Set([...CURRENCIES.slice(0, 4).map(c => c.code), field.value])].map(code => (
                  <Chip key={code} selected={field.value === code} onClick={() => field.onChange(code)}>
                    {currencySymbol(code)} {code}
                  </Chip>
                ))}
                <select
                  aria-label={t('groups.more_currencies')}
                  value=""
                  onChange={e => e.target.value && field.onChange(e.target.value)}
                  className="h-9 rounded-full border border-border bg-card px-3 text-sm font-semibold text-foreground"
                >
                  <option value="">{t('groups.more_currencies')}</option>
                  {CURRENCIES.map(c => (
                    <option key={c.code} value={c.code}>{c.symbol} {c.code}</option>
                  ))}
                </select>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        {error && <p className="text-sm font-medium text-destructive">{t(error)}</p>}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t('forms.saving') : t('groups.new_group')}
        </Button>
      </form>
    </Form>
  );
}

const TYPE_ICONS: Record<GroupType, typeof Globe> = {
  trip: Globe,
  home: BedDouble,
  couple: Heart,
  event: Star,
  other: Box,
};

// A pill choice, like the chips in the mobile app's new-group sheet.
function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors',
        selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-muted',
      )}
    >
      {children}
    </button>
  );
}
