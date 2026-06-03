import { TextInput, type TextInputProps } from '@mantine/core';

type CalendarDateInputProps = Omit<TextInputProps, 'max' | 'onChange' | 'type' | 'value'> & {
  max?: string;
  value: string;
  onChange: (value: string) => void;
};

export function getTodayDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function CalendarDateInput({ max = getTodayDateString(), onChange, value, ...props }: CalendarDateInputProps) {
  return (
    <TextInput
      {...props}
      max={max}
      type="date"
      value={value}
      onChange={(event) => {
        const nextValue = event.currentTarget.value;
        if (nextValue && nextValue > max) return;

        onChange(nextValue);
      }}
    />
  );
}
