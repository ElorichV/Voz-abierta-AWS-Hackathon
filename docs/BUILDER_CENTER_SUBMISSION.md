# Entrega de Voz Abierta Studio en AWS Builder Center

Fuente: [página oficial de Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas) y [reglas oficiales](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules), fechadas el 9 de diciembre de 2026. Las reglas de AWS prevalecen si cambia el calendario.

## Fechas confirmadas

| Hito | Fecha |
| --- | --- |
| Inicio | 7 de diciembre de 2026, 17:00 PST (19:00 en Ciudad de México) |
| Cierre de envíos | 15 de enero de 2027, 23:59 PST (**16 de enero, 01:59 en Ciudad de México**) |
| Primera evaluación (IA y revisión humana) | Semana del 18 de enero de 2027 |
| Segunda evaluación (revisión humana) | Semana del 25 de enero |
| Revisión de finalistas | Semana del 1 de febrero |
| Evaluación final | Semana del 8 de febrero |
| Anuncio previsto | Semana del 22 de febrero |

El concurso es en línea. AWS exige un perfil en Builder Center, edad mínima de 18 años y residencia elegible. México no figura en la lista de exclusiones de esas reglas. Se permite una entrada por persona o equipo, con hasta cinco integrantes. AWS verifica la elegibilidad de los finalistas. El premio por categoría es de US$15,000 y US$5,000 en créditos para el primer lugar, y US$5,000 y US$5,000 en créditos para el segundo.

## Antes de enviar

1. **GitHub:** aplica el parche sobre la copia de Studio, conserva la licencia MIT y revisa el contenido e historial del remoto de destino antes de hacerlo público. El repo debe contener el código y el README, abrir sin sesión y usar una licencia aprobada por la OSI. Usa el enlace del repo de **Studio**, no el de la tesis.
2. **Amplify:** verifica [la demo pública](https://main.d3xi4aytnusug.amplifyapp.com/) en incógnito y en celular. Abre Demo de 1 clic, Abecedario y Portal. Mantén la URL pública durante la evaluación. AWS exige un frontend Amplify construido bajo su capa gratuita y verifica que la app sea accesible para jueces y para el sistema de evaluación.
3. **Agent Toolkit:** enlaza [la evidencia de instalación y uso de la skill de Amplify](AGENT_TOOLKIT_PROOF.md) desde el repo público, sin mostrar credenciales, identificadores internos ni rutas personales.
4. **Video:** graba una demo pública de menos de tres minutos. Menciona verbalmente que se hizo para la **AWS Amplify Your Ideas Competition** y empieza la descripción con `#AWSAmplifyCompetition`. AWS acepta YouTube, Vimeo, Facebook Video o Youku. No incluyas música, marcas o material de terceros sin permiso, ni datos de participantes.
5. **Artículo:** completa el [borrador](BUILDER_CENTER_ARTICLE.md) con las URL públicas del repo y del video, conserva el enlace a la app, revisa la estimación de costo y publícalo en AWS Builder Center. Debe tener al menos 500 palabras e incluir la categoría. Si ya publicaste algo antes del período del concurso, confirma con AWS que Studio cumple el requisito de aplicación original no publicada previamente. Presenta Studio como proyecto independiente y acredita lo que toma de la tesis.

## Al enviar en Builder Center

1. Inicia sesión en Builder Center, entra a [Amplify Your Ideas](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas) y regístrate para participar si todavía no lo hiciste.
2. Publica el artículo y abre el flujo de envío de proyectos desde la página del hackathon. Usa **Voz Abierta Studio** como nombre y añade solo la etiqueta de categoría `#social-good`.
3. Adjunta los enlaces públicos de la app, GitHub, el video y el artículo; enlaza la evidencia del Toolkit desde el README o la entrega. Revisa una vez más que no requieren iniciar sesión para verlos.
4. Envía antes del cierre y guarda la confirmación o la URL de tu proyecto. Publicar el artículo por sí solo no sustituye al envío al hackathon.

Para el video: empieza con el problema y la mención del concurso, muestra el deletreo y el portal, y cierra explicando la captura local y qué tendría que validar la comunidad antes de publicar un corpus.

## Aplicar el parche en la laptop

Trabaja desde el repositorio de Studio, con el árbol limpio. Estas instrucciones son para PowerShell. Ajusta la ruta del archivo si no está en Descargas:

```powershell
git status --short --branch
git am --keep-cr "$HOME\Downloads\vozstudio_repo.mbox"
npm ci
npm test
npm run build
git remote -v
```

Si Git reporta un conflicto, revisa `git status` antes de continuar. No apliques el parche sobre la tesis. Crea el repo de Studio en GitHub si no existe, o usa el remoto de Studio que ya tienes. Después de revisar lo que hará público ese remoto, sube `main` con `git push -u origin main` **solo si `origin` apunta al repo correcto**. Copia la URL pública que abre en incógnito y agrégala al artículo y al envío.
