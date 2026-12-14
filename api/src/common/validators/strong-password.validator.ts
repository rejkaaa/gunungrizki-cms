import { registerDecorator, type ValidationArguments } from 'class-validator';

export const PASSWORD_MIN_LENGTH = 12;
// bcrypt hanya membaca 72 byte pertama; sisanya diabaikan diam-diam.
export const PASSWORD_MAX_BYTES = 72;

// Kata sandi yang paling sering ditebak, termasuk bawaan seed lama dan nama instansi.
const COMMON = [
  'admin123',
  'password',
  'password123',
  'qwerty',
  'qwerty123',
  '123456',
  '12345678',
  '123456789',
  'iloveyou',
  'letmein',
  'welcome',
  'gunungrizki',
  'bprgunungrizki',
];

/** Mengembalikan pesan kesalahan (Indonesia) atau null bila kata sandi dapat diterima. */
export function passwordProblem(
  password: string,
  context: { username?: string; email?: string } = {},
): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter`;
  }
  if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    return `Kata sandi terlalu panjang (maksimal ${PASSWORD_MAX_BYTES} byte)`;
  }
  const lower = password.toLowerCase();
  if (/^(.)\1+$/.test(password) || COMMON.some((word) => lower.includes(word))) {
    return 'Kata sandi terlalu mudah ditebak';
  }
  const parts = [context.username, context.email?.split('@')[0]]
    .map((part) => part?.trim().toLowerCase())
    .filter((part): part is string => !!part && part.length >= 3);
  if (parts.some((part) => lower.includes(part))) {
    return 'Kata sandi tidak boleh memuat username atau email';
  }
  return null;
}

/** Dekorator class-validator: pesan kesalahan diambil dari passwordProblem. */
export function IsStrongPassword() {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isStrongPassword',
      target: object.constructor,
      propertyName,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          if (typeof value !== 'string') return false;
          return passwordProblem(value, args.object as { username?: string; email?: string }) === null;
        },
        defaultMessage(args: ValidationArguments) {
          const value = args.value;
          return (
            (typeof value === 'string'
              ? passwordProblem(value, args.object as { username?: string; email?: string })
              : null) ?? 'Kata sandi tidak valid'
          );
        },
      },
    });
  };
}
