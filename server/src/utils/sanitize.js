/**
 * Escapes RegExp metacharacters from user input before passing to MongoDB $regex
 * to prevent ReDoS (Regular Expression Denial of Service) and unintended pattern matching.
 */
export function escapeRegex(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
