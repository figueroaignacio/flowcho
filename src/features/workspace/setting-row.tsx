'use client';

import { Field } from '@/components/field';
import { cn } from '@/lib/cn';

export function SettingRow({
  label,
  description,
  wide = false,
  bare = false,
  children,
}: {
  label: string;
  description?: string;
  wide?: boolean;
  bare?: boolean;
  children: React.ReactElement<Record<string, unknown>>;
}) {
  return (
    <Field
      orientation="horizontal"
      className={cn(
        'min-h-15 gap-x-6 gap-y-3 py-3',
        wide && 'max-sm:flex-col max-sm:items-stretch',
      )}
    >
      <Field.Content>
        <Field.Label className="text-[15px]">{label}</Field.Label>
        {description && (
          <Field.Description className="wrap-anywhere">{description}</Field.Description>
        )}
      </Field.Content>
      {bare ? children : <Field.Control>{children}</Field.Control>}
    </Field>
  );
}
