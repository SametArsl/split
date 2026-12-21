// What? Zod schema for grouping/validating new group creation inputs.
// Why? Ensures group names are valid before we send the creation request to the Supabase database.
import * as z from 'zod';

// Messages are translation keys; FormMessage shows them in the chosen language.

export const groupSchema = z.object({
  name: z
    .string()
    .min(3, { message: "validation.group_name_min" })
    .max(30, { message: "validation.group_name_max" }),
});

export type GroupFormValues = z.infer<typeof groupSchema>;
