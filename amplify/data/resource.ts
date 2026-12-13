import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  SignEntry: a
    .model({
      gloss: a.string().required(),
      spanishText: a.string().required(),
      category: a.enum(['aula', 'saludo', 'emergencia']),
      status: a.enum(['borrador', 'en_revision', 'validada']),
      regionNotes: a.string(),
    })
    .authorization((allow) => [
      allow.guest().to(['read']),
      allow.authenticated().to(['read']),
      allow.group('Validadores'),
    ]),
  ValidationReview: a
    .model({
      signId: a.id().required(),
      validatorName: a.string().required(),
      organization: a.string(),
      region: a.string(),
      verdict: a.enum(['correcta', 'ajustar_mano', 'ajustar_cara', 'variante_regional']),
      comments: a.string(),
      createdAt: a.datetime(),
    })
    .authorization((allow) => [
      allow.guest().to(['read']),
      allow.authenticated().to(['read']),
      allow.group('Validadores'),
    ]),
  LandmarkSample: a
    .model({
      signId: a.id().required(),
      s3Key: a.string().required(),
      frameCount: a.integer(),
      handedness: a.enum(['izquierda', 'derecha', 'ambas']),
      region: a.string(),
      createdAt: a.datetime(),
    })
    .authorization((allow) => [
      allow.guest().to(['read']),
      allow.authenticated().to(['read']),
      allow.group('Validadores'),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'identityPool',
  },
});
