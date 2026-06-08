import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'tourist_profile',
      columns: [
        { name: 'first_name', type: 'string' },
        { name: 'last_name', type: 'string' },
        { name: 'passport_number', type: 'string' },
        { name: 'nationality', type: 'string' },
        { name: 'birth_date', type: 'string' },
        { name: 'passport_expiry', type: 'string' },
        { name: 'blood_type', type: 'string', isOptional: true },
        { name: 'allergies', type: 'string', isOptional: true },
        { name: 'emergency_contact', type: 'string', isOptional: true },
        { name: 'qr_payload', type: 'string' },
        { name: 'created_at', type: 'number' },
        { name: 'stay_expires_at', type: 'number', isOptional: true },
      ],
    }),
  ],
});