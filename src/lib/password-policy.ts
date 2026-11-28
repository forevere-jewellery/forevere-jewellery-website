const commonPasswordParts = ["password", "qwerty", "letmein", "welcome", "admin123"];

export function isCommonPassword(password: string) {
  const normalized = password.toLowerCase();
  return commonPasswordParts.some((part) => normalized.includes(part));
}
