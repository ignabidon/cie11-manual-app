/**
 * Expresiones de uso común y los códigos que conviene mostrar primero.
 * Son ayuda de búsqueda de la app, no contenido de la OMS ni sugerencias de diagnóstico.
 * `npm run check:search` comprueba que cada código exista y que cada expresión lo encuentre.
 */
export const SEARCH_PHRASES: ReadonlyArray<{ codes: string[]; phrases: string[] }> = [
  // Miedos y ansiedad
  {
    codes: ['6B03'],
    phrases: [
      'miedo a volar',
      'miedo a los aviones',
      'miedo a los perros',
      'miedo a los animales',
      'miedo a las agujas',
      'miedo a las inyecciones',
      'miedo a la oscuridad',
      'miedo a las tormentas',
    ],
  },
  {
    codes: ['6B04'],
    phrases: ['miedo a hablar en público', 'miedo escénico', 'timidez extrema', 'miedo a la gente'],
  },
  { codes: ['6B02'], phrases: ['miedo a salir a la calle', 'miedo a los lugares abiertos'] },
  { codes: ['6B05'], phrases: ['miedo a separarse de los padres', 'miedo a separarse de la madre'] },
  { codes: ['6B23', 'MG24'], phrases: ['miedo a estar enfermo', 'miedo a las enfermedades'] },
  { codes: ['MB23.H', '6B01'], phrases: ['ataque de nervios', 'crisis de nervios', 'crisis de pánico'] },
  {
    codes: ['QD85'],
    phrases: ['quemado del trabajo', 'estar quemado del trabajo', 'agotamiento laboral', 'desgaste laboral'],
  },

  // Ánimo y pensamiento
  { codes: ['6E20'], phrases: ['baby blues', 'tristeza posparto'] },
  { codes: ['6A60', '6A61'], phrases: ['bipolaridad', 'maníaco depresivo', 'trastorno maníaco depresivo'] },
  { codes: ['MB27.20'], phrases: ['escucha voces', 'escuchar voces', 'oye voces', 'voces en la cabeza'] },
  { codes: ['MB27.27'], phrases: ['ve cosas que no existen', 've cosas que no están', 'ver cosas que no existen'] },
  { codes: ['MB26.07'], phrases: ['cree que lo persiguen', 'cree que la persiguen', 'manía persecutoria'] },
  { codes: ['MB26.06'], phrases: ['celos enfermizos', 'celos patológicos', 'celos delirantes'] },
  { codes: ['MB26.A'], phrases: ['quiere morirse', 'quiere morir', 'ganas de morir', 'quiere matarse'] },
  {
    codes: ['MB23.E'],
    phrases: [
      'autolesiones',
      'autolesión',
      'se corta',
      'se corta los brazos',
      'cortes en los brazos',
      'cutting',
      'se lastima a propósito',
    ],
  },
  { codes: ['6B61'], phrases: ['no recuerda quién es', 'no sabe quién es'] },
  { codes: ['6B64'], phrases: ['doble personalidad'] },
  { codes: ['6B24'], phrases: ['acumulador', 'acumulación compulsiva', 'acumulador compulsivo', 'junta basura'] },
  { codes: ['6B20'], phrases: ['limpieza compulsiva', 'se lava las manos todo el tiempo'] },
  { codes: ['6B25.1'], phrases: ['se arranca la piel', 'se arranca las costras'] },
  { codes: ['6B25.Y'], phrases: ['se come las uñas', 'comerse las uñas'] },
  { codes: ['6C73'], phrases: ['ataques de ira', 'ataques de furia', 'explosiones de ira'] },
  { codes: ['6C71'], phrases: ['robar compulsivamente', 'robo compulsivo', 'roba sin necesidad'] },

  // Infancia y desarrollo
  {
    codes: ['6A05'],
    phrases: ['nene inquieto', 'niño inquieto', 'no presta atención', 'falta de atención', 'le cuesta concentrarse'],
  },
  { codes: ['6A03'], phrases: ['problemas de aprendizaje', 'dificultades de aprendizaje'] },
  { codes: ['MG44.10'], phrases: ['retraso madurativo'] },

  // Adicciones y consumo
  { codes: ['6C50.1', '6C50'], phrases: ['apuestas online', 'apuestas en línea', 'adicción a las apuestas online'] },
  {
    codes: ['6C51'],
    phrases: ['adicción a los videojuegos', 'adicción a los jueguitos', 'adicción a la play'],
  },
  {
    codes: ['6C5Y'],
    phrases: [
      'adicción al celular',
      'adicción al teléfono',
      'adicción a internet',
      'adicción a las redes sociales',
      'adicción a las pantallas',
    ],
  },
  { codes: ['6C7Y'], phrases: ['adicción a las compras'] },
  {
    codes: ['6C72'],
    phrases: ['adicción al sexo', 'adicción a la pornografía', 'adicción al porno', 'hipersexualidad'],
  },
  { codes: ['6C40.3'], phrases: ['borrachera', 'borracho', 'coma alcohólico'] },
  { codes: ['6C40.4'], phrases: ['abstinencia alcohólica', 'abstinencia de alcohol'] },
  { codes: ['6C4Z'], phrases: ['adicción a las drogas', 'drogadicción', 'drogadicto'] },
  { codes: ['6C41'], phrases: ['marihuana', 'porro', 'consumo de marihuana', 'consumo problemático de marihuana'] },
  { codes: ['6C45'], phrases: ['paco', 'pasta base', 'adicción al paco'] },
  {
    codes: ['6C44'],
    phrases: ['pastillas para dormir', 'adicción a las pastillas', 'adicción a los tranquilizantes', 'adicción al clonazepam'],
  },
  { codes: ['6C4A', 'QA13'], phrases: ['dejar de fumar', 'adicción al cigarrillo', 'adicción al tabaco'] },

  // Alimentación y sueño
  {
    codes: ['6B82'],
    phrases: ['comer compulsivo', 'come compulsivamente', 'come de más', 'come sin parar', 'atracones de comida'],
  },
  { codes: ['6B81'], phrases: ['se provoca el vómito', 'se provoca vómitos', 'vomita a propósito'] },
  { codes: ['6B84'], phrases: ['come tierra', 'come cosas que no son comida'] },
  { codes: ['MG43.40', 'MG43.7'], phrases: ['no quiere comer', 'rechaza la comida'] },
  { codes: ['7A00', '7A01'], phrases: ['no puede dormir', 'no duerme', 'problemas para dormir'] },
  { codes: ['MG42', '7A2Z'], phrases: ['duerme mucho', 'sueño excesivo', 'mucho sueño', 'sueño de día'] },

  // Esfínteres
  {
    codes: ['6C00', 'MB2A.1'],
    phrases: ['se hace pis en la cama', 'moja la cama', 'se orina en la cama', 'se hace pis dormido'],
  },
  { codes: ['MF50.2'], phrases: ['se hace pis', 'se orina encima', 'no aguanta el pis', 'pérdida de orina'] },
  { codes: ['ME07', '6C01'], phrases: ['se hace caca', 'se hace caca encima'] },

  // Sexualidad y género
  { codes: ['HA60', 'HA61'], phrases: ['transexualidad', 'transexual'] },
  { codes: ['HA01.1'], phrases: ['no logra una erección', 'no se le para', 'problemas de erección'] },
  { codes: ['HA03.0'], phrases: ['acaba rápido', 'acaba muy rápido', 'eyacula rápido'] },
  { codes: ['HA02.0'], phrases: ['no llega al orgasmo', 'no puede llegar al orgasmo'] },
  { codes: ['HA00'], phrases: ['falta de deseo sexual', 'sin deseo sexual', 'frigidez'] },
  {
    codes: ['HA20', 'GA12'],
    phrases: ['dolor al tener relaciones', 'dolor al tener relaciones sexuales', 'dolor en las relaciones sexuales'],
  },

  // Vínculos y violencia
  {
    codes: ['QE51.1', 'PJ20', 'PJ22'],
    phrases: ['violencia de género', 'violencia de pareja', 'violencia doméstica', 'maltrato de la pareja'],
  },
  { codes: ['PJ20', 'PJ21', 'PJ22'], phrases: ['maltrato infantil', 'violencia familiar'] },
  { codes: ['PJ21', 'QE82.1'], phrases: ['abuso sexual infantil', 'abuso infantil'] },
  { codes: ['QE82.2', 'PJ22'], phrases: ['acoso escolar'] },
  { codes: ['QD71.0'], phrases: ['persona sin hogar', 'situación de calle', 'vive en la calle'] },

  // Huesos, músculos y articulaciones
  { codes: ['FA01'], phrases: ['artrosis de rodilla'] },
  { codes: ['FA00'], phrases: ['artrosis de cadera'] },
  { codes: ['FA02'], phrases: ['artrosis de manos', 'artrosis en los dedos'] },
  { codes: ['ME84.2'], phrases: ['dolor de cintura', 'dolor en la cintura'] },
  { codes: ['FA70.0'], phrases: ['joroba'] },
  { codes: ['NC93.3'], phrases: ['rotura de meniscos', 'meniscos', 'rotura de menisco'] },
  { codes: ['NC93.62', 'NC93.63'], phrases: ['ligamentos cruzados', 'rotura de ligamentos cruzados'] },
  { codes: ['NC13.0'], phrases: ['hombro dislocado', 'hombro salido', 'se le salió el hombro'] },
  { codes: ['NC72', 'NC72.2'], phrases: ['quebradura de cadera', 'fractura de cadera', 'cadera rota'] },
  { codes: ['NC53'], phrases: ['quebradura de muñeca', 'muñeca rota'] },
  { codes: ['NC12'], phrases: ['quebradura de brazo', 'brazo roto'] },
  { codes: ['NC92'], phrases: ['quebradura de pierna', 'pierna rota', 'quebradura de tobillo', 'tobillo roto'] },

  // Corazón, circulación y cerebro
  { codes: ['JA23', 'JA24', 'JA20'], phrases: ['presión alta en el embarazo', 'hipertensión en el embarazo'] },
  { codes: ['5C80.1'], phrases: ['triglicéridos altos', 'triglicéridos elevados'] },
  { codes: ['BC45'], phrases: ['corazón grande', 'corazón agrandado'] },
  { codes: ['BD74.1'], phrases: ['várices', 'várices en las piernas'] },
  { codes: ['BD74'], phrases: ['mala circulación', 'mala circulación en las piernas'] },
  { codes: ['BD71'], phrases: ['coágulo en la pierna', 'trombosis en la pierna'] },
  { codes: ['8B20', '8B11', '8B00'], phrases: ['derrame cerebral', 'ataque cerebral'] },
  { codes: ['BA21', 'MB48'], phrases: ['mareos al levantarse', 'mareo al pararse', 'se marea al levantarse'] },
  { codes: ['8B60.0'], phrases: ['ela'] },
  { codes: ['NA00', 'NA07'], phrases: ['golpe en la cabeza'] },
  { codes: ['1C81'], phrases: ['polio'] },

  // Respiración, nariz y garganta
  { codes: ['CA00'], phrases: ['resfrío', 'resfrío común'] },
  { codes: ['MD11.9'], phrases: ['nariz tapada', 'congestión de nariz'] },
  { codes: ['MD20'], phrases: ['sangrado de nariz', 'le sangra la nariz', 'sangre por la nariz'] },
  { codes: ['CB01'], phrases: ['líquido en los pulmones', 'agua en los pulmones'] },
  { codes: ['RA02'], phrases: ['covid persistente', 'covid prolongado', 'secuelas de covid'] },

  // Digestivo y boca
  { codes: ['ME01'], phrases: ['panza hinchada', 'hinchazón de panza', 'hinchazón abdominal'] },
  { codes: ['MD81'], phrases: ['dolor de panza', 'dolor de barriga', 'dolor de vientre'] },
  { codes: ['ME05.0'], phrases: ['no puede ir de cuerpo', 'no puede hacer caca', 'no va de cuerpo'] },
  { codes: ['ME24.A3', 'ME24.A4'], phrases: ['sangre en la caca', 'sangre en la materia fecal', 'caca con sangre'] },
  { codes: ['DA22'], phrases: ['reflujo', 'reflujo ácido'] },
  { codes: ['DB92', 'DB94.0'], phrases: ['hígado graso'] },
  { codes: ['DA01.10', 'DA01.15'], phrases: ['llagas en la boca'] },
  { codes: ['DA0B'], phrases: ['encías inflamadas', 'encías hinchadas', 'sangrado de encías'] },
  { codes: ['ME10.1'], phrases: ['piel amarilla'] },

  // Riñón, vías urinarias y genitales masculinos
  { codes: ['MF50.7', 'GC08'], phrases: ['ardor al orinar', 'arde al orinar', 'le arde al hacer pis'] },
  { codes: ['MF55', 'MF50.0'], phrases: ['orina mucho', 'orina a cada rato', 'hace pis a cada rato'] },
  { codes: ['GA90'], phrases: ['próstata agrandada', 'agrandamiento de próstata'] },
  { codes: ['GB02'], phrases: ['testículo inflamado', 'testículos inflamados'] },

  // Metabolismo
  { codes: ['5A41'], phrases: ['azúcar baja', 'bajón de azúcar', 'baja de azúcar'] },
  { codes: ['5B57'], phrases: ['falta de vitamina D', 'vitamina D baja'] },
  { codes: ['5B5F'], phrases: ['falta de vitamina B12', 'vitamina B12 baja'] },

  // Piel, ojos y oídos
  { codes: ['1G00'], phrases: ['piojos', 'piojos en la cabeza'] },
  { codes: ['1F23.10'], phrases: ['hongos vaginales', 'candidiasis vaginal', 'hongos en la vagina'] },
  { codes: ['ED80'], phrases: ['granos', 'granos en la cara'] },
  { codes: ['2F20'], phrases: ['lunares', 'lunar'] },
  { codes: ['EH90'], phrases: ['escaras', 'escara'] },
  { codes: ['PA75'], phrases: ['mordedura de perro', 'lo mordió un perro'] },
  { codes: ['9D00.0'], phrases: ['no ve bien de lejos', 'no ve de lejos'] },
  { codes: ['9D00.3', '9D00.1'], phrases: ['no ve bien de cerca', 'no ve de cerca'] },
  { codes: ['9D44'], phrases: ['daltonismo', 'daltónico'] },
  { codes: ['MC41'], phrases: ['zumbido en los oídos', 'zumbido de oídos'] },
  {
    codes: ['AB54'],
    phrases: ['pérdida de audición por la edad', 'sordera por la edad', 'sordera de la vejez'],
  },
  { codes: ['MA01'], phrases: ['ganglios inflamados', 'ganglios hinchados'] },

  // Embarazo, ginecología y recién nacidos
  { codes: ['JA60'], phrases: ['náuseas en el embarazo', 'vómitos en el embarazo'] },
  { codes: ['JA00.0'], phrases: ['perdió un embarazo', 'pérdida de un embarazo', 'perdió el embarazo'] },
  {
    codes: ['GA20.0'],
    phrases: ['no le viene la menstruación', 'no le viene', 'falta de menstruación'],
  },
  { codes: ['2E86.0'], phrases: ['miomas', 'mioma', 'miomas en el útero'] },
  { codes: ['GA31'], phrases: ['no puede quedar embarazada', 'no queda embarazada'] },
  { codes: ['DD93.1'], phrases: ['cólicos del bebé', 'cólicos del lactante'] },
];

/** Palabras de uso común y la que usa la CIE-11, para reemplazarlas en cualquier búsqueda. */
export const WORD_SYNONYMS: Readonly<Record<string, string>> = {
  artrosis: 'osteoartritis',
  caca: 'heces',
  pulmonia: 'neumonia',
  quebradura: 'fractura',
  quebraduras: 'fractura',
  resfrio: 'resfriado',
};
