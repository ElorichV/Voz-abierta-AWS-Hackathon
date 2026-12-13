import { defineAuth } from '@aws-amplify/backend';

export const auth = defineAuth({
  loginWith: { email: true },
  userAttributes: {
    preferredUsername: { required: false },
  },
  // Solo intérpretes y asociaciones agregados a mano en la consola de Cognito.
  groups: ['Validadores'],
});
