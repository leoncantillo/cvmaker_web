import type { SectionKind } from './types';

/**
 * Bilingual (es/en) skill dictionary. Each entry is `Label|alias|alias...`.
 * An alias must mean the same skill: a recruiter searching one of them would
 * accept the others. Ambiguous words (go, r, access, word) are left out unless
 * qualified, because a false match is worse than a missing one.
 */
export const HARD_SKILLS = `
JavaScript|js|ecmascript
TypeScript|ts
Python
Java
C#|csharp|c sharp
C++|cpp
PHP
Ruby
Ruby on Rails|rails
Golang|go lang
Rust
Kotlin
Swift
Dart
Scala
RStudio|r studio|lenguaje r
MATLAB
Bash|shell scripting
PowerShell
HTML|html5
CSS|css3
Sass|scss
Tailwind CSS|tailwind
Bootstrap
React|react.js|reactjs
React Native
Redux
Next.js|nextjs
Angular|angularjs
Vue|vue.js|vuejs
Svelte
Node.js|nodejs|node
Express.js|expressjs
NestJS|nest.js
.NET|dotnet|asp.net|.net core
Spring Boot|spring framework
Django
Flask
FastAPI
Laravel
WordPress
Shopify
Flutter
Android
iOS
SQL
MySQL
PostgreSQL|postgres
SQL Server|mssql
Oracle
MongoDB|mongo
Redis
Elasticsearch
Firebase
Prisma
GraphQL
API REST|rest api|restful|servicios rest|rest services
Microservicios|microservices
AWS|amazon web services
Azure|microsoft azure
Google Cloud|gcp|google cloud platform
Docker|contenedores docker
Kubernetes|k8s
Terraform
Ansible
Jenkins
CI/CD|integración continua|continuous integration|entrega continua|continuous delivery
Git
GitHub
GitLab
Linux
DevOps
Kafka|apache kafka
RabbitMQ
Testing automatizado|pruebas automatizadas|automated testing|test automation
Pruebas unitarias|unit testing|unit tests|tests unitarios
Jest
Cypress
Selenium
Control de calidad|quality assurance|aseguramiento de calidad|quality control
Ciberseguridad|cybersecurity|seguridad informática|information security|seguridad de la información
Redes|networking|redes de datos
Soporte técnico|technical support|mesa de ayuda|help desk
Arquitectura de software|software architecture
Accesibilidad|accessibility|wcag|a11y
Machine Learning|aprendizaje automático
Deep Learning|aprendizaje profundo
Inteligencia artificial|artificial intelligence
NLP|procesamiento de lenguaje natural|natural language processing
TensorFlow
PyTorch
Pandas
Apache Spark|pyspark|spark
Airflow|apache airflow
ETL|elt
Data Warehouse|bodega de datos|almacén de datos
Big Data
Análisis de datos|data analysis|analítica de datos|data analytics|analizar datos
Ciencia de datos|data science
Estadística|statistics
Visualización de datos|data visualization
Power BI|powerbi
Tableau
Looker|looker studio|data studio
Business Intelligence|inteligencia de negocios
Excel|microsoft excel|ms excel|excel avanzado
Microsoft Office|ms office|paquete office|office 365|microsoft 365|ofimática
PowerPoint|power point
Google Sheets|hojas de cálculo de google
Google Workspace|g suite
Macros VBA|vba
Scrum
Kanban
Metodologías ágiles|agile|agile methodologies|metodología ágil|agilismo|ágiles
Jira
Confluence
Trello
Asana
Notion
Gestión de proyectos|project management|administración de proyectos|dirección de proyectos|gerencia de proyectos
Gestión de producto|product management
PMP|project management professional
PRINCE2
ITIL
Lean|lean manufacturing|manufactura esbelta
Six Sigma|seis sigma
Mejora continua|continuous improvement|kaizen
Gestión de procesos|process management|bpm|gestión por procesos
ISO 9001
ISO 27001
Figma
Sketch
Adobe XD
Photoshop|adobe photoshop
Illustrator|adobe illustrator
InDesign|adobe indesign
Premiere|adobe premiere|premiere pro
After Effects
Canva
Diseño UX|ux|experiencia de usuario|user experience|ux design
Diseño UI|ui|interfaz de usuario|user interface|ui design
Investigación de usuarios|user research|ux research
Design Systems|design system|sistemas de diseño|sistema de diseño
Prototipado|prototyping|prototipos
Diseño gráfico|graphic design
Edición de video|video editing
Branding|identidad de marca
Copywriting|redacción publicitaria
Redacción de contenidos|content writing
AutoCAD
Revit
SolidWorks
SketchUp
SEO|posicionamiento web|search engine optimization
SEM|search engine marketing
Google Ads|google adwords
Meta Ads|facebook ads
Google Analytics|ga4
Marketing digital|digital marketing|mercadeo digital
Marketing de contenidos|content marketing
Email marketing|mailchimp
Redes sociales|social media|community management|community manager
Investigación de mercados|market research|estudio de mercado
E-commerce|ecommerce|comercio electrónico
CRM
Salesforce
HubSpot
Zoho
Zendesk
Ventas|sales
Ventas consultivas|consultative selling
Prospección|prospecting|generación de leads|lead generation|prospección de clientes
Atención al cliente|customer service|servicio al cliente|customer support
Customer Success|éxito del cliente
Call center|contact center
Gestión de cuentas|account management|key account management
Desarrollo de negocio|business development|desarrollo de negocios
Cierre de ventas|closing sales
Merchandising|trade marketing
Contabilidad|accounting
NIIF|ifrs
Facturación|billing|invoicing|facturación electrónica
Nómina|payroll|liquidación de nómina
Impuestos|tributaria|taxation|declaraciones tributarias
Auditoría|audit|auditing|auditoría interna
Conciliaciones bancarias|bank reconciliation|conciliación bancaria
Cartera|accounts receivable|cuentas por cobrar
Cuentas por pagar|accounts payable
Tesorería|treasury
Presupuestos|budgeting|presupuesto|elaboración de presupuestos
Análisis financiero|financial analysis
Modelación financiera|financial modeling|modelos financieros
Costos|cost accounting|costeo
Gestión de riesgos|risk management|administración de riesgos
Cumplimiento normativo|compliance
ERP
SAP
Siigo
World Office
Odoo
QuickBooks
NetSuite
Recursos humanos|human resources|gestión humana|talento humano
Reclutamiento|recruiting|recruitment|selección de personal|talent acquisition|reclutamiento y selección
Capacitación|training|formación de personal
Evaluación de desempeño|performance management|performance evaluation
Clima organizacional|organizational climate
SG-SST|sst|seguridad y salud en el trabajo|occupational health and safety|salud ocupacional|seguridad industrial
Derecho laboral|labor law|legislación laboral
Contratación|contract management|gestión de contratos
Logística|logistics
Cadena de suministro|supply chain
Inventarios|inventory management|control de inventarios|gestión de inventarios|inventario
Compras|purchasing|procurement|gestión de compras
Almacén|warehouse|bodega
Importaciones y exportaciones|comercio exterior|foreign trade|import export
Transporte y distribución|gestión de flotas|fleet management
Manejo de montacargas|forklift
WMS
BPM manufactura|buenas prácticas de manufactura|good manufacturing practices
HACCP
Manipulación de alimentos|food handling
Mantenimiento preventivo|preventive maintenance
Mantenimiento correctivo|corrective maintenance
Electricidad|electrical installation|instalaciones eléctricas
Soldadura|welding
PLC
Planeación de producción|production planning|planificación de la producción
Gestión documental|document management|archivo documental
Manejo de caja|cash handling|arqueo de caja
Digitación|data entry|entrada de datos
Primeros auxilios|first aid
Historia clínica|historias clínicas|medical records
Administración de medicamentos|medication administration
Pedagogía|pedagogy|didáctica
Planeación curricular|curriculum development|diseño curricular
Gestión de incidentes|incident management
KPI|indicadores de gestión|key performance indicators
OKR
`;

