/* PROJECT 75 — datos predeterminados (todo local, sin recursos externos) */
'use strict';
window.P70 = window.P70 || {};

P70.APP_VERSION = '1.4.0';
P70.PROGRAM_START = '2026-12-01';
P70.CYCLE1_START = '2026-11-30'; // lunes de la semana del 1 de diciembre

/* Tipos de carga */
P70.LOAD_TYPES = {
  total:   { label: 'Peso total de barra', short: 'total' },
  side:    { label: 'Peso por lado', short: '/lado' },
  db:      { label: 'Peso por mancuerna', short: '/manc.' },
  machine: { label: 'Peso de máquina', short: 'máq.' },
  bw:      { label: 'Peso corporal', short: 'PC' },
  assist:  { label: 'Peso de asistencia', short: 'asist.' },
  time:    { label: 'Tiempo (segundos)', short: 's' }
};

function ex(id, name, sets, reps, rest, restText, loadType, region, equip, extra) {
  return Object.assign({ id, name, sets, reps, rest, restText, loadType, region, equip }, extra || {});
}

var P70_WARM_B = '5-8 min: círculos de hombro, rotación torácica, aperturas con banda o sin peso, muñecas y escápulas.';
var P70_WARM_C = '5-8 min: círculos de hombro, rotación torácica, retracciones escapulares, cuelgue o estiramiento de dorsal y cadera.';
P70.WARMUPS = { B: P70_WARM_B, C: P70_WARM_C };

/* Rutina base. sets = volumen objetivo de semanas 3 y 4 */
P70.DEFAULT_TEMPLATES = {
  A: {
    id: 'A', focus: 'Cuádriceps, aductores, pantorrilla y core (anti-extensión).', dow: 3, name: 'Pierna anterior y abdomen', short: 'Pierna anterior',
    mobility: '5-8 min: tobillos, cadera y sentadilla profunda asistida.',
    cardio: false,
    exercises: [
      ex('hack_squat', 'Hack squat', 3, '8-12', 120, '120 s', 'machine', 'lower', 'machine'),
      ex('prensa_45', 'Prensa 45°', 3, '10-12', 120, '120 s', 'side', 'lower', 'plates'),
      ex('sentadilla_bulgara', 'Sentadilla búlgara', 3, '8-10', 120, '90-120 s', 'db', 'lower', 'dumbbell', { perSide: true }),
      ex('extension_cuadriceps', 'Extensión de cuádriceps', 3, '12-15', 60, '60 s', 'machine', 'lower', 'machine'),
      ex('aductores', 'Aductores en máquina', 2, '12-15', 60, '60 s', 'machine', 'lower', 'machine'),
      ex('gemelos', 'Elevación de gemelos', 3, '12-15', 60, '60 s', 'machine', 'lower', 'machine'),
      ex('plancha', 'Plancha abdominal', 3, '30-45', 60, '60 s', 'time', 'core', 'bodyweight')
    ]
  },
  B: {
    id: 'B', focus: 'Pecho, hombro anterior y lateral, y tríceps.', dow: 4, name: 'Pecho, hombro y tríceps', short: 'Pecho · hombro · tríceps',
    mobility: P70_WARM_B, cardio: true,
    exercises: [
      ex('press_inclinado', 'Press inclinado con barra', 3, '8-10', 120, '120 s', 'side', 'upper', 'barbell'),
      ex('press_plano', 'Press plano con barra', 3, '8-10', 120, '120 s', 'side', 'upper', 'barbell'),
      ex('pec_deck', 'Pec deck', 3, '12-15', 60, '60 s', 'machine', 'upper', 'machine'),
      ex('fondos', 'Fondos asistidos', 2, '8-12', 90, '90 s', 'assist', 'upper', 'assist'),
      ex('press_hombro_mancuernas', 'Press de hombro con mancuernas', 2, '10-12', 90, '90 s', 'db', 'upper', 'dumbbell'),
      ex('elevaciones_laterales', 'Elevaciones laterales', 3, '12-15', 60, '60 s', 'db', 'upper', 'dumbbell'),
      ex('extension_triceps_polea', 'Extensión de tríceps en polea', 2, '10-15', 60, '60 s', 'machine', 'upper', 'machine')
    ]
  },
  C: {
    id: 'C', focus: 'Espalda (dorsal y espalda media), hombro posterior y lateral, y bíceps.', dow: 6, name: 'Espalda, hombro y bíceps', short: 'Espalda · hombro · bíceps',
    mobility: P70_WARM_C, cardio: true,
    exercises: [
      ex('jalon_neutro', 'Jalón al pecho agarre neutro', 3, '8-12', 120, '120 s', 'machine', 'upper', 'machine'),
      ex('remo_pecho_apoyado', 'Remo con pecho apoyado', 3, '10-12', 120, '90-120 s', 'machine', 'upper', 'machine'),
      ex('remo_unilateral', 'Remo unilateral', 3, '10', 90, '90 s', 'db', 'upper', 'dumbbell', { perSide: true }),
      ex('reverse_pec_deck', 'Reverse pec deck', 2, '12-15', 60, '60 s', 'machine', 'upper', 'machine'),
      ex('elevaciones_laterales', 'Elevaciones laterales', 3, '12-15', 60, '60 s', 'db', 'upper', 'dumbbell'),
      ex('curl_inclinado', 'Curl inclinado', 3, '10-12', 60, '60 s', 'db', 'upper', 'dumbbell'),
      ex('curl_martillo', 'Curl martillo', 2, '10-12', 60, '60 s', 'db', 'upper', 'dumbbell')
    ]
  },
  D: {
    id: 'D', focus: 'Femorales, glúteos, pantorrilla y core (anti-rotación).', dow: 0, name: 'Pierna posterior y abdomen', short: 'Pierna posterior',
    mobility: '5-8 min: cadera, femorales y rotación torácica.',
    cardio: false,
    exercises: [
      ex('peso_muerto_rumano', 'Peso muerto rumano', 3, '8-10', 120, '120 s', 'side', 'lower', 'barbell'),
      ex('curl_femoral_sentado', 'Curl femoral sentado', 3, '10-12', 90, '90 s', 'machine', 'lower', 'machine'),
      ex('desplante_largo', 'Desplante largo', 3, '10', 120, '90-120 s', 'db', 'lower', 'dumbbell', { perSide: true }),
      ex('curl_femoral_acostado', 'Curl femoral acostado', 2, '12-15', 60, '60 s', 'machine', 'lower', 'machine'),
      ex('gemelos', 'Elevación de gemelos', 3, '12-15', 60, '60 s', 'machine', 'lower', 'machine'),
      ex('pallof', 'Press Pallof', 2, '12', 60, '60 s', 'machine', 'core', 'machine', { perSide: true }),
      ex('elevacion_piernas', 'Elevación de piernas', 3, '10-15', 60, '60 s', 'bw', 'core', 'bodyweight')
    ]
  }
};

