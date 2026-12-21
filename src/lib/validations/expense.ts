// What? Zod schemas for validating expense inputs from the user.
// Why? To ensure data integrity, strictly type form inputs, and provide instant UI feedback before hitting the server.
import * as z from 'zod';
import { CURRENCY_CODES } from '@/lib/currencies';

// Messages are translation keys; FormMessage shows them in the chosen language.

export const expenseSchema = z.object({
  description: z
    .string()
    .min(2, { message: "validation.description_min" })
    .max(50, { message: "validation.description_max" }),
  
  // Note: App user inputs a decimal (e.g., 930.50). We will convert this to cents before saving to DB.
  amount: z
    .number({ message: "validation.amount_invalid" })
    .positive({ message: "validation.amount_positive" }), 

  // Multi-Currency support
  currency: z.string().refine(code => CURRENCY_CODES.includes(code), {
    message: "validation.currency",
  }),
  
  payerId: z.string().min(1, { message: "validation.payer" }),
  
  // What? Array of specific participants and how much they owe.
  // Why? To support custom scenarios where an expense is NOT split equally among everyone (e.g., "I ate the burger, you just had fries").
  splits: z.array(z.object({
    participantId: z.string().min(1),
    amountOwed: z.number().min(0), 
  })).optional(),
});

// Explicitly defining the type to prevent React Hook Form Resolver generic mismatched depth limits
export interface ExpenseFormValues {
  description: string;
  amount: number;
  currency: string;
  payerId: string;
  splits?: {
    participantId: string;
    amountOwed: number;
  }[];
}
