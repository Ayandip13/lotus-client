import { z } from 'zod';

export const loginSchema = z.object({
  username: z
    .string({ required_error: 'Username is required' })
    .trim()
    .min(3, 'Username must be at least 3 characters long')
    .max(50, 'Username cannot exceed 50 characters'),
  password: z
    .string({ required_error: 'Password is required' })
    .trim()
    .min(6, 'Password must be at least 6 characters long')
    .max(100, 'Password cannot exceed 100 characters'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const updateProfileSchema = z
  .object({
    phone: z
      .string()
      .trim()
      .regex(/^[0-9]{10}$/, 'Mobile number must be exactly 10 digits')
      .optional(),
    email: z
      .string()
      .trim()
      .email('Invalid email address format')
      .optional()
      .or(z.literal('')),
    currentPassword: z.string().trim().optional(),
    newPassword: z
      .string()
      .trim()
      .min(6, 'New password must be at least 6 characters long')
      .max(100, 'New password cannot exceed 100 characters')
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword && !data.currentPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['currentPassword'],
        message: 'Current password is required to set a new password',
      });
    }
    if (!data.phone && data.email === undefined && !data.newPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phone'],
        message: 'Provide at least a phone number, email, or new password to update',
      });
    }
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