export const SOFT_SKILLS = `
Liderazgo|leadership|liderar equipos|team leadership
Trabajo en equipo|teamwork|team player|trabajar en equipo
Comunicación|communication|communication skills|comunicación asertiva|comunicación efectiva
Resolución de problemas|problem solving|solución de problemas|resolver problemas
Pensamiento crítico|critical thinking
Pensamiento analítico|analytical skills|capacidad analítica|analytical thinking|capacidad de análisis
Adaptabilidad|adaptability|flexibilidad
Organización|organizational skills|capacidad de organización|organizado
Gestión del tiempo|time management|administración del tiempo
Proactividad|proactive|proactivo|proactiva|iniciativa
Creatividad|creativity|creativo
Negociación|negotiation|negotiation skills
Orientación a resultados|results oriented|results driven|orientado a resultados|enfoque en resultados
Orientación al cliente|customer focus|customer oriented|enfoque al cliente
Atención al detalle|attention to detail|detail oriented
Toma de decisiones|decision making
Trabajo bajo presión|work under pressure
Empatía|empathy
Autonomía|self motivated|autónomo
Colaboración|collaboration|colaborativo
Aprendizaje continuo|continuous learning
Mentoría|mentoring|mentorship
`;

export interface SkillEntry {
  label: string;
  terms: string[];
}

