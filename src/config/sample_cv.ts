import type { CVPersonalInfo, CVSection } from '../services/api/types';
import sampleAvatar from '../assets/sample-avatar.png';

export interface SampleCVData {
  personalInfo: CVPersonalInfo;
  sections: CVSection[];
}

export const SAMPLE_CV_DATA: SampleCVData = {
  personalInfo: {
    fullName: 'Sofía Martínez',
    headline: 'Product Designer & Frontend Lead',
    email: 'sofia.martinez@ejemplo.com',
    phone: '+34 612 345 678',
    location: 'Madrid, España',
    photoUrl: sampleAvatar,
    links: [{ label: 'portfolio.dev', url: 'https://portfolio.dev' }],
  },
  sections: [
    {
      id: 'sample-summary',
      type: 'summary',
      title: 'Perfil Profesional',
      visible: true,
      paginationRule: 'break',
      content:
        'Especialista en diseño de producto y arquitectura frontend con 6 años liderando sistemas de diseño escalables y experiencias web accesibles.',
    },
    {
      id: 'sample-experience',
      type: 'experience',
      title: 'Experiencia Laboral',
      visible: true,
      paginationRule: 'break',
      items: [
        {
          role: 'Lead Product Designer',
          company: 'NubeTech Studio',
          startDate: '2023',
          endDate: 'Actual',
          description:
            'Dirección del sistema de diseño multi-marca y mejora de conversión en el flujo principal (+24%).',
        },
        {
          role: 'Senior UI Engineer',
          company: 'Financia Labs',
          startDate: '2020',
          endDate: '2023',
          description:
            'Desarrollo de componentes en React/TypeScript y estandarización de accesibilidad AA.',
        },
      ],
    },
    {
      id: 'sample-education',
      type: 'education',
      title: 'Formación Académica',
      visible: true,
      paginationRule: 'break',
      items: [
        {
          degree: 'Grado en Diseño y Desarrollo Web',
          institution: 'Universidad Politécnica',
          startDate: '2016',
          endDate: '2020',
        },
      ],
    },
    {
      id: 'sample-skills',
      type: 'skills',
      title: 'Habilidades',
      visible: true,
      paginationRule: 'avoid-break',
      column: 'sidebar',
      items: [
        { name: 'React & TypeScript', category: 'technical' },
        { name: 'Design Systems', category: 'technical' },
        { name: 'Figma', category: 'technical' },
        { name: 'Liderazgo', category: 'soft' },
      ],
    },
    {
      id: 'sample-languages',
      type: 'languages',
      title: 'Idiomas',
      visible: true,
      paginationRule: 'avoid-break',
      column: 'sidebar',
      items: [
        { language: 'Español', proficiency: 'Nativo' },
        { language: 'Inglés', proficiency: 'C1 Avanzado' },
      ],
    },
  ],
};
