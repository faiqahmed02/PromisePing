import { z } from 'zod';
import { t } from '@/locales';
export const emailSchema = z
  .string()
  .trim()
  .email(t.auth.invalidEmail)
  .max(254, t.auth.invalidEmail);
export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, t.auth.passwordRequired).max(4096, t.auth.passwordTooLong),
});
export const signUpSchema = signInSchema.extend({
  password: z.string().min(8, t.auth.passwordMinimum).max(4096, t.auth.passwordTooLong),
});
export type Credentials = z.infer<typeof signInSchema>;
export function errorCode(error: unknown) {
  return error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
    ? error.code
    : null;
}
export function accountError(error: unknown) {
  switch (errorCode(error)) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return t.auth.invalidCredentials;
    case 'auth/invalid-email':
      return t.auth.invalidEmail;
    case 'auth/email-already-in-use':
      return t.auth.emailInUse;
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return t.auth.passwordPolicy;
    case 'auth/network-request-failed':
      return t.auth.networkError;
    case 'auth/too-many-requests':
      return t.auth.tooManyAttempts;
    case 'auth/operation-not-allowed':
    case 'auth/invalid-api-key':
      return t.auth.unavailable;
    case 'auth/requires-recent-login':
      return t.auth.reauthenticate;
    default:
      return t.auth.genericError;
  }
}
