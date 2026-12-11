/* Contenido de la presentación. Las dos versiones del sitio leen este archivo,
   así que un cambio aquí aparece en ambas. */
window.PRESENTACION = {
  titulo: 'Clasificación de células sanguíneas con atención morfológica',
  curso: 'Visión por computador',
  universidad: 'Universidad Nacional de Colombia',
  grupo: 'Grupo 3',
  integrantes: [
    'Juan David Uribe Cadavid',
    'Daniel Giraldo Toro',
    'Edgar Alexis García Camuan',
    'Obeimar Jose Benavides Zabala'
  ],
  profesor: 'Jhon Willian Branch Bedoya',
  monitor: 'Jesús David Ríos Pérez',

  /* Regiones que supervisa la guía morfológica (figura de la portada). */
  regiones: [
    { id: 'celula', nombre: 'Célula completa' },
    { id: 'nucleo', nombre: 'Núcleo' },
    { id: 'citoplasma', nombre: 'Citoplasma' },
    { id: 'contorno', nombre: 'Contorno' }
  ],
  pieFigura: 'Las cuatro regiones que la guía morfológica enseña a mirar.',

  secciones: [
    { id: 'portada', nombre: 'Portada', enRuta: false, laminas: [{ tipo: 'portada' }] },
    { id: 'agenda', nombre: 'Agenda', laminas: [{ tipo: 'agenda', titulo: 'Agenda' }] },
    {
      id: 'datos', nombre: 'Datos', enAgenda: true,
      resumen: '17.074 imágenes de ocho tipos de célula y una partición fija',
      laminas: [
        { tipo: 'titulo', titulo: '17.074 imágenes en 8 clases, con una partición 70/15/15 fija para todos los modelos' }
      ]
    },
    {
      id: 'arquitecturas', nombre: 'Arquitecturas', enAgenda: true,
      resumen: 'CNN convencional, CBAM, Self-Attention y Cross-Attention multiescala',
      laminas: [
        { tipo: 'titulo', titulo: 'CNN convencional' },
        { tipo: 'titulo', titulo: 'CNN + CBAM' },
        { tipo: 'titulo', titulo: 'CNN + Self-Attention' },
        { tipo: 'titulo', titulo: 'CNN + Cross-Attention multiescala' }
      ]
    },
    {
      id: 'guia', nombre: 'Guía morfológica', enAgenda: true,
      resumen: 'Pseudo-máscaras y una pérdida auxiliar que orientan la atención',
      laminas: [
        { tipo: 'titulo', titulo: 'Módulo de atención morfológica guiada' }
      ]
    },
    {
      id: 'evaluacion', nombre: 'Evaluación', enAgenda: true,
      resumen: 'Métricas en prueba, matrices de confusión y errores',
      laminas: [
        { tipo: 'titulo', titulo: 'Self-Attention sin guía obtuvo el mayor F1 macro' },
        { tipo: 'titulo', titulo: 'Matrices de confusión' },
        { tipo: 'titulo', titulo: 'Errores de clasificación en los siete modelos' }
      ]
    },
    {
      id: 'conclusiones', nombre: 'Conclusiones', enAgenda: true,
      unidad: ['conclusión', 'conclusiones'],
      resumen: 'Qué cambió con la guía y qué no',
      laminas: [
        {
          tipo: 'conclusion', corto: 'La atención',
          frase: 'La guía sí movió la atención hacia las regiones que marcan las pseudo-máscaras.',
          apoyo: [
            { valor: '7 de 7', nota: 'mediciones con más atención media dentro de la región, entre +3,75 y +32,64 pp' },
            { valor: '7,74 % → 40,38 %', nota: 'atención de CBAM sobre la célula, sin guía y con guía' },
            { valor: '26,49 % → 43,02 %', nota: 'atención de Self-Attention sobre el núcleo' }
          ],
          matiz: 'Medido en 17 a 29 imágenes de validación según la región. En el citoplasma sube en unos dos tercios de las imágenes.'
        },
        {
          tipo: 'conclusion', corto: 'La clasificación',
          frase: 'Más atención en esas regiones no vino acompañada de una mejor clasificación.',
          apoyo: [
            { valor: '−0,47 pp', nota: 'cambio de F1 macro en Self-Attention; intervalo del 95 % de −1,08 a +0,19' },
            { valor: '+0,21 pp', nota: 'cambio de F1 macro en Cross-Attention; intervalo del 95 % de −0,43 a +0,80' }
          ],
          matiz: 'Los dos intervalos incluyen el cero. Miden el muestreo de imágenes de esta corrida, no lo que pasaría con otra semilla.'
        },
        {
          tipo: 'conclusion', corto: 'El caso de CBAM',
          frase: 'CBAM con guía rindió menos, pero entrenó la mitad de las épocas: la caída no se puede atribuir a la guía.',
          apoyo: [
            { valor: '−1,91 pp', nota: 'F1 macro frente a CBAM sin guía; intervalo del 95 % de −2,75 a −1,05' },
            { valor: '19 y 38', nota: 'épocas de entrenamiento con guía y sin guía, por la parada temprana' },
            { valor: '−0,50 pp', nota: 'diferencia en validación si se comparan solo las primeras 19 épocas' }
          ],
          matiz: 'Tampoco se puede descartar un efecto de la guía: con una sola corrida no se separan las dos cosas.'
        },
        {
          tipo: 'conclusion', corto: 'El mejor modelo',
          frase: 'Self-Attention sin guía obtuvo el F1 macro más alto de las siete configuraciones.',
          apoyo: [
            { valor: '97,45 %', nota: 'F1 macro en prueba; también fue el más alto en validación' },
            { valor: '+1,43 pp', nota: 'sobre la CNN convencional; intervalo del 95 % de +0,6 a +2,3' },
            { valor: '62', nota: 'errores en 2.562 imágenes; la CNN cometió 97' }
          ],
          matiz: 'Tiene 69 % más parámetros que la CNN, y su ventaja sobre Self-Attention y Cross-Attention con guía no se distingue de cero.'
        },
        {
          tipo: 'conclusion', corto: 'Los errores',
          frase: 'El error dominante es el granulocito inmaduro, con guía o sin ella.',
          apoyo: [
            { valor: '73 % a 88 %', nota: 'de los errores de cada modelo involucran al granulocito inmaduro' },
            { valor: '18', nota: 'imágenes de prueba que fallan los siete modelos' },
            { valor: '93,55 %', nota: 'sensibilidad del mejor modelo en esa clase, la más baja de las ocho' }
          ],
          matiz: 'La guía cambia el sentido de la confusión con el monocito, pero no cuál es la clase difícil.'
        },
        {
          tipo: 'conclusion', corto: 'Alcance y siguiente paso',
          frase: 'Son resultados de una sola corrida: falta repetir cada par con varias semillas y las mismas épocas.',
          apoyo: [
            { valor: '1', nota: 'semilla por configuración; los intervalos solo cubren el muestreo de imágenes' },
            { valor: '38 % a 58 %', nota: 'de las imágenes de entrenamiento tienen pseudo-máscara válida, según la región' },
            { valor: '0,1', nota: 'único peso de la guía que se probó' }
          ]
        }
      ]
    },
    {
      id: 'anexos', nombre: 'Anexos', enAgenda: true,
      resumen: 'Recall por clase, comparación pareada, atención por región y galerías de errores',
      laminas: [
        { tipo: 'titulo', ante: 'Métricas por clase', titulo: 'Recall por clase y configuración' },
        { tipo: 'titulo', ante: 'Comparación pareada', titulo: 'Cambios al entrenar con guía morfológica' },
        { tipo: 'titulo', ante: 'Guía morfológica', titulo: 'Atención dentro de las regiones celulares' },
        { tipo: 'titulo', ante: 'Errores de clasificación', titulo: 'CNN convencional · sin guía' },
        { tipo: 'titulo', ante: 'Errores de clasificación', titulo: 'CBAM · sin guía' },
        { tipo: 'titulo', ante: 'Errores de clasificación', titulo: 'Self-Attention · sin guía' },
        { tipo: 'titulo', ante: 'Errores de clasificación', titulo: 'Cross-Attention · sin guía' },
        { tipo: 'titulo', ante: 'Errores de clasificación', titulo: 'CBAM · con guía' },
        { tipo: 'titulo', ante: 'Errores de clasificación', titulo: 'Self-Attention · con guía' },
        { tipo: 'titulo', ante: 'Errores de clasificación', titulo: 'Cross-Attention · con guía' }
      ]
    }
  ]
};
