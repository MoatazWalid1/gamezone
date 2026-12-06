const { z } = require('zod');

const ROLES = ['ADMIN', 'STAFF', 'CUSTOMER'];

// Rejects bodies like {} where nothing would change.
const notEmpty = (obj) => Object.keys(obj).length > 0;
const NOT_EMPTY_MESSAGE = 'Provide at least one field to update';

// ":id" from the URL is a string: coerce it to a number and require a positive whole number.
const idParamSchema = z.object({
  id: z.coerce.number().int().positive('Invalid id'),
});

// z.object() drops unknown keys, so email, role, passwordHash and isActive can't be changed here.
const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    phone: z.string().trim().regex(/^\+?[0-9]{7,15}$/, 'Invalid phone number').nullable(), // null clears it
  })
  .partial()
  .refine(notEmpty, NOT_EMPTY_MESSAGE);

// Fields match the Address model in prisma/schema.prisma (id, userId and createdAt are set by the server).
const addressFields = z.object({
  label: z.string().trim().max(50).nullable().optional(), // e.g. Home, Work
  street: z.string().trim().min(1, 'Street is required').max(200),
  city: z.string().trim().min(1, 'City is required').max(100),
  governorate: z.string().trim().min(1, 'Governorate is required').max(100),
  postalCode: z.string().trim().max(20).nullable().optional(),
  isDefault: z.boolean().optional(),
});

const createAddressSchema = addressFields;
const updateAddressSchema = addressFields.partial().refine(notEmpty, NOT_EMPTY_MESSAGE);

const updateRoleSchema = z.object({
  role: z.enum(ROLES),
});

module.exports = {
  idParamSchema,
  updateProfileSchema,
  createAddressSchema,
  updateAddressSchema,
  updateRoleSchema,
};
