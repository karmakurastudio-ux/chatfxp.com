import type { ReactNode } from 'react';

export interface SurfaceCardProps {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
}

/**
 * Shared semantic-token surface card replacing hardcoded hex backgrounds.
 */
export function SurfaceCard({ children, className = '', elevated = false }: SurfaceCardProps) {
  return (
    <div
      style={{
        backgroundColor: elevated ? 'var(--surface-elevated)' : 'var(--surface)',
        borderColor: 'var(--border)',
        color: 'var(--text-primary)',
      }}
      className={`rounded-2xl border ${elevated ? 'shadow-lg' : 'shadow-xs'} ${className}`}
    >
      {children}
    </div>
  );
}
