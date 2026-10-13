import type { ReactNode } from 'react';

// Next preserves this DOM host while navigating between /world routes.
// Fullscreen must belong to this host rather than a scene that unmounts.
export default function WorldLayout({ children }: { children: ReactNode }) {
  return <div className="world-fullscreen-host" data-world-fullscreen>{children}</div>;
}
