import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import Dashboard from '../src/pages/Dashboard';
import CVEditor from '../src/pages/CVEditor';
import TestRouter from './TestRouter';
import { apiClient } from '../src/services/api/client';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({ id: 'cv-123' }),
  };
});

vi.setConfig({ testTimeout: 15_000 });

describe('Dashboard and CV Editor UI', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Dashboard with list of CVs and creates a new CV', async () => {
    vi.spyOn(apiClient, 'listCVs').mockResolvedValueOnce({
      cvs: [
        {
          id: 'cv-1',
          title: 'CV Software Engineer',
          template: 'classic',
          layout: 'single',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
    });

    const createSpy = vi.spyOn(apiClient, 'createCV').mockResolvedValueOnce({
      cv: {
        id: 'cv-new',
        userId: 'u-1',
        title: 'Mi Currículum',
        template: 'classic',
        layout: 'single',
        personalInfo: { fullName: '', email: 'test@example.com' },
        sections: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(
      <AuthProvider>
        <TestRouter>
          <Dashboard />
        </TestRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('CV Software Engineer')).toBeInTheDocument();
    });

    expect(screen.getByText(/A4 • Clásico · Una columna/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Crear Nuevo CV' }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith('Mi Currículum', true);
      expect(mockNavigate).toHaveBeenCalledWith('/cvs/cv-new');
    });
  });

  it('renders CVEditor with split editor and live preview', async () => {
    vi.spyOn(apiClient, 'getCV').mockResolvedValueOnce({
      cv: {
        id: 'cv-123',
        userId: 'u-1',
        title: 'Mi CV Completo',
        template: 'classic',
        layout: 'single',
        personalInfo: {
          fullName: 'Laura Gómez',
          headline: 'Full Stack Architect',
          email: 'laura@example.com',
          phone: '+123456789',
          location: 'Bogotá',
          photoUrl: null,
          links: [],
        },
        sections: [
          {
            id: 'sec-exp',
            type: 'experience',
            title: 'Experiencia',
            visible: true,
            paginationRule: 'break',
            items: [
              {
                role: 'Tech Lead',
                company: 'Innovatech',
                location: 'Medellín',
                startDate: '2022',
                current: true,
                description: 'Liderando equipos ágiles.',
              },
            ],
          },
          {
            id: 'sec-skills',
            type: 'skills',
            title: 'Habilidades',
            visible: true,
            paginationRule: 'break',
            items: [
              { name: 'TypeScript', category: 'technical' },
              { name: 'Liderazgo', category: 'soft' },
            ],
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(
      <AuthProvider>
        <TestRouter>
          <CVEditor />
        </TestRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      // In editor panel
      expect(screen.getByDisplayValue('Mi CV Completo')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Laura Gómez')).toBeInTheDocument();

      // In A4 preview panel
      expect(screen.getByRole('heading', { name: 'Laura Gómez' })).toBeInTheDocument();
      expect(screen.getByText('Full Stack Architect')).toBeInTheDocument();
      expect(screen.getByText('Tech Lead')).toBeInTheDocument();
      expect(screen.getByText('Innovatech')).toBeInTheDocument();
      expect(screen.getByText('Medellín')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Ubicación'), { target: { value: 'Remoto' } });
    expect(screen.getByText('Remoto')).toBeInTheDocument();
    expect(screen.queryByText('Medellín')).not.toBeInTheDocument();

    // Verify technical and soft skills are differentiated by internal classes
    const techSkillTag = screen.getByText('TypeScript');
    const softSkillTag = screen.getByText('Liderazgo');

    expect(techSkillTag).toHaveClass('a4-skill-technical');
    expect(techSkillTag).toHaveClass('skill-technical');
    expect(softSkillTag).toHaveClass('a4-skill-soft');
    expect(softSkillTag).toHaveClass('skill-soft');

    // Verify kebab dropdown menu on sections
    const kebabButtons = screen.getAllByRole('button', { name: 'Opciones de sección' });
    expect(kebabButtons.length).toBeGreaterThanOrEqual(1);

    // Click kebab menu on the first section
    const firstKebab = kebabButtons[0];
    if (firstKebab) {
      fireEvent.click(firstKebab);
      expect(screen.getByRole('button', { name: /ocultar del cv/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /mantener junta/i })).toBeInTheDocument();
    }

    // Check Print button exists
    expect(screen.getByRole('button', { name: /imprimir \/ guardar pdf/i })).toBeInTheDocument();
  });

  it('edits the location of an education item', async () => {
    vi.spyOn(apiClient, 'getCV').mockResolvedValueOnce({
      cv: {
        id: 'cv-edu',
        userId: 'u-1',
        title: 'Education Test',
        template: 'classic',
        layout: 'single',
        personalInfo: { fullName: 'Ana', email: 'ana@test.com' },
        sections: [
          {
            id: 'sec-edu',
            type: 'education',
            title: 'Formación',
            visible: true,
            paginationRule: 'break',
            items: [{ degree: 'Curso', institution: 'Instituto', endDate: '2022-12' }],
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(
      <AuthProvider>
        <TestRouter>
          <CVEditor />
        </TestRouter>
      </AuthProvider>,
    );

    fireEvent.change(await screen.findByLabelText('Ubicación'), { target: { value: 'Cali' } });
    expect(screen.getByText('Cali')).toHaveClass('a4-item-location');
    expect(screen.getByText('Dic 2022')).toBeInTheDocument();

    const block = document.getElementById('editor-block-sec-edu');
    fireEvent.click(screen.getByRole('button', { name: 'Maximizar Formación' }));
    expect(block).toHaveClass('is-maximized');
    expect(screen.getByLabelText('Ubicación')).toHaveValue('Cali');
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar plantilla' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText(/Elegir estilo visual/)).not.toBeInTheDocument();
    expect(block).toHaveClass('is-maximized');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(block).not.toHaveClass('is-maximized');
  });

  it('allows right clicking on section header to open context menu', async () => {
    vi.spyOn(apiClient, 'getCV').mockResolvedValueOnce({
      cv: {
        id: 'cv-ctx',
        userId: 'u-1',
        title: 'Context Test',
        template: 'classic',
        layout: 'single',
        personalInfo: { fullName: 'Pedro', email: 'p@test.com' },
        sections: [
          {
            id: 'sec-custom',
            type: 'custom',
            title: 'Sección Extra',
            visible: true,
            paginationRule: 'break',
            content: 'Texto personalizado',
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(
      <AuthProvider>
        <TestRouter>
          <CVEditor />
        </TestRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Sección Extra')).toBeInTheDocument();
    });

    // Right click on section title input container / header
    const titleInput = screen.getByDisplayValue('Sección Extra');
    const header = titleInput.closest('.section-block-header');
    expect(header).toBeInTheDocument();

    if (header) {
      fireEvent.contextMenu(header);
      expect(screen.getByRole('button', { name: /eliminar sección/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /ocultar del cv/i })).toBeInTheDocument();
    }
  });

  it('edits a professional reference contact from the CV editor', async () => {
    vi.spyOn(apiClient, 'getCV').mockResolvedValueOnce({
      cv: {
        id: 'cv-references',
        userId: 'u-1',
        title: 'CV con referencias',
        template: 'classic',
        layout: 'single',
        personalInfo: { fullName: 'Ana', email: 'ana@example.com' },
        sections: [
          {
            id: 'sec-references',
            type: 'references',
            title: 'Referencias profesionales',
            visible: true,
            paginationRule: 'break',
            items: [
              {
                name: 'María Pérez',
                relationship: 'Gerente en Acme',
                contact: 'maria@acme.com',
              },
            ],
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(
      <AuthProvider>
        <TestRouter>
          <CVEditor />
        </TestRouter>
      </AuthProvider>,
    );

    const contactInput = await screen.findByPlaceholderText('Email o teléfono');
    expect(contactInput).toHaveValue('maria@acme.com');
    expect(screen.getByText('maria@acme.com')).toBeInTheDocument();

    fireEvent.change(contactInput, { target: { value: '+57 300 123 4567' } });

    expect(contactInput).toHaveValue('+57 300 123 4567');
    expect(screen.getByText('+57 300 123 4567')).toBeInTheDocument();
  });

  it('selects visual style and layout independently and persists both on auto-save', async () => {
    const cv = {
      id: 'cv-123',
      userId: 'u-1',
      title: 'CV Plantillas',
      template: 'classic',
      layout: 'single',
      personalInfo: { fullName: 'Laura Gómez', email: 'laura@example.com' },
      sections: [
        {
          id: 'sec-exp',
          type: 'experience',
          title: 'Experiencia',
          visible: true,
          paginationRule: 'break',
          items: [{ role: 'Tech Lead', company: 'Innovatech' }],
        },
        {
          id: 'sec-skills',
          type: 'skills',
          title: 'Habilidades',
          visible: true,
          paginationRule: 'break',
          items: [{ name: 'TypeScript', category: 'technical' as const }],
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vi.spyOn(apiClient, 'getCV').mockResolvedValueOnce({ cv });
    const updateSpy = vi.spyOn(apiClient, 'updateCV').mockResolvedValue({ cv });

    render(
      <AuthProvider>
        <TestRouter>
          <CVEditor />
        </TestRouter>
      </AuthProvider>,
    );

    const changeTemplateBtn = await screen.findByRole('button', {
      name: /Cambiar plantilla/i,
    });
    expect(document.querySelector('.active-template-label')).toHaveTextContent(
      'Clásico',
    );
    expect(screen.getByRole('radio', { name: /^Una columna/i })).toBeChecked();

    const sheet = document.querySelector('.a4-sheet');
    expect(sheet).toHaveClass('template-classic');
    expect(sheet).toHaveClass('layout-single');
    expect(document.querySelector('.a4-sidebar')).toBeNull();

    fireEvent.click(changeTemplateBtn);
    const pickerDialog = screen.getByRole('dialog', {
      name: /Seleccionar plantilla visual/i,
    });
    const searchInput = pickerDialog.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;
    fireEvent.change(searchInput, { target: { value: 'Minimalista' } });
    fireEvent.click(
      screen.getByRole('button', { name: /^Aplicar estilo$/i }),
    );
    fireEvent.click(screen.getByRole('radio', { name: /^Dos columnas/i }));

    expect(sheet).toHaveClass('template-minimal');
    expect(sheet).toHaveClass('layout-two-column');
    expect(sheet).not.toHaveClass('template-classic');
    expect(document.querySelector('.active-template-label')).toHaveTextContent(
      'Minimalista',
    );
    expect(screen.getByRole('radio', { name: /^Dos columnas/i })).toBeChecked();

    const sidebar = document.querySelector('.a4-sidebar');
    expect(sidebar).not.toBeNull();
    expect(sidebar).toHaveTextContent('Habilidades');

    await waitFor(
      () => {
        expect(updateSpy).toHaveBeenCalledWith(
          'cv-123',
          expect.objectContaining({ template: 'minimal', layout: 'two-column' }),
        );
      },
      { timeout: 5000 },
    );
  });

  it('renders the two-column layout independently from the selected visual style', async () => {
    vi.spyOn(apiClient, 'getCV').mockResolvedValueOnce({
      cv: {
        id: 'cv-two-col',
        userId: 'u-1',
        title: 'CV Dos Columnas',
        template: 'minimal',
        layout: 'two-column',
        personalInfo: { fullName: 'Laura Gómez', email: 'laura@example.com' },
        sections: [
          {
            id: 'sec-exp',
            type: 'experience',
            title: 'Experiencia',
            visible: true,
            paginationRule: 'break',
            items: [{ role: 'Tech Lead', company: 'Innovatech' }],
          },
          {
            id: 'sec-skills',
            type: 'skills',
            title: 'Habilidades',
            visible: true,
            paginationRule: 'break',
            items: [{ name: 'TypeScript', category: 'technical' as const }],
          },
          {
            id: 'sec-lang',
            type: 'languages',
            title: 'Idiomas',
            visible: true,
            paginationRule: 'break',
            items: [{ language: 'Inglés', proficiency: 'C1' }],
          },
          {
            id: 'sec-cert',
            type: 'certifications',
            title: 'Certificaciones',
            visible: true,
            paginationRule: 'break',
            items: [{ name: 'AWS Cloud Practitioner', issuer: 'AWS' }],
          },
          {
            id: 'sec-edu',
            type: 'education',
            title: 'Educación',
            visible: true,
            paginationRule: 'break',
            items: [{ degree: 'Ingeniería de Sistemas', institution: 'Universidad Nacional' }],
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    });

    render(
      <AuthProvider>
        <TestRouter>
          <CVEditor />
        </TestRouter>
      </AuthProvider>,
    );

    const sidebar = await waitFor(() => {
      const el = document.querySelector('.a4-sidebar');
      expect(el).not.toBeNull();
      return el;
    });

    const sheet = document.querySelector('.a4-sheet');
    expect(sheet).toHaveClass('template-minimal');
    expect(sheet).toHaveClass('layout-two-column');
    expect(document.querySelector('.active-template-label')).toHaveTextContent(
      'Minimalista',
    );
    expect(screen.getByRole('radio', { name: /^Dos columnas/i })).toBeChecked();

    const body = document.querySelector('.a4-body');
    expect(body).toHaveClass('a4-body-two-col');

    expect(sidebar).toHaveTextContent('Laura Gómez');
    expect(sidebar).toHaveTextContent('Habilidades');
    expect(sidebar).toHaveTextContent('Idiomas');
    expect(sidebar).not.toHaveTextContent('Certificaciones');
    expect(sidebar).not.toHaveTextContent('Experiencia');

    const header = document.querySelector<HTMLElement>('.a4-header');
    expect(header).toHaveClass('a4-header--sidebar');
    expect(sidebar).toContainElement(header);

    const main = document.querySelector('.a4-sections');
    expect(main).toHaveTextContent('Experiencia');
    expect(main).toHaveTextContent('Certificaciones');
    expect(main).toHaveTextContent('Educación');
    expect(main).not.toHaveTextContent('Habilidades');
    expect(main).not.toHaveTextContent('Idiomas');
    expect(main).not.toHaveTextContent('Laura Gómez');
  });

  it('moves sections between columns and personal info placement', async () => {
    const cv = {
      id: 'cv-columns',
      userId: 'u-1',
      title: 'CV Columnas',
      template: 'classic',
      layout: 'two-column',
      personalInfo: { fullName: 'Laura Gómez', email: 'laura@example.com' },
      sections: [
        {
          id: 'sec-exp',
          type: 'experience',
          title: 'Experiencia',
          visible: true,
          paginationRule: 'break',
          items: [{ role: 'Tech Lead', company: 'Innovatech' }],
        },
        {
          id: 'sec-skills',
          type: 'skills',
          title: 'Habilidades',
          visible: true,
          paginationRule: 'break',
          items: [{ name: 'TypeScript', category: 'technical' as const }],
        },
        {
          id: 'sec-cert',
          type: 'certifications',
          title: 'Certificaciones',
          visible: true,
          paginationRule: 'break',
          items: [{ name: 'AWS Cloud Practitioner', issuer: 'AWS' }],
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vi.spyOn(apiClient, 'getCV').mockResolvedValueOnce({ cv });
    const updateSpy = vi.spyOn(apiClient, 'updateCV').mockResolvedValue({ cv });

    render(
      <AuthProvider>
        <TestRouter>
          <CVEditor />
        </TestRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(document.querySelector('.a4-sidebar')).toHaveTextContent('Habilidades');
    });

    // Skills start on the sidebar; move them to the main column.
    fireEvent.click(
      screen.getByRole('button', { name: 'Mover Habilidades a columna principal' }),
    );

    let sidebar = document.querySelector('.a4-sidebar');
    let main = document.querySelector('.a4-sections');
    expect(sidebar).not.toHaveTextContent('Habilidades');
    expect(main).toHaveTextContent('Habilidades');

    // Certifications start on the main column; move them to the sidebar.
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Mover Certificaciones a columna lateral',
      }),
    );

    sidebar = document.querySelector('.a4-sidebar');
    main = document.querySelector('.a4-sections');
    expect(sidebar).toHaveTextContent('Certificaciones');
    expect(main).not.toHaveTextContent('Certificaciones');

    // Personal info defaults to the sidebar, can move to the main column or top header.
    fireEvent.click(screen.getByRole('radio', { name: 'Cabecera superior' }));
    const sheet = document.querySelector('.a4-sheet');
    const topHeader = document.querySelector<HTMLElement>('.a4-header--top');
    expect(topHeader).not.toBeNull();
    expect(sheet).toContainElement(topHeader);
    expect(topHeader?.parentElement).toBe(sheet);

    fireEvent.click(screen.getByRole('radio', { name: 'Columna principal' }));
    const mainHeader = document.querySelector<HTMLElement>('.a4-header--main');
    expect(mainHeader).not.toBeNull();
    expect(document.querySelector('.a4-sections')).toContainElement(mainHeader);

    await waitFor(
      () => {
        expect(updateSpy).toHaveBeenCalled();
        const [calledId, payload] = updateSpy.mock.calls.at(-1) ?? [];
        expect(calledId).toBe('cv-123');
        const savedSections = payload?.['sections'] as
          | Array<{ id: string; column?: string }>
          | undefined;
        expect(savedSections?.find((s) => s.id === 'sec-skills')?.column).toBe(
          'main',
        );
        expect(savedSections?.find((s) => s.id === 'sec-cert')?.column).toBe(
          'sidebar',
        );
        expect(payload?.['design']).toMatchObject({
          personalInfoPlacement: 'main',
        });
      },
      { timeout: 5000 },
    );
  });

  it('customizes sidebar width, background and accent color', async () => {
    const baseCv = {
      id: 'cv-style',
      userId: 'u-1',
      title: 'CV Estilos',
      template: 'classic',
      layout: 'two-column',
      personalInfo: { fullName: 'Laura Gómez', email: 'laura@example.com' },
      sections: [
        {
          id: 'sec-skills',
          type: 'skills',
          title: 'Habilidades',
          visible: true,
          paginationRule: 'break',
          items: [{ name: 'TypeScript', category: 'technical' as const }],
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vi.spyOn(apiClient, 'getCV').mockResolvedValueOnce({ cv: baseCv });
    const updateSpy = vi
      .spyOn(apiClient, 'updateCV')
      .mockResolvedValue({ cv: baseCv });

    render(
      <AuthProvider>
        <TestRouter>
          <CVEditor />
        </TestRouter>
      </AuthProvider>,
    );

    const widthSlider = await screen.findByLabelText(
      /Ancho de la columna lateral/i,
    );
    expect(widthSlider).toHaveValue('35');

    fireEvent.change(widthSlider, { target: { value: '42' } });
    expect(screen.getByText('42%')).toBeInTheDocument();

    const accentInput = screen.getByLabelText('Color de acento');
    fireEvent.change(accentInput, { target: { value: '#0f766e' } });

    const backgroundInput = screen.getByLabelText('Color de fondo lateral');
    fireEvent.change(backgroundInput, { target: { value: '#fef3c7' } });

    const sheet = document.querySelector('.a4-sheet') as HTMLElement;
    expect(sheet.style.getPropertyValue('--cv-sidebar-width')).toBe('42%');
    expect(sheet.style.getPropertyValue('--cv-accent')).toBe('#0f766e');
    expect(sheet.style.getPropertyValue('--cv-sidebar-bg')).toBe('#fef3c7');

    await waitFor(
      () => {
        expect(updateSpy).toHaveBeenCalledWith(
          'cv-123',
          expect.objectContaining({
            design: {
              sidebarWidth: 42,
              sidebarBackground: '#fef3c7',
              accentColor: '#0f766e',
              personalInfoPlacement: 'sidebar',
            },
          }),
        );
      },
      { timeout: 5000 },
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Restablecer color de acento' }),
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Restablecer color de fondo lateral',
      }),
    );

    expect(sheet.style.getPropertyValue('--cv-accent')).toBe('');
    expect(sheet.style.getPropertyValue('--cv-sidebar-bg')).toBe('');
  });

  it('locks editor to single column without photo or icons when ATS layout is selected', async () => {
    const cv = {
      id: 'cv-ats',
      userId: 'u-1',
      title: 'CV ATS',
      template: 'leon',
      layout: 'two-column',
      personalInfo: {
        fullName: 'Laura Gómez',
        email: 'laura@example.com',
        phone: '+34 600 111 222',
        photoUrl: '/uploads/photo.png',
      },
      sections: [
        {
          id: 'sec-skills',
          type: 'skills',
          title: 'Habilidades',
          visible: true,
          paginationRule: 'avoid-break',
          column: 'sidebar' as const,
          items: [{ name: 'TypeScript', category: 'technical' as const }],
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    vi.spyOn(apiClient, 'getCV').mockResolvedValueOnce({ cv });
    const updateSpy = vi.spyOn(apiClient, 'updateCV').mockResolvedValue({ cv });

    render(
      <AuthProvider>
        <TestRouter>
          <CVEditor />
        </TestRouter>
      </AuthProvider>,
    );

    const atsRadio = await screen.findByRole('radio', { name: /^ATS/i });
    fireEvent.click(atsRadio);

    expect(atsRadio).toBeChecked();
    const sheet = document.querySelector('.a4-sheet');
    expect(sheet).toHaveClass('layout-ats');
    expect(sheet).toHaveAttribute('data-ats-mode', 'strict');
    expect(sheet?.querySelector('.a4-sidebar')).toBeNull();
    expect(sheet?.querySelector('img')).toBeNull();
    expect(sheet?.querySelectorAll('svg')).toHaveLength(0);

    // Two-column controls are hidden in ATS mode
    expect(
      screen.queryByLabelText(/Ancho de la columna lateral/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText('Color de fondo lateral'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Mover Habilidades/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Modo ATS activo/i);

    await waitFor(
      () => {
        expect(updateSpy).toHaveBeenCalledWith(
          'cv-123',
          expect.objectContaining({ layout: 'ats', template: 'leon' }),
        );
      },
      { timeout: 5000 },
    );
  });
});