function parseEntries(source: string): SkillEntry[] {
  return source
    .trim()
    .split('\n')
    .map((line) => {
      const terms = line.split('|').map((term) => term.trim());
      return { label: terms[0] ?? '', terms };
    });
}

export const HARD_SKILL_ENTRIES = parseEntries(HARD_SKILLS);
export const SOFT_SKILL_ENTRIES = parseEntries(SOFT_SKILLS);

/** Headings an ATS maps to a known section. Compared without accents or plurals. */
export const SECTION_HEADINGS: Record<Exclude<SectionKind, 'other'>, string[]> = {
  summary: [
    'perfil', 'perfil profesional', 'resumen', 'resumen profesional', 'sobre mí', 'acerca de mí', 'objetivo',
    'objetivo profesional', 'extracto', 'summary', 'professional summary', 'profile', 'professional profile',
    'about me', 'about', 'objective', 'career objective',
  ],
  experience: [
    'experiencia', 'experiencia laboral', 'experiencia profesional', 'experiencia de trabajo', 'trayectoria',
    'trayectoria profesional', 'trayectoria laboral', 'historial laboral', 'experience', 'work experience',
    'professional experience', 'work history', 'employment history', 'employment',
  ],
  education: [
    'educación', 'formación', 'formación académica', 'estudios', 'estudios realizados', 'educación formal',
    'información académica', 'perfil académico', 'education', 'academic background', 'academic history',
    'education and training', 'educación y formación', 'formación y estudios',
  ],
  skills: [
    'habilidades', 'habilidades técnicas', 'habilidades blandas', 'competencias', 'aptitudes', 'conocimientos',
    'conocimientos técnicos', 'habilidades y competencias', 'herramientas', 'tecnologías', 'skills',
    'technical skills', 'soft skills', 'core competencies', 'key skills', 'skills and tools',
  ],
  certifications: [
    'certificaciones', 'certificados', 'cursos', 'cursos y certificaciones', 'certificaciones y cursos',
    'formación complementaria', 'educación complementaria', 'educación no formal', 'certifications', 'courses',
    'licenses and certifications', 'certificates',
  ],
  languages: ['idiomas', 'lenguas', 'languages'],
  projects: ['proyectos', 'proyectos destacados', 'proyectos personales', 'portafolio', 'projects', 'personal projects'],
  achievements: ['logros', 'reconocimientos', 'premios', 'logros y reconocimientos', 'achievements', 'awards', 'honors'],
  references: [
    'referencias', 'referencias laborales', 'referencias personales', 'referencias profesionales', 'references',
  ],
};