/* Tipos de semana (fases). 1-4 = ciclo de retorno original; 5-6 = fuerza y descarga */
P70.PHASES = {
  1: { name: 'Readaptación', rir: '3-4', rirMin: 3, setsRule: 'two',
       goal: 'Volver a moverte con técnica limpia y terminar con energía de sobra.',
       tips: ['Dos series efectivas por ejercicio.', 'Deja 3-4 repeticiones en reserva.', 'Prioriza técnica y movilidad.', 'No entrenes al fallo.'] },
  2: { name: 'Recuperación', rir: '3', rirMin: 3, setsRule: 'twoThree',
       goal: 'Recuperar capacidad de trabajo: sube cargas solo si la técnica es sólida.',
       tips: ['Dos o tres series por ejercicio, sin superar las programadas.', 'Deja 3 repeticiones en reserva.', 'Incrementa cargas solo cuando sea conveniente.'] },
  3: { name: 'Hipertrofia · progresión', rir: '2-3', rirMin: 2, setsRule: 'full',
       goal: 'Sumar estímulo con sobrecarga progresiva: más repeticiones o más carga.',
       tips: ['Completa las series establecidas.', 'Deja 2-3 repeticiones en reserva.', 'Aplica sobrecarga progresiva.'] },
  4: { name: 'Consolidación', rir: '1-2', rirMin: 1, setsRule: 'full',
       goal: 'Consolidar lo ganado: mejora cargas o repeticiones sin buscar máximos.',
       tips: ['Completa las series establecidas.', 'Deja 1-2 repeticiones en reserva.', 'Mejora cargas o repeticiones.', 'No hagas pruebas de peso máximo.'] },
  5: { name: 'Fuerza', rir: '2', rirMin: 2, setsRule: 'full', strength: true,
       goal: 'Fuerza: en los ejercicios básicos, menos repeticiones con más carga y descansos largos.',
       tips: ['Básicos: 5-8 repeticiones (6-8 por lado en unilaterales), descanso de 150-180 s.', 'Aislamientos: mismo rango de siempre.', 'Deja 2 repeticiones en reserva; sin pruebas de máximo.', 'La técnica manda: si se rompe, baja la carga.'] },
  6: { name: 'Descarga', rir: '4', rirMin: 4, setsRule: 'deload',
       goal: 'Recuperar: la mitad de las series y cargas más ligeras para llegar fresco al siguiente ciclo.',
       tips: ['La mitad de las series programadas (redondeado hacia arriba).', 'Cargas aprox. 10-20% más ligeras que la semana anterior.', 'Deja unas 4 repeticiones en reserva.', 'No busques récords: sal mejor de lo que entraste.'] }
};
P70.PHASE_ORDER = [1, 2, 3, 4, 5, 6];
P70.RETURN_PLAN = [1, 2, 3, 4];
P70.COMPOUND_IDS = ['hack_squat', 'prensa_45', 'sentadilla_bulgara', 'press_inclinado', 'press_plano', 'fondos', 'press_hombro_mancuernas',
  'jalon_neutro', 'remo_pecho_apoyado', 'remo_unilateral', 'peso_muerto_rumano', 'desplante_largo'];

P70.CARDIO = {
  costal: {
    label: 'Costal de boxeo',
    desc: '5 rounds de 2 min · 1 min de recuperación activa · intensidad moderada · técnica, desplazamientos y coordinación.',
    phases: (function () { var p = []; for (var i = 1; i <= 5; i++) { p.push({ label: 'Round ' + i, secs: 120, kind: 'work', round: i }); p.push({ label: 'Recuperación activa', secs: 60, kind: 'rest', round: i }); } return p; })()
  },
  airbike: {
    label: 'Air Bike',
    desc: '3 min suaves · 10 min moderados · 2 min suaves.',
    phases: [ { label: 'Suave', secs: 180, kind: 'rest' }, { label: 'Moderado', secs: 600, kind: 'work' }, { label: 'Suave', secs: 120, kind: 'rest' } ]
  }
};

