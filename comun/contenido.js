/* Guion de la presentación: secciones, láminas y todo el texto que no sale de los datos.
   Las cifras de las figuras vienen de comun/datos.js. */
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

  /* Regiones que supervisa la guía morfológica. */
  regiones: [
    { id: 'celula', nombre: 'Célula completa', corto: 'Célula' },
    { id: 'nucleo', nombre: 'Núcleo', corto: 'Núcleo' },
    { id: 'citoplasma', nombre: 'Citoplasma', corto: 'Citoplasma' },
    { id: 'contorno', nombre: 'Contorno', corto: 'Contorno' }
  ],
  pieFigura: 'Las cuatro regiones que la guía morfológica enseña a mirar.',

  /* Rutas de la versión anterior que cambiaron de nombre. */
  alias: { evaluacion: 'resultados' },

  /* Hechos de las arquitecturas, tomados del cuaderno. */
  hechos: {
    canales: [3, 16, 32, 64],
    lados: [360, 180, 90, 45],
    posicionesProfundas: 2025,
    posicionesIntermedias: 8100,
    clasesSalida: 8,
    cabezas: 4,
    dimension: 64,
    componentesPorCabeza: 16,
    cbamReduccion: 16,
    cbamOcultas: 4,
    cbamNucleoEspacial: 7,
    consultasMedidas: 128,
    /* Parámetros que añade cada módulo, desglosados desde el código del cuaderno. */
    parametrosModulo: {
      cbam: { red: 512, filtro: 98 },
      self: { consulta: 4160, clave: 4160, valor: 4160, salida: 4160 },
      cross: { consulta: 4160, clave: 2112, valor: 2112, salida: 4160 }
    }
  },

  secciones: [
    { id: 'portada', nombre: 'Portada', enRuta: false, laminas: [{ tipo: 'portada' }] },
    { id: 'agenda', nombre: 'Agenda', enRuta: false, laminas: [{ tipo: 'agenda', titulo: 'Agenda' }] },

    {
      id: 'pregunta', nombre: 'Pregunta', enAgenda: true,
      resumen: '¿Enseñar dónde mirar mejora la clasificación?',
      laminas: [{
        tipo: 'pregunta',
        titulo: '¿Mejora la clasificación si se le enseña al modelo dónde mirar?',
        bajada: 'Siete configuraciones entrenadas desde cero: una CNN base y tres mecanismos de atención, cada uno sin guía y con guía morfológica.',
        nota: 'Cada par comparte datos, inicialización, optimizador y regla de parada, y solo uno de los dos recibe la guía. El número de épocas no se fijó: lo decidió la parada temprana.',
        textos: {
          sin: 'Sin guía', con: 'Con guía',
          sinAtencion: 'No tiene atención que guiar',
          par: 'Un par: la misma arquitectura sin guía y con guía'
        }
      }]
    },

    {
      id: 'datos', nombre: 'Datos', enAgenda: true,
      resumen: '17.074 imágenes de ocho tipos de célula y una partición fija',
      laminas: [{
        tipo: 'datos',
        titulo: '17.074 imágenes en 8 clases, con una partición 70/15/15 fija para todos los modelos',
        nota: 'Conjunto PBC (Acevedo et al., 2020), de un solo laboratorio y un solo equipo. Tiene 17.092 imágenes publicadas; el análisis usa 17.074. No hay identificadores de paciente.',
        textos: { train: 'Entrenamiento', val: 'Validación', test: 'Prueba', imagenes: 'imágenes' }
      }]
    },

    {
      id: 'guia', nombre: 'Guía morfológica', enAgenda: true,
      resumen: 'Pseudo-máscaras y una pérdida auxiliar que orienta la atención',
      laminas: [
        {
          tipo: 'guia-perdida',
          titulo: 'La guía es una pérdida auxiliar: no añade parámetros',
          bajada: 'Premia la atención que cae dentro de una región de la célula, comparada con la que le daría una atención uniforme.',
          nota: 'La pseudo-máscara solo se usa al entrenar. En prueba basta la imagen.',
          textos: {
            formula: ['Pérdida total', 'entropía cruzada', '0,1', 'pérdida de guía'],
            pieMascaras: 'Pseudo-máscaras de una misma imagen de entrenamiento (eosinófilo).',
            panelImagen: 'Imagen',
            queSeGuia: 'Qué atención se supervisa',
            mapeo: [
              { arq: 'CBAM', que: 'El mapa espacial de 45 × 45', region: 'célula completa' },
              { arq: 'Self-Attention', que: 'Las cabezas 1, 2 y 3, a 45 × 45', region: 'núcleo, citoplasma y contorno' },
              { arq: 'Cross-Attention', que: 'Las cabezas 1, 2 y 3, a 90 × 90', region: 'núcleo, citoplasma y contorno' }
            ],
            libre: 'La cuarta cabeza queda libre.'
          }
        }
      ]
    },

    {
      id: 'arquitecturas', nombre: 'Arquitecturas', enAgenda: true,
      resumen: 'CNN base, CBAM, Self-Attention y Cross-Attention multiescala',
      laminas: [{
        tipo: 'modelos',
        titulo: 'Los cuatro modelos comparten el extractor y solo cambian el módulo de atención',
        nota: 'Los cuatro parten de los mismos pesos iniciales. La guía no añade parámetros a ninguno.',
        textos: {
          modelos: [
            { arq: 'cnn', nombre: 'CNN base', detalle: 'Tres bloques convolucionales y un clasificador lineal, sin atención.' },
            { arq: 'cbam', nombre: 'CNN + CBAM', detalle: 'Pondera primero los canales y luego las posiciones del mapa profundo.' },
            { arq: 'self', nombre: 'CNN + Self-Attention', detalle: 'Consulta, clave y valor salen de las mismas 2.025 posiciones del mapa profundo.' },
            { arq: 'cross', nombre: 'CNN + Cross-Attention multiescala', detalle: 'El mapa profundo consulta el detalle del mapa intermedio, de 8.100 posiciones.' }
          ],
          parametros: 'parámetros',
          esquema: {
            entrada: 'Imagen de 360 × 360',
            bloque: 'Bloque',
            operacion: 'Cada bloque: convolución de 3 × 3, ReLU y MaxPool de 2 × 2',
            mapaIntermedio: 'Mapa intermedio',
            mapaProfundo: 'Mapa profundo',
            modulo: 'Módulo de atención',
            sinModulo: 'Sin módulo',
            clasificador: 'LayerNorm, promedio y capa lineal',
            salida: '8 clases'
          }
        }
      }, {
        tipo: 'modulo-cbam',
        titulo: 'CBAM decide primero qué canales destacar y después en qué posiciones',
        bajada: 'Dos compuertas en serie sobre los 64 mapas de 45 × 45 del bloque 3.',
        nota: 'Con guía, la pseudo-máscara de la célula completa orienta el mapa espacial durante el entrenamiento. Basado en Woo y colaboradores (2018).',
        textos: {
          entrada: 'Mapa profundo',
          entradaDetalle: '64 mapas de 45 × 45',
          canal: {
            titulo: 'Qué canales importan',
            resumen: 'Promedio y máximo de cada mapa',
            red: 'Red compartida de 64 → 4 → 64',
            pesos: '64 pesos, uno por canal',
            aplica: 'Cada mapa se multiplica por su peso'
          },
          espacial: {
            titulo: 'Dónde mirar',
            resumen: 'Promedio y máximo entre canales',
            filtro: 'Filtro de 7 × 7',
            pesos: '2.025 pesos, uno por posición',
            aplica: 'Cada posición se multiplica por su peso'
          },
          sigmoide: 'Sigmoide',
          salida: 'Mapa refinado',
          salidaDetalle: 'Pasa al clasificador',
          guia: 'Con guía: la máscara de la célula completa orienta estos pesos',
          parametros: 'parámetros más que la CNN base'
        }
      }, {
        tipo: 'modulo-self',
        titulo: 'Self-Attention deja que cada posición del mapa profundo consulte todo el mapa',
        bajada: 'Consulta, clave y valor salen de las mismas 2.025 posiciones, con cuatro cabezas.',
        nota: 'La fila y la columna se suman antes de calcular consultas y claves; los valores conservan solo los rasgos visuales. Basado en Vaswani y colaboradores (2017).',
        textos: {
          entrada: 'Mapa profundo',
          entradaDetalle: '64 × 45 × 45',
          posiciones: 'Posiciones',
          posicionesDetalle: '2.025 × 64',
          posicion: 'Fila y columna',
          consulta: 'Consultas',
          clave: 'Claves',
          valor: 'Valores',
          porCabeza: '16 componentes por cabeza',
          pesos: 'Pesos de atención',
          pesosDetalle: '2.025 × 2.025 por cabeza; cada fila suma 1',
          combinar: 'Cuatro cabezas concatenadas y proyectadas',
          combinarDetalle: '2.025 × 64',
          residual: 'Se suma a las posiciones de partida',
          clasificador: 'LayerNorm, promedio y capa lineal',
          salida: '8 clases',
          esquema: 'Esquema: una consulta y sus pesos; la intensidad es ilustrativa',
          cabezas: {
            titulo: 'Con guía',
            nombre: 'Cabeza',
            libre: 'Libre, sin supervisión espacial'
          },
          parametros: 'parámetros más que la CNN base'
        }
      }, {
        tipo: 'modulo-cross',
        titulo: 'En Cross-Attention el mapa profundo consulta el detalle del mapa intermedio',
        bajada: 'Cada una de las 2.025 posiciones del bloque 3 consulta las 8.100 posiciones del bloque 2.',
        nota: 'Consultas y claves llevan cada una su fila y columna, de 45 × 45 y de 90 × 90; los valores conservan solo los rasgos visuales del bloque 2.',
        textos: {
          profundo: 'Bloque 3: mapa profundo',
          profundoDetalle: '64 × 45 × 45',
          intermedio: 'Bloque 2: mapa intermedio',
          intermedioDetalle: '32 × 90 × 90',
          consultas: '2.025 consultas',
          claves: '8.100 claves y valores',
          posicion: 'Fila y columna',
          consulta: 'Consultas',
          clave: 'Claves',
          valor: 'Valores',
          porCabeza: '16 componentes por cabeza',
          pesos: 'Pesos de atención',
          pesosDetalle: '2.025 × 8.100 por cabeza; cada fila suma 1',
          combinar: 'Cuatro cabezas concatenadas y proyectadas',
          combinarDetalle: '2.025 × 64',
          residual: 'Se suma al mapa profundo',
          clasificador: 'LayerNorm, promedio y capa lineal',
          salida: '8 clases',
          esquema: 'Esquema: una consulta y sus pesos; la intensidad es ilustrativa',
          cabezas: {
            titulo: 'Con guía, sobre el mapa del bloque 2',
            nombre: 'Cabeza',
            libre: 'Libre, sin supervisión espacial'
          },
          parametros: 'parámetros más que la CNN base'
        }
      }]
    },

    {
      id: 'protocolo', nombre: 'Protocolo', enAgenda: true,
      resumen: 'Una semilla, parada temprana y las mismas imágenes de prueba',
      laminas: [{
        tipo: 'protocolo',
        titulo: 'Una semilla y parada temprana: cada modelo entrenó un número distinto de épocas',
        bajada: 'Épocas entrenadas por cada configuración. La marca señala la mejor época de validación, cuyos pesos se evalúan en prueba.',
        nota: 'Cada par compartió la regla de parada, no el número de épocas.',
        textos: {
          ajustes: [
            ['Optimizador', 'Adam, tasa de aprendizaje 0,001 constante'],
            ['Lote', '64 imágenes de 360 × 360'],
            ['Épocas', 'hasta 100; parada tras 5 sin mejorar el F1 macro de validación'],
            ['Pérdida', 'entropía cruzada ponderada por clase'],
            ['Aumentos', 'volteo horizontal y vertical'],
            ['Semilla', 'una sola'],
            ['Equipo', 'GPU Tesla T4; 4,4 horas en total']
          ],
          epocas: 'épocas', mejor: 'Mejor época de validación', parametros: 'parámetros'
        }
      }]
    },

    {
      id: 'resultados', nombre: 'Resultados', enAgenda: true,
      resumen: 'La atención, las métricas, el mejor modelo y los errores',
      laminas: [
        {
          tipo: 'metricas',
          titulo: 'Self-Attention sin guía obtuvo el valor más alto en las cuatro métricas de prueba',
          bajada: 'Métricas en las 2.562 imágenes de prueba, en %. Precisión, sensibilidad (recall) y F1 son promedios macro de las 8 clases.',
          nota: 'Se eligió por su F1 macro de validación (97,37 %), no por la prueba. Su ventaja sobre Self-Attention y Cross-Attention con guía no se distingue de cero.',
          textos: {
            modelo: 'Modelo', guia: 'Guía', sin: 'Sin guía', con: 'Con guía',
            columnas: ['Exactitud', 'Precisión macro', 'Sensibilidad macro', 'F1 macro'],
            elegido: 'Modelo elegido en validación',
            errores: 'Errores en prueba', de: 'de', f1Val: 'F1 macro en validación', epocas: 'Épocas entrenadas'
          }
        },
        {
          tipo: 'confusion',
          titulo: 'Entre el 73 % y el 88 % de los errores involucran al granulocito inmaduro',
          bajada: 'Matriz de confusión en prueba. Filas: clase real. Columnas: clase predicha.',
          nota: 'El monocito es la clase con menos pseudo-máscaras (35,6 %) y la que más cambia con la guía: su sensibilidad pasa de 96,71 % a 87,32 % en CBAM y de 96,24 % a 90,14 % en Self-Attention, y sube de 92,02 % a 95,31 % en Cross-Attention.',
          textos: {
            selector: 'Modelo',
            real: 'Clase real', predicha: 'Clase predicha',
            parte: 'Errores con granulocito inmaduro',
            de: 'de'
          }
        },
        {
          tipo: 'galeria',
          titulo: 'Tres de estos seis errores los cometen los siete modelos',
          bajada: 'Los seis errores de mayor confianza del modelo elegido en validación, uno por tipo de confusión.',
          nota: 'No son errores típicos: en promedio, los modelos se equivocan con una confianza de 68 % a 74 %.',
          textos: { real: 'Real', predicha: 'Predicha', acierta: 'acierta', falla: 'falla', confianza: 'de confianza', fallan: 'Fallan', de7: 'de 7' }
        }
      ]
    },

    {
      id: 'conclusiones', nombre: 'Conclusiones', enAgenda: true,
      unidad: ['conclusión', 'conclusiones'],
      resumen: 'El mejor modelo, la clase difícil y el efecto de la guía',
      laminas: [
        {
          tipo: 'conclusion', corto: 'El mejor modelo',
          frase: 'La atención mejoró el desempeño de la CNN, especialmente con Self-Attention sin guía.',
          apoyo: [
            { valor: '97,45 %', nota: 'F1 macro en prueba de Self-Attention sin guía, el más alto; la CNN base obtuvo 96,02 %' },
            { valor: '97 → 62', nota: 'errores en las mismas 2.562 imágenes de prueba, una reducción de aproximadamente 36 %' }
          ],
          matiz: 'El resultado corresponde a la arquitectura evaluada. Para determinar cuánto aporta el número de cabezas habría que comparar distintas cantidades dentro del mismo modelo.'
        },
        {
          tipo: 'conclusion', corto: 'La clase difícil',
          frase: 'El granulocito inmaduro fue la clase más difícil de reconocer.',
          apoyo: [
            { valor: '5 de 7', nota: 'configuraciones en las que tiene el menor F1; en las otras dos queda segundo, después del monocito' },
            { valor: '14 y 11', nota: 'granulocitos inmaduros que Self-Attention sin guía clasificó como monocitos y como neutrófilos' }
          ],
          matiz: 'Una posible explicación es que la clase reúne células en distintas etapas de maduración: algunas se parecen a los monocitos por la forma curva del núcleo y otras comparten la granulación de los neutrófilos. Para distinguirlas, el modelo necesita combinar la forma del núcleo, la textura de la cromatina y el aspecto del citoplasma.'
        },
        {
          tipo: 'conclusion', corto: 'Tres clases parecidas',
          frase: 'El granulocito inmaduro, entre el monocito y el neutrófilo',
          fotos: [
            { src: 'img/conclusion-monocito.jpg', nombre: 'Monocito' },
            { src: 'img/conclusion-granulocito.jpg', nombre: 'Granulocito inmaduro' },
            { src: 'img/conclusion-neutrofilo.jpg', nombre: 'Neutrófilo' }
          ]
        },
        {
          tipo: 'conclusion', corto: 'La guía',
          frase: 'La guía morfológica cambió dónde miraban los modelos, con efectos distintos en la clasificación.',
          apoyo: [
            { valor: '26,49 % → 43,02 %', nota: 'atención de Self-Attention dentro del núcleo, en las 17 imágenes de validación con máscara nuclear aceptada' },
            { valor: '97,45 % → 96,99 %', nota: 'F1 macro de Self-Attention en prueba' },
            { valor: '96,85 % → 97,06 %', nota: 'F1 macro de Cross-Attention, una mejora pequeña' },
            { valor: '96,26 % → 94,35 %', nota: 'F1 macro de CBAM' }
          ],
          matiz: 'La máscara señala dónde mirar; el modelo todavía tiene que aprender qué detalles de esa región distinguen a una clase de otra. Además, la disponibilidad de pseudo-máscaras válidas varió entre clases, por lo que la guía fue desigual durante el entrenamiento.'
        }
      ]
    },

    {
      id: 'anexos', nombre: 'Anexos', enAgenda: true,
      resumen: 'Sensibilidad por clase, cambios por clase, aciertos pareados y curvas',
      laminas: [
        {
          tipo: 'anexo-recall',
          titulo: 'El granulocito inmaduro tiene la sensibilidad más baja en seis de los siete modelos',
          bajada: 'Sensibilidad (recall) por clase en prueba, en %.',
          textos: { clase: 'Clase', sin: 'Sin guía', con: 'Con guía', masBaja: 'Valor más bajo de cada modelo' }
        },
        {
          tipo: 'anexo-f1clase',
          titulo: 'Con guía, el F1 de CBAM baja en siete de las ocho clases',
          bajada: 'Cambio de F1 por clase al añadir la guía, en puntos porcentuales.',
          textos: { baja: 'Baja', sube: 'Sube' }
        },
        {
          tipo: 'anexo-pareados',
          titulo: 'Con guía, CBAM pierde 72 aciertos y gana 34',
          bajada: 'Imágenes de prueba según qué modelo del par acierta.',
          nota: 'En Self-Attention son 40 y 25; en Cross-Attention, 23 y 28.',
          textos: {
            columnas: ['Ambos aciertan', 'Solo acierta sin guía', 'Solo acierta con guía', 'Ambos fallan', 'Cambio de exactitud (pp)']
          }
        },
        {
          tipo: 'anexo-curvas',
          titulo: 'Las curvas de validación oscilan más que el efecto que se quiere medir',
          bajada: 'F1 macro de validación por época, por arquitectura.',
          nota: 'Desde la época 6, el F1 de validación cambia en promedio 1,19 pp de una época a la siguiente. Los efectos de la guía en Self-Attention y Cross-Attention son de −0,47 y +0,21 pp.',
          textos: { ejeX: 'Época', ejeY: 'F1 macro de validación (%)', mejor: 'Mejor época' }
        }
      ]
    }
  ]
};