export const LANGUAGES: Record<string, string[]> = {
  Inglés: ['ingles', 'english'],
  Español: ['espanol', 'spanish', 'castellano'],
  Portugués: ['portugues', 'portuguese'],
  Francés: ['frances', 'french'],
  Alemán: ['aleman', 'german'],
  Italiano: ['italiano', 'italian'],
  Mandarín: ['mandarin', 'chino mandarin'],
};

/** Proficiency on a 1-6 scale aligned with the CEFR (A1 to C2). */
export const LANGUAGE_LEVELS: [RegExp, number][] = [
  [/\bc2\b|\bnativ[oa]\b|\bnative\b|\bbilingu(?:e|al)\b|\bmother tongue\b|\bmatern[oa]\b/, 6],
  [/\bc1\b|\bavanzad[oa]\b|\badvanced\b|\bfluid[oa]\b|\bfluent\b|\bfluency\b|\bfluidez\b/, 5],
  [/\bb2\b|\bintermedi[oa][ -]alt[oa]\b|\bupper[ -]intermediate\b|\bprofessional\b|\bprofesional\b/, 4],
  [/\bb1\b|\bintermedi[oa]\b|\bintermediate\b|\bconversational\b|\bconversacional\b/, 3],
  [/\ba2\b|\bbasic[oa]?\b|\belemental\b/, 2],
  [/\ba1\b|\bprincipiante\b|\bbeginner\b/, 1],
];

export const DEGREE_LABELS: Record<number, string> = {
  1: 'bachillerato o secundaria',
  2: 'técnico',
  3: 'tecnólogo',
  4: 'título universitario',
  5: 'especialización',
  6: 'maestría',
  7: 'doctorado',
};