P70.DEFAULT_HABITS = [
  { id: 'creatina', label: 'Creatina', time: '7:00 am', cat: 'supp' },
  { id: 'desayuno', label: 'Desayuno', time: '7:30 am', cat: 'meal' },
  { id: 'colacion_am', label: 'Manzana o colación matutina', time: '10:30 am', cat: 'meal' },
  { id: 'comida', label: 'Comida', time: '1:00 pm', cat: 'meal' },
  { id: 'colacion_pre', label: 'Colación preentrenamiento', time: '5:30 pm', cat: 'meal', naOnRest: true },
  { id: 'entreno', label: 'Entrenamiento programado', time: '7:00 pm', cat: 'training', trainingOnly: true },
  { id: 'batido', label: 'Batido de proteína', time: 'Al terminar', cat: 'meal', naOnRest: true },
  { id: 'cena', label: 'Cena ligera', time: '9:30-10:00 pm', cat: 'meal' },
  { id: 'dormir', label: 'Dormir', time: '11:00 pm', cat: 'sleep' }
];

/* Frases: originales y estoicas (traducciones propias) */
P70.QUOTES = [
  { t: 'Disciplina antes que intensidad.', a: '' },
  { t: 'Lo que se interpone en el camino se convierte en el camino.', a: 'Marco Aurelio, Meditaciones 5.20' },
  { t: 'Constancia antes que ego.', a: '' },
  { t: 'No discutas más sobre cómo debe ser un hombre bueno. Sé uno.', a: 'Marco Aurelio, Meditaciones 10.16' },
  { t: 'Progreso antes que perfección.', a: '' },
  { t: 'Al amanecer, si te cuesta levantarte, piensa: me levanto para hacer el trabajo de un ser humano.', a: 'Marco Aurelio, Meditaciones 5.1' },
  { t: 'No necesitas demostrarlo hoy; necesitas construirlo todos los días.', a: '' },
  { t: 'El alma se tiñe del color de sus pensamientos.', a: 'Marco Aurelio, Meditaciones 5.16' },
  { t: 'La disciplina también consiste en saber recuperarte.', a: '' },
  { t: 'Si no es correcto, no lo hagas; si no es verdad, no lo digas.', a: 'Marco Aurelio, Meditaciones 12.17' },
  { t: 'La fuerza se recupera repetición a repetición.', a: '' },
  { t: 'Muy poco se necesita para vivir bien; todo está dentro de ti, en tu forma de pensar.', a: 'Marco Aurelio, Meditaciones 7.67' },
  { t: 'Entrena con intención, recupera con la misma seriedad.', a: '' },
  { t: 'Haz cada acción como si fuera la última de tu vida.', a: 'Marco Aurelio, Meditaciones 2.5' },
  { t: 'Lo que haces hoy es la base de lo que levantas mañana.', a: '' },
  { t: 'Sufrimos más en la imaginación que en la realidad.', a: 'Séneca, Cartas a Lucilio 13' },
  { t: 'La técnica primero; la carga llega después.', a: '' },
  { t: 'No es que tengamos poco tiempo, es que perdemos mucho.', a: 'Séneca, Sobre la brevedad de la vida 1' },
  { t: 'Un buen día de descanso también es parte del plan.', a: '' },
  { t: 'Ningún viento es favorable para quien no sabe a qué puerto se dirige.', a: 'Séneca, Cartas a Lucilio 71' },
  { t: 'El cuerpo recuerda. Dale tiempo y constancia.', a: '' },
  { t: 'Mientras se aplaza, la vida pasa.', a: 'Séneca, Cartas a Lucilio 1' },
  { t: 'Cuatro días a la semana, todas las semanas.', a: '' },
  { t: 'El fuego prueba al oro; la adversidad, a los fuertes.', a: 'Séneca, Sobre la providencia 5' },
  { t: 'La paciencia también se entrena.', a: '' },
  { t: 'Empieza a vivir de inmediato.', a: 'Séneca, Cartas a Lucilio 101' },
  { t: 'Sin prisa, sin pausa.', a: '' },
  { t: 'Parte de sanar es querer sanar.', a: 'Séneca, Fedra' },
  { t: 'Cumple lo básico, todos los días.', a: '' },
  { t: 'No nos perturban las cosas, sino las opiniones que tenemos de ellas.', a: 'Epicteto, Enquiridión 5' },
  { t: 'El progreso sostenible gana a largo plazo.', a: '' },
  { t: 'Nada grande nace de repente, ni siquiera la uva o el higo.', a: 'Epicteto, Discursos 1.15' },
  { t: 'Hoy suma. Aunque sea poco, suma.', a: '' },
  { t: 'Primero dite a ti mismo quién quieres ser; después haz lo que tengas que hacer.', a: 'Epicteto, Discursos 3.23' },
  { t: 'Come, duerme, entrena, repite.', a: '' },
  { t: '¿Cuánto tiempo más esperarás para exigirte lo mejor de ti?', a: 'Epicteto, Enquiridión 51' },
  { t: 'La meta son 70 kg de músculo, no de prisa.', a: '' },
  { t: 'Unas cosas dependen de nosotros y otras no. Ocúpate de las primeras.', a: 'Epicteto, Enquiridión 1' },
  { t: 'Haz la serie bien antes de hacerla pesada.', a: '' },
  { t: 'Toda capacidad crece con su práctica: se aprende a caminar caminando y a correr corriendo.', a: 'Epicteto, Discursos 2.18' },
  { t: 'El ego no cuenta repeticiones; la libreta sí.', a: '' },
  { t: 'Si haces algo bueno con esfuerzo, el esfuerzo pasa y el bien permanece.', a: 'Musonio Rufo' },
  { t: 'Recuperar es volver más fuerte, no volver de golpe.', a: '' },
  { t: 'El bienestar se alcanza poco a poco, pero no es poca cosa.', a: 'Zenón de Citio (según Diógenes Laercio)' },
  { t: 'La constancia convierte lo difícil en rutina.', a: '' },
  { t: 'Respeta el descanso entre series y entre días.', a: '' },
  { t: 'Tu competencia de hoy es tu registro de la semana pasada.', a: '' },
  { t: 'Una sesión a la vez.', a: '' },
  { t: 'Mejor una repetición limpia que tres forzadas.', a: '' },
  { t: 'La base de un peleador se construye en silencio.', a: '' },
  { t: 'Registrar es entrenar con memoria.', a: '' },
  { t: 'Fuerte, ágil y funcional: ese es el físico.', a: '' },
  { t: 'Termina lo que empezaste, aunque sea con menos peso.', a: '' }
];

