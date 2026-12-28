import { useState, type ReactElement } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

/** Data router for page tests: pages that warn about unsaved changes need one. */
export default function TestRouter({ children }: { children: ReactElement }): ReactElement {
  const [router] = useState(() => createMemoryRouter([{ path: '*', element: children }]));
  return <RouterProvider router={router} />;
}
