const { z } = require('zod');

// Email: trim spaces and lowercase BEFORE checking the format, so " Admin@GameZone.eg " matches the stored email.
const email = z.string().trim().toLowerCase().email('Invalid email address');

// z.object() drops keys it doesn't know, so a "role" sent by the client never reaches the service.
const registerSchema = z.object({
  email,
  // bcrypt only uses the first 72 bytes of a password, so longer ones are rejected.
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{7,15}$/, 'Invalid phone number')
    .optional(),
});

// Login only checks that a password was sent: the rules above are not revealed to someone guessing.
const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

module.exports = { registerSchema, loginSchema };
