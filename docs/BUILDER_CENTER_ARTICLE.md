# Voz Abierta Studio: practicar LSM hoy y construir un corpus con la comunidad

- **Categoría:** `#social-good`
- **Aplicación:** [Voz Abierta Studio en AWS Amplify](https://main.d3xi4aytnusug.amplifyapp.com/)
- **Repositorio público:** agregar el enlace de Studio antes de publicar.
- **Video de demostración:** agregar el enlace público antes de publicar.

## Qué construí y por qué importa

Voz Abierta Studio es un prototipo educativo de Lengua de Señas Mexicana (LSM). Me interesaba que un docente o una persona que está empezando a aprender pudiera abrir una página, ver la forma de una mano y repetir el movimiento a su ritmo. También quería ofrecer un lugar donde un intérprete pudiera consultar la misma entrada y decir qué habría que ajustar. Esas son dos tareas distintas: enseñar con ejemplos y construir materiales que una comunidad pueda revisar.

La demo abre sin pedir cámara ni micrófono. Puedes seleccionar una letra, deletrear un nombre o reproducir «Hola» y «¿Cómo estás?». Las vistas del avatar permiten pasar del plano medio a un acercamiento a las manos y a un perfil de tres cuartos. El portal muestra el catálogo de señas guardadas y las muestras asociadas, no una lista de reseñas. Las poses se presentan como material experimental, no validado ni certificado. La herramienta no sustituye a un intérprete certificado.

Al escribir en español, la aplicación compara el texto con un léxico de glosas. Una glosa es una etiqueta que indica qué pose o movimiento debe reproducir el avatar. Si falta una pose, el sistema puede deletrear. No hay un modelo generativo traduciendo de español a LSM. En la otra dirección, MediaPipe detecta puntos de las manos en el navegador, y unas reglas reconocen un conjunto pequeño de gestos de demostración. La voz del navegador lee el resultado. Ninguna de las dos rutas pretende cubrir una conversación.

## El momento en que cambió el proyecto

Al principio, el avatar parecía la parte más importante. El giro fue darme cuenta de que suavizar una animación no equivale a validar la seña: una mano puede moverse mejor y, aun así, representar mal una configuración o la variante de una región. Terminé separando las entradas del catálogo, las muestras de movimiento y las observaciones de quien revisa. Así se puede corregir una pose sin perder de vista qué pasó con las muestras que la acompañan.

El Estudio guarda coordenadas normalizadas, no imágenes ni video. Las muestras que no se sincronizan se conservan en el navegador y se pueden exportar como JSON. Con AWS configurado, Amplify Gen 2 conecta Cognito con el grupo `Validadores`, S3 guarda las coordenadas y AppSync registra los metadatos en DynamoDB. Solo el grupo autorizado puede escribir en AWS. Como el prototipo permite la lectura pública de los datos, el uso en campo necesita consentimiento explícito para publicar y un acuerdo previo sobre qué información no se debe incluir.

## Un consejo para quien construya con Amplify

El [manual de despliegue de Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html) fue una referencia útil. Si despliegas Vite mediante un ZIP, comprime el contenido de `dist/`, no la carpeta contenedora. Comprueba el paquete antes de subirlo: `index.html` debe quedar en la raíz y las rutas internas de los archivos deben usar barras `/`. Luego abre la URL en incógnito y ejecuta una interacción completa, no solo una carga de página. La evidencia del Toolkit incluida en el repositorio documenta la instalación de la skill de Amplify y su uso como guía para elegir los recursos de Gen 2 y los comandos de despliegue.

## Qué aprendí y qué haría diferente

Antes de ampliar el catálogo, haría un piloto con pocas señas y pediría a intérpretes y personas sordas que indiquen qué detalles faltan para que el material sea útil en su contexto. En un corpus nacional no conviene sustituir una variante regional por otra. Conviene conservar las dos, explicar dónde se usan y publicar quién revisó cada entrada con su autorización. Si se entrena un reconocedor, separaría a los participantes y sus sesiones entre entrenamiento y evaluación para no confundir una buena puntuación con haber visto movimientos de la misma persona.

## Cuánto cuesta correrlo

El modo local no requiere servicios AWS. Para una demo pequeña alojada en Amplify, la estimación es de US$0 si el uso queda cubierto por las franquicias o créditos aplicables. No es una factura comprobada. El alojamiento, el tráfico y las operaciones de Cognito, AppSync, DynamoDB y S3 dependen del plan de la cuenta y del uso. Antes de abrir el piloto, revisaría [los precios de Amplify](https://aws.amazon.com/amplify/pricing/) y el panel de facturación, y configuraría una alerta de presupuesto para detectar cargos si crece el tráfico.