/* Marcas históricas anteriores al periodo de inactividad (sin fechas ni reps inventadas) */
P70.DEFAULT_HISTORICAL = [
  { id: 'h1', exIds: ['press_plano'], name: 'Press plano', text: '70 kg × 8 repeticiones', value: 70, unit: 'kg', reps: 8, loadType: 'total' },
  { id: 'h2', exIds: ['fondos'], name: 'Fondos', text: 'Peso corporal, sin asistencia', value: 0, unit: 'kg', reps: null, loadType: 'assist' },
  { id: 'h3', exIds: ['extension_cuadriceps'], name: 'Extensión de cuádriceps', text: '104 kg', value: 104, unit: 'kg', reps: null, loadType: 'machine' },
  { id: 'h4', exIds: ['curl_femoral_sentado', 'curl_femoral_acostado'], name: 'Curl femoral (variante no especificada)', text: '130 lb', value: 130, unit: 'lb', reps: null, loadType: 'machine' },
  { id: 'h5', exIds: ['peso_muerto_rumano'], name: 'Peso muerto rumano', text: '40 kg por lado', value: 40, unit: 'kg', reps: null, loadType: 'side' },
  { id: 'h6', exIds: ['gemelos'], name: 'Pantorrilla', text: '115 lb', value: 115, unit: 'lb', reps: null, loadType: 'machine' }
];

P70.DEFAULT_GOALS = [
  { id: 'g_press_plano', kind: 'lift', exId: 'press_plano', label: 'Press plano', startText: '30 kg estimados', targetText: '40-45 kg × 8-10', startVal: 30, targetVal: 40, minReps: 8 },
  { id: 'g_press_inclinado', kind: 'lift', exId: 'press_inclinado', label: 'Press inclinado', startText: '30 kg estimados', targetText: '35-40 kg × 8-10', startVal: 30, targetVal: 35, minReps: 8 },
  { id: 'g_pec_deck', kind: 'lift', exId: 'pec_deck', label: 'Pec deck', startText: '20 kg', targetText: '25-30 kg', startVal: 20, targetVal: 25, minReps: 1 },
  { id: 'g_fondos', kind: 'assist', exId: 'fondos', label: 'Fondos asistidos', startText: '32 kg de asistencia', targetText: '16-24 kg de asistencia', startVal: 32, targetVal: 24, minReps: 1 },
  { id: 'g_peso', kind: 'bodyweight', label: 'Peso corporal', startText: 'Pendiente de registrar', targetText: '70 kg', startVal: null, targetVal: 70 },
  { id: 'g_entrenos', kind: 'sessions', label: 'Entrenamientos del ciclo', startText: 'Inicio del ciclo', targetText: '16 sesiones programadas', startVal: 0, targetVal: 16 },
  { id: 'g_creatina', kind: 'creatine', label: 'Creatina', startText: 'Inicio del seguimiento', targetText: 'Consumo diario', startVal: 0, targetVal: 100 },
  { id: 'g_cardio', kind: 'cardio', label: 'Cardio', startText: 'Pendiente de registrar', targetText: '30 minutos semanales', startVal: 0, targetVal: 30 },
  { id: 'g_sueno', kind: 'sleep', label: 'Sueño', startText: 'Pendiente de registrar', targetText: '7-9 horas diarias', startVal: 0, targetVal: 7 },
  { id: 'g_alimentacion', kind: 'nutrition', label: 'Alimentación', startText: 'Inicio del seguimiento', targetText: '90% de cumplimiento', startVal: 0, targetVal: 90 }
];

P70.DEFAULT_SETTINGS = {
  defaultUnit: 'kg',
  barWeight: 20,
  barConfirmed: false,
  restDefault: 90,
  autoRest: true,
  sound: true,
  targetWeight: 70,
  streakThreshold: 80,
  cyclePlan: [3, 4, 5, 6]
};