/** Matched against accent-free lowercase text. */
export const DEGREE_PATTERNS: [RegExp, number][] = [
  [/\bdoctorado\b|\bph\.?d\b|\bdoctorate\b/, 7],
  [/\bmaestria\b|\bmagister\b|\bmaster(?:'?s)?\b(?! data)|\bmba\b/, 6],
  [/\bespecializacion\b|\bespecialista en\b|\bpos(?:t)?grado\b|\bpostgraduate\b/, 5],
  [
    /\buniversitari[oa]s?\b|\blicenciatura\b|\blicenciad[oa]\b|\bpregrado\b|\bgrado en\b|\bingenier(?:ia|[oa])\b|\bprofesional en\b|\btitulo profesional\b|\bbachelor'?s?\b|\bundergraduate\b|\bb\.?sc?\b|\badministracion de empresas\b|\bcontadur?ia publica\b|\bcontador public[oa]\b|\barquitect[oa]\b|\babogad[oa]\b|\bpsicolog(?:ia|[oa])\b/,
    4,
  ],
  [/\btecnolog[oa]\b|\btecnologia en\b|\bassociate'?s? degree\b/, 3],
  [/\btecnic[oa]\b|\bciclo formativo\b|\bvocational\b/, 2],
  [/\bbachiller(?:ato)?\b|\bsecundaria\b|\bhigh school\b/, 1],
];

/** Same role in both languages, so that titles can be compared. */
export const TITLE_SYNONYMS: Record<string, string> = {
  developer: 'desarrollador', desarrolladora: 'desarrollador', programador: 'desarrollador',
  programadora: 'desarrollador', programmer: 'desarrollador', engineer: 'ingeniero', ingeniera: 'ingeniero',
  analyst: 'analista', manager: 'gerente', gerenta: 'gerente', designer: 'disenador', disenadora: 'disenador',
  assistant: 'asistente', auxiliar: 'asistente', accountant: 'contador', contadora: 'contador',
  salesperson: 'vendedor', vendedora: 'vendedor', seller: 'vendedor', coordinator: 'coordinador',
  coordinadora: 'coordinador', director: 'director', directora: 'director', consultant: 'consultor',
  consultora: 'consultor', administrator: 'administrador', administradora: 'administrador', teacher: 'docente',
  profesor: 'docente', profesora: 'docente', nurse: 'enfermero', enfermera: 'enfermero', data: 'dato',
  product: 'producto', project: 'proyecto', sale: 'venta', web: 'web', customer: 'cliente', software: 'software',
  architect: 'arquitecto', arquitecta: 'arquitecto', technician: 'tecnico', tecnica: 'tecnico', support: 'soporte',
  marketing: 'marketing', mercadeo: 'marketing', warehouse: 'bodega', almacen: 'bodega',
};

/** Words in a title that do not identify the role. */
export const TITLE_NOISE = new Set([
  'senior', 'sr', 'junior', 'jr', 'semi', 'semisenior', 'ssr', 'mid', 'trainee', 'practicante', 'lead', 'remoto',
  'remote', 'hibrido', 'hybrid', 'presencial', 'medio', 'tiempo', 'completo', 'full', 'part', 'time', 'vacante',
  'oferta', 'empleo', 'cargo', 'puesto', 'job', 'position', 'hiring', 'busca', 'buscamo', 'solicita', 'h', 'm', 'f', 'x',
]);

/** Frequent words in job offers that are never a filter by themselves. */
export const GENERIC_JOB_WORDS = new Set(
  `ano anos year experiencia experience empresa compania company equipo team trabajo trabajar work working job rol role
  puesto cargo vacante posicion position persona people candidato candidate perfil profile requisito requirement
  requerido required indispensable deseable preferred valorable plus conocimiento knowledge habilidad skill capacidad
  ability buscamo looking oferta ofrecemo offer beneficio benefit salario salary contrato contract horario schedule
  lune viernes sabado tiempo time full part completo remoto remote hibrido hybrid presencial responsabilidad
  responsibility funcion tarea task actividad area nivel level manejo uso use using mano minimo minimum mayor menor buen buena
  good great strong solido solida excelente excellent nuevo nueva new amplio gestion management desarrollo development
  desarrollar develop apoyo apoyar support realizar garantizar asegurar ensure cliente customer client producto product
  servicio service proyecto project proceso process negocio business solucion solution sistema system herramienta tool
  informacion information dato data calidad quality formacion education titulo degree carrera universidad university
  estudio profesional professional tecnico technical tecnologo similar relacionado related afin otro otra etc ingles english
  avanzado advanced intermedio basico importante principal mejor best alto alta high ciudad city pais country colombia
  mexico espana argentina chile peru bogota medellin cali madrid barcelona lider incluir including crecimiento growth
  ambiente environment oportunidad opportunity dia day mes month semana week hora hour ley base acuerdo interno interna
  parte build building help need want like make join mision objetivo goal meta cumplimiento seguimiento elaborar elaboracion
  participar colaborar dentro fuera demas dominio enviar postular apply hoja vida curriculum cv resume demostrable proven
  minima ser contar cuenta requiere requerimo necesario`.split(/\s+/),
);

/** Verbs that open a result-oriented bullet (accent-free prefixes). */
export const ACTION_VERBS =
  /\b(?:lider(?:e|o|ando|ar)|dirigi|desarroll(?:e|o|ando|ar)|implement(?:e|o|ando|ar)|disen(?:e|o|ando|ar)|gestion(?:e|o|ando|ar)|coordin(?:e|o|ando|ar)|optimi[cz](?:e|o|ando|ar)|aument(?:e|o|ando|ar)|increment(?:e|o|ando|ar)|reduj[eo]|reduci(?:r|endo)|mejor(?:e|o|ando|ar)|cre(?:e|o|ando|ar)|logr(?:e|o|ando|ar)|automatic(?:e|o|ando|ar)|construi|ejecut(?:e|o|ando|ar)|analic(?:e|o)|analiz(?:ando|ar|o)|supervis(?:e|o|ando|ar)|administr(?:e|o|ando|ar)|elabor(?:e|o|ando|ar)|negoci(?:e|o|ando|ar)|capacit(?:e|o|ando|ar)|lanc(?:e|o)|direccion|desarrollo|implementacion|led|managed|developed|implemented|designed|built|created|improved|increased|reduced|launched|delivered|achieved|coordinated|analyzed|automated|optimized|supervised|negotiated|trained)\b/g;
