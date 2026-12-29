import { NumberField } from '@/components/number-field';

export function MinutesField({
  id,
  value,
  onValueChange,
  min = 5,
  max = 180,
  step = 5,
  unit = 'minute',
  ...props
}: {
  id?: string;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: 'minute' | 'hour' | 'day';
}) {
  return (
    <NumberField
      {...props}
      id={id}
      className="w-40 shrink-0 max-md:w-46"
      value={value}
      min={min}
      max={max}
      step={step}
      format={{ style: 'unit', unit, unitDisplay: unit === 'minute' ? 'short' : 'long' }}
      locale="en"
      onValueChange={(next) => onValueChange(next ?? min)}
    >
      <NumberField.Group className="max-md:h-11">
        <NumberField.Decrement className="max-md:w-11" />
        <NumberField.Input className="text-center tabular-nums" />
        <NumberField.Increment className="max-md:w-11" />
      </NumberField.Group>
    </NumberField>
  );
}