/* Sesión inicial real del 1 de diciembre de 2026 — solo lo reportado */
P70.seedInitialSession = function () {
  var now = new Date('2026-12-01T19:00:00-06:00').getTime();
  function rep(exId, name, loadType, region, equip, w, reps, status, notes, extra) {
    return Object.assign({
      exId: exId, name: name, loadType: loadType, unit: 'kg', region: region, equip: equip,
      sets: w === undefined ? [] : [{ w: w, reps: reps, rir: null, done: true }],
      targetSets: null, reps: '', status: status, setsUnknown: true, notes: notes || '', sub: null
    }, extra || {});
  }
  return {
    id: 'seed-2026-12-01', date: '2026-12-01', templateId: 'X', type: 'initial',
    title: 'Sesión inicial — Pecho y tríceps',
    status: 'partial', manualComplete: false, partialInfo: true, phase: 1,
    startedAt: null, endedAt: null, durationMin: null,
    exercises: [
      rep('press_inclinado', 'Press inclinado con barra', 'side', 'upper', 'barbell', 5, 10, 'done',
        'Reportado: barra + 5 kg por lado × 10. Peso de barra pendiente de confirmar (≈30 kg total si la barra es de 20 kg). Número de series no registrado.'),
      rep('press_plano', 'Press plano con barra', 'side', 'upper', 'barbell', 5, 10, 'done',
        'Reportado: barra + 5 kg por lado × 10. Peso de barra pendiente de confirmar (≈30 kg total si la barra es de 20 kg). Número de series no registrado.'),
      rep('aperturas_polea', 'Aperturas en polea', 'machine', 'upper', 'machine', undefined, null, 'skipped',
        'Carga no registrada · 0 repeticiones reportadas.'),
      rep('pec_deck', 'Pec deck', 'machine', 'upper', 'machine', 20, 10, 'done', 'Reportado: 20 kg × 10. Número de series no registrado.'),
      rep('fondos', 'Fondos asistidos', 'assist', 'upper', 'assist', 32, 10, 'done', 'Reportado: 32 kg de asistencia × 10. Número de series no registrado.'),
      rep('extension_triceps_polea', 'Extensión de tríceps', 'machine', 'upper', 'machine', undefined, null, 'pending', 'Pendiente de confirmar · sin registro.')
    ],
    cardio: null, notes: 'Sesión extraordinaria de inicio. Información parcial: no se registró el número de series.',
    createdAt: now, updatedAt: now
  };
};

/* Preguntas y respuestas (editables desde la app; se guardan localmente) */
P70.DEFAULT_FAQ = [
  { id: 'f1', cat: 'Programa', q: '¿Qué significa RIR?', a: 'Repeticiones en reserva: las repeticiones que aún podrías hacer con buena técnica al terminar la serie. RIR 3 = te quedaban 3 repeticiones limpias. Es opcional anotarlo, pero mejora las sugerencias de carga.' },
  { id: 'f2', cat: 'Programa', q: '¿Cómo funcionan los ciclos?', a: 'Cada ciclo dura 4 semanas y cada semana tiene un tipo. Ciclo 1 (retorno): Readaptación → Recuperación → Hipertrofia → Consolidación. Ciclos siguientes, por defecto: Hipertrofia → Consolidación → Fuerza → Descarga. Puedes cambiar el plan en Ajustes → Ciclos. La app ajusta sola series, repeticiones, RIR y descansos.' },
  { id: 'f18', cat: 'Programa', q: '¿Qué cambia en una semana de fuerza?', a: 'En los ejercicios básicos (press, sentadillas, prensa, remos, jalón, fondos, peso muerto rumano, desplantes) el rango baja a 5-8 repeticiones (6-8 por lado en unilaterales), con más carga y descansos de 150-180 s. Los aislamientos mantienen su rango. RIR 2 y sin pruebas de máximo.' },
  { id: 'f19', cat: 'Programa', q: '¿Qué es una semana de descarga?', a: 'Una semana de recuperación: la mitad de las series (redondeado hacia arriba), cargas 10-20% más ligeras y RIR de 4. Sirve para disipar la fatiga acumulada y empezar el siguiente ciclo con más energía. No es para buscar récords.' },
  { id: 'f20', cat: 'Programa', q: '¿Qué es el objetivo de la sesión?', a: 'Al abrir un entrenamiento aparece arriba: el tipo de semana y su meta, los músculos que trabajas, las series y el RIR del día, y qué ejercicios están listos para subir carga según tu registro anterior.' },
  { id: 'f3', cat: 'Programa', q: '¿Y si no me siento recuperado para avanzar de semana?', a: 'Dentro del entrenamiento, en "Fase de progresión", elige la semana anterior. Se aplica a toda la semana y queda registrado en Ajustes → Ciclos, donde puedes quitarlo.' },
  { id: 'f4', cat: 'Programa', q: '¿Cuándo subo de peso?', a: 'Cuando completas todas las series en el tope del rango de repeticiones, con buena técnica y el RIR de la semana. Orientativo: tren superior +1-2.5 kg, tren inferior +2.5-5 kg, máquinas al siguiente incremento; en fondos, menos asistencia. La app lo sugiere, pero nunca cambia tus pesos sola.' },
  { id: 'f5', cat: 'Programa', q: '¿Qué hago de calentamiento?', a: 'La movilidad indicada en cada sesión funciona como calentamiento. Toca "Iniciar entrenamiento" al empezar la movilidad para que el cronómetro la incluya. Puedes editar el texto de movilidad de cada día en Ajustes → Editar rutina.' },
  { id: 'f6', cat: 'Programa', q: '¿Qué pasa si falto un día?', a: 'Aparece en rojo como "No realizado" en el calendario. Puedes registrarlo después o hacer una sesión extraordinaria otro día. Los días de descanso y los futuros nunca cuentan como incumplidos.' },
  { id: 'f7', cat: 'Programa', q: '¿Qué pasa después del 27 de diciembre?', a: 'Empieza automáticamente el ciclo 2 (30 y 31 de diciembre ya pertenecen a él). También puedes iniciar un ciclo nuevo en otra fecha desde Ajustes → Ciclos.' },
  { id: 'f8', cat: 'Registro', q: '¿Cómo anoto el peso en press con barra?', a: 'Con "Peso por lado" anota solo los discos de un lado; la app suma 2 × lado + barra. Confirma el peso real de la barra de tu gym en Ajustes. Mancuernas: peso de una mancuerna. Fondos: kilos de asistencia (menos es mejor).' },
  { id: 'f9', cat: 'Registro', q: '¿Anoto las series de aproximación?', a: 'No como series: contarían como series efectivas y alterarían récords y sugerencias. Si quieres, escríbelas en Observaciones del ejercicio.' },
  { id: 'f10', cat: 'Registro', q: '¿Y si la máquina está ocupada?', a: 'Toca "Sustituir" y escribe el ejercicio que hiciste. El registro conserva el ejercicio programado y guarda el sustituto con su propio historial.' },
  { id: 'f11', cat: 'Registro', q: '¿Puedo corregir un entrenamiento anterior?', a: 'Sí. Abre el día en el Calendario y toca la sesión; todo es editable y se guarda solo.' },
  { id: 'f12', cat: 'Hábitos', q: '¿Qué significa N/A?', a: 'No aplica: el elemento sale del porcentaje de ese día. Úsalo, por ejemplo, para la colación preentreno y el batido en días de descanso. El preentreno nunca afecta el cumplimiento.' },
  { id: 'f13', cat: 'Hábitos', q: '¿Cómo se calcula la racha?', a: 'Días seguidos con al menos 80% de hábitos cumplidos (el umbral se cambia en Ajustes). Si hoy aún no llegas al umbral, la racha cuenta hasta ayer.' },
  { id: 'f14', cat: 'App', q: '¿Mis datos se pueden perder?', a: 'Se guardan solo en este iPhone. Se pierden si borras el ícono de la pantalla de inicio o los datos del sitio. Exporta un respaldo semanal en Ajustes → Exportar respaldo y guárdalo en iCloud.' },
  { id: 'f15', cat: 'App', q: '¿Los videos funcionan sin internet?', a: 'No. Los botones "Ver técnica" abren YouTube y necesitan conexión. Todo lo demás de la app funciona sin internet.' },
  { id: 'f16', cat: 'App', q: '¿Puedo poner mi propio video de un ejercicio?', a: 'Sí. En Ajustes → Editar rutina, pega el enlace en "Video (URL)" del ejercicio y guarda la versión. Si lo dejas vacío, el botón busca la técnica en YouTube.' },
  { id: 'f17', cat: 'App', q: '¿Por qué el temporizador se detiene si bloqueo el teléfono?', a: 'No se detiene: calcula el tiempo con la hora real. Al volver a la app verás el tiempo correcto. iOS solo impide sonidos con la app cerrada.' }
];


