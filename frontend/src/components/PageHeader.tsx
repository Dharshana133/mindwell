import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, actions }) => {
  return (
    <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--mw-text-primary)]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)] mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
};
