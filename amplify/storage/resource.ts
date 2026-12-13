import { defineStorage } from '@aws-amplify/backend';

// Solo vectores normalizados de landmarks en JSON. Nunca video ni imagenes.
export const storage = defineStorage({
  name: 'landmarkCorpus',
  access: (allow) => ({
    'landmarks/*': [
      allow.guest.to(['read']),
      allow.authenticated.to(['read']),
      allow.groups(['Validadores']).to(['read', 'write']),
    ],
  }),
});