/* Versiones en casa: SOLO peso corporal. La exigencia viene del tempo, pausas, trabajo unilateral e isométricos.
   Historial propio: no altera cargas ni récords del gimnasio. */
function hx(id, name, sets, reps, rest, loadType, region, cue, extra) {
  return ex(id, name, sets, reps, rest, rest + ' s', loadType, region, 'bodyweight', Object.assign({ cue: cue, noLoad: true }, extra || {}));
}
P70.HOME_TEMPLATES = {
  A: { id: 'A', focus: 'Cuádriceps, glúteos, pantorrilla y core (anti-extensión).', name: 'Pierna anterior y abdomen (en casa)', exercises: [
    hx('casa_sentadilla_tempo', 'Sentadilla tempo 3-1-1', 3, '15-20', 90, 'bw', 'lower', 'Baja en 3 s, pausa 1 s abajo, sube fuerte. Profundidad completa.'),
    hx('casa_bulgara_tempo', 'Sentadilla búlgara (pie atrás en silla)', 3, '10-12', 90, 'bw', 'lower', 'Baja en 3 s; rodilla de adelante sigue la punta del pie. Primero la pierna débil.', { perSide: true }),
    hx('casa_zancada_1y12', 'Zancada atrás con 1½ repetición', 3, '8-10', 90, 'bw', 'lower', 'Baja, sube a medias, vuelve a bajar y sube completo = 1 repetición.', { perSide: true }),
    hx('casa_sissy', 'Sissy squat asistida', 2, '8-12', 75, 'bw', 'lower', 'Sostente de una puerta o mueble firme; rodillas al frente, cadera extendida. Rango cómodo.'),
    hx('casa_salto_sentadilla', 'Sentadilla con salto', 3, '8', 75, 'bw', 'lower', 'Aterriza suave y en silencio. En Readaptación y Descarga sustituye por sentadilla rápida sin salto.'),
    hx('casa_isometrica_pared', 'Sentadilla isométrica en pared', 2, '45-60', 60, 'time', 'lower', 'Muslos paralelos al suelo, espalda plana contra la pared.'),
    hx('casa_gemelos_unilateral', 'Gemelos a una pierna en escalón', 3, '15-20', 60, 'bw', 'lower', 'Rango completo, pausa 2 s arriba y 1 s abajo estirando.', { perSide: true }),
    hx('casa_plancha', 'Plancha (glúteos y abdomen apretados)', 3, '45-60', 60, 'time', 'core', 'Línea recta de cabeza a talones; sin hundir la cadera.') ] },
  B: { id: 'B', focus: 'Pecho, hombro y tríceps.', name: 'Pecho, hombro y tríceps (en casa)', exercises: [
    hx('casa_flexion_tempo', 'Flexiones tempo 3-1-1', 3, '10-15', 90, 'bw', 'upper', 'Baja en 3 s, pausa 1 s a un dedo del suelo, sube explosivo.'),
    hx('casa_flexion_pies_elevados', 'Flexiones con pies elevados', 3, '8-12', 90, 'bw', 'upper', 'Pies en silla o cama; enfatiza pecho superior.'),
    hx('casa_pike_elevado', 'Pike push-ups con pies elevados', 3, '6-10', 90, 'bw', 'upper', 'Cadera alta, cabeza hacia adelante de las manos. Hombro.'),
    hx('casa_arquera', 'Flexiones arqueras', 2, '5-8', 75, 'bw', 'upper', 'Carga un brazo, el otro casi extendido. Si no salen, hazlas con rodillas.', { perSide: true }),
    hx('casa_fondos_silla', 'Fondos en silla (piernas extendidas)', 3, '10-15', 75, 'bw', 'upper', 'Codos hacia atrás, hombros lejos de las orejas; baja hasta ~90°.'),
    hx('casa_diamante', 'Flexiones diamante', 2, '8-12', 60, 'bw', 'upper', 'Manos juntas bajo el pecho; codos pegados. Tríceps.'),
    hx('casa_plancha_toques', 'Plancha con toques de hombro', 2, '10-12', 60, 'bw', 'core', 'Pies separados, cadera quieta.', { perSide: true }) ] },
  C: { id: 'C', focus: 'Espalda, hombro posterior y lateral, bíceps y core.', name: 'Espalda, hombro y bíceps (en casa)', exercises: [
    hx('casa_remo_invertido', 'Remo invertido bajo mesa firme', 3, '8-12', 90, 'bw', 'upper', 'Solo con una mesa muy estable. Cuerpo recto, pecho a la mesa, pausa 1 s arriba.'),
    hx('casa_remo_toalla', 'Remo con toalla en marco de puerta', 3, '10-12', 75, 'bw', 'upper', 'Toalla alrededor del marco (puerta abierta y trabada). Más inclinado = más difícil.', { perSide: true }),
    hx('casa_superman', 'Superman con pausa', 3, '12-15', 60, 'bw', 'upper', 'Brazos y piernas arriba, aprieta espalda 2 s en cada repetición.'),
    hx('casa_ytw', 'Y-T-W boca abajo', 2, '10', 60, 'bw', 'upper', '10 de cada letra, pulgares arriba, pausa 1 s. Hombro posterior.'),
    hx('casa_lateral_iso', 'Elevación lateral isométrica contra pared', 3, '30-45', 60, 'time', 'upper', 'De lado a la pared, empuja con el dorso de la mano al máximo esfuerzo.'),
    hx('casa_curl_toalla', 'Curl isométrico con toalla', 3, '20-30', 60, 'time', 'upper', 'Pisa la toalla y jala con codos a 90° al máximo esfuerzo. Bíceps.'),
    hx('casa_hollow', 'Hollow body hold', 3, '20-40', 60, 'time', 'core', 'Zona lumbar pegada al suelo; si se despega, flexiona rodillas.') ] },
  D: { id: 'D', focus: 'Femorales, glúteos, pantorrilla y core.', name: 'Pierna posterior y abdomen (en casa)', exercises: [
    hx('casa_rumano_unilateral', 'Peso muerto rumano a una pierna', 3, '10-12', 90, 'bw', 'lower', 'Baja en 3 s con espalda neutra y cadera cuadrada; pausa 1 s abajo.', { perSide: true }),
    hx('casa_curl_femoral_toalla', 'Curl femoral deslizante con toalla', 3, '8-12', 90, 'bw', 'lower', 'Talones sobre toalla en piso liso; cadera arriba y regreso lento. Progresión: a una pierna.'),
    hx('casa_nordico_negativo', 'Curl nórdico solo excéntrico (asistido)', 2, '3-5', 120, 'bw', 'lower', 'Pies bajo un sofá; baja lo más lento posible y frena con las manos. Muy exigente: empieza con pocas.'),
    hx('casa_desplante_pausa', 'Desplante largo con pausa abajo', 3, '10', 90, 'bw', 'lower', 'Paso largo, pausa 2 s abajo, torso ligeramente inclinado.', { perSide: true }),
    hx('casa_gemelos_unilateral', 'Gemelos a una pierna en escalón', 3, '15-20', 60, 'bw', 'lower', 'Rango completo, pausa 2 s arriba y 1 s abajo estirando.', { perSide: true }),
    hx('casa_dead_bug', 'Dead bug lento', 3, '10', 60, 'bw', 'core', 'Lumbar pegada al suelo; exhala al extender brazo y pierna contrarios.', { perSide: true }),
    hx('elevacion_piernas_casa', 'Elevación de piernas', 3, '10-15', 60, 'bw', 'core', 'Bajada lenta en 3 s sin despegar la zona lumbar.') ] }
};

