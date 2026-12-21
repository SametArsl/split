// What? Zod schema for grouping/validating new group creation inputs.
// Why? Ensures group names are valid before we send the creation request to the Supabase database.
import * as z from 'zod';
import { CURRENCY_CODES, DEFAULT_CURRENCY } from '@/lib/currencies';

// Messages are translation keys; FormMessage shows them in the chosen language.

// Same group types as the mobile app; the database stores the key.
export const GROUP_TYPES = ['trip', 'home', 'couple', 'event', 'other'] as const;
export type GroupType = (typeof GROUP_TYPES)[number];

export const groupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, { message: "validation.group_name_min" })
    .max(30, { message: "validation.group_name_max" }),
  type: z.enum(GROUP_TYPES),
  currency: z.string().refine(code => CURRENCY_CODES.includes(code), { message: "validation.currency" }),
});

export type GroupFormValues = z.infer<typeof groupSchema>;

export const GROUP_FORM_DEFAULTS: GroupFormValues = { name: '', type: 'other', currency: DEFAULT_CURRENCY };