/* Manual de usuario */
P70.MANUAL = [
  { t: 'Primeros pasos', b: [
    'Abre la app siempre desde el ícono de la pantalla de inicio. Los datos del ícono y los de Safari están separados.',
    'En Ajustes confirma el peso real de la barra de tu gimnasio.',
    'Registra tu peso corporal en Hábitos para medir el progreso hacia tu meta.',
    'Exporta un respaldo cada semana (menú ☰ → Exportar respaldo) y guárdalo en iCloud o Archivos.'] },
  { t: 'Inicio', b: [
    'Muestra la fecha, el ciclo, la semana y su tipo, el entrenamiento del día con su objetivo, tu peso, el cumplimiento, la creatina, la energía, el sueño y tu racha.',
    'Toca la tarjeta de creatina para marcarla o desmarcarla rápido.',
    'Toca cualquier tarjeta para ir a su sección.'] },
  { t: 'Entrenar', b: [
    'Toca "Iniciar entrenamiento" al empezar el calentamiento: el cronómetro incluye la movilidad.',
    'Arriba verás el objetivo de la sesión: tipo de semana, enfoque, series, RIR y qué ejercicios están listos para subir carga.',
    'En cada serie escribe peso y repeticiones (RIR opcional) y toca ✓. Con ✓ arranca el descanso si lo tienes activado.',
    '"Anterior" muestra tu sesión pasada; "Copiar cargas" llena los pesos para que solo escribas repeticiones.',
    'Elige el tipo de carga correcto: peso por lado (+ barra), por mancuerna, máquina, peso corporal, asistencia o tiempo.',
    '"Sustituir" guarda el ejercicio que hiciste conservando el programado; "Omitir" lo deja fuera.',
    '"Ver técnica" abre YouTube (requiere internet).',
    '"Modo enfoque" oculta la navegación para concentrarte.',
    'Al terminar toca "Terminar entrenamiento" y verás el resumen. Si faltaron ejercicios queda como parcial; puedes marcarla como completada.',
    'El resumen incluye una tarjeta para redes (formato historia) con los músculos trabajados, tus métricas y la frase del día. Toca "Compartir" para mandarla a Instagram, WhatsApp o guardarla en Fotos. También está en "Resumen y compartir" de cualquier sesión terminada.'] },
  { t: 'Entrenar en casa', b: [
    'Si no puedes ir al gimnasio, toca "Entrenar en casa" en Entrenar, en Inicio o en el día del Calendario.',
    'Se crea la versión en casa del entrenamiento de ese día, solo con peso corporal, y cuenta como el entrenamiento programado.',
    'Su historial va por separado y no altera tus cargas ni récords del gimnasio.',
    'La exigencia viene del tempo (bajar en 3 s), pausas, trabajo a una pierna o brazo e isométricos. Cada ejercicio muestra su indicación técnica.',
    'Para progresar: más repeticiones, bajar más lento, más pausa o la variante más difícil.'] },
  { t: 'Tipos de semana y ciclos', b: [
    'Ciclo 1 (retorno): Readaptación → Recuperación → Hipertrofia → Consolidación.',
    'Ciclos siguientes, por defecto: Hipertrofia → Consolidación → Fuerza → Descarga. Cámbialo en Ajustes → Ciclos.',
    'Fuerza: básicos a 5-8 repeticiones con descansos de 150-180 s. Descarga: la mitad de las series y cargas más ligeras.',
    'Si no te sientes recuperado, cambia el tipo de semana dentro del entrenamiento; se aplica a toda la semana.'] },
  { t: 'Calendario', b: [
    'Colores: dorado = programado, verde = completado, naranja = parcial, rojo = no realizado, gris = descanso, rombo = extraordinario.',
    'Toca un día para ver su rutina, tu registro, comidas, creatina, energía, sueño y notas.',
    'Desde el día puedes registrar o editar el entrenamiento, entrenar en casa, agregar uno extraordinario o marcarlo como completado.'] },
  { t: 'Hábitos y comidas', b: [
    'Marca cada hábito con ✓. N/A lo saca del porcentaje (por ejemplo, la colación preentreno en descanso).',
    'En las comidas, toca ✎ para anotar qué comiste y a qué hora. Es opcional y no cuenta calorías.',
    'En "Otras comidas" puedes anotar snacks o comidas extra; no afectan el porcentaje.',
    'El preentreno se registra aparte y nunca afecta el cumplimiento.',
    'Usa las flechas para editar días anteriores.'] },
  { t: 'Progreso', b: [
    'Filtra por semana, mes o todo el historial.',
    'Incluye resumen automático, metas, gráficas, tendencias, historial por ejercicio y récords.',
    'Los récords solo comparan registros con el mismo tipo de carga. Las marcas históricas se muestran aparte.'] },
  { t: 'Ajustes y respaldos', b: [
    'Edita unidades, barra, descansos, hábitos, metas y marcas históricas.',
    'Editar rutina crea una versión nueva desde la fecha que elijas; el historial no cambia.',
    'Exportar respaldo (JSON) guarda todo. Restaurar reemplaza los datos actuales por los del archivo.',
    'Exportar CSV genera tu historial de entrenamientos para Excel.'] },
  { t: 'Actualizar la app', b: [
    'Sube los archivos nuevos a tu repositorio de GitHub (Add file → Upload files → Commit changes).',
    'Abre la app con internet, ciérrala y vuelve a abrirla. Tus datos se conservan.'] },
  { t: 'Limitaciones de iPhone', b: [
    'Si borras el ícono de la pantalla de inicio, se borran tus datos: exporta respaldos.',
    'Los temporizadores calculan el tiempo con la hora real; el sonido solo suena con la app abierta y sin modo silencio.',
    'No hay notificaciones ni vibración en apps web de iPhone.',
    'Los videos necesitan internet; todo lo demás funciona sin conexión.'] }
];
