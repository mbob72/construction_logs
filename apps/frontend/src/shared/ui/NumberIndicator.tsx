import { Box, Text } from '@mantine/core';

type NumberIndicatorProps = {
  value: number | string;
  integerDigits?: number;
  fractionDigits?: number;
};

function splitNumber(value: number | string) {
  const text = String(value).trim();
  const separatorIndex = text.search(/[.,]/);

  if (separatorIndex === -1) {
    return { fraction: '', integer: text, separator: '.', text };
  }

  return {
    fraction: text.slice(separatorIndex + 1),
    integer: text.slice(0, separatorIndex) || '0',
    separator: text[separatorIndex],
    text,
  };
}

export function NumberIndicator({ fractionDigits = 3, integerDigits = 7, value }: NumberIndicatorProps) {
  const parts = splitNumber(value);
  const hasFraction = parts.fraction.length > 0;

  return (
    <Box
      aria-label={parts.text}
      data-testid="number-indicator"
      role="text"
      style={{
        alignItems: 'baseline',
        display: 'inline-grid',
        fontVariantNumeric: 'tabular-nums',
        gridTemplateColumns: `${integerDigits}ch auto ${fractionDigits}ch`,
      }}
    >
      <Text component="span" fw={600} size="sm" ta="right">
        {parts.integer}
      </Text>
      <Text component="span" fw={600} mx={2} size="sm" style={{ visibility: hasFraction ? 'visible' : 'hidden' }}>
        {parts.separator}
      </Text>
      <Text component="span" fw={600} size="sm" ta="left">
        {parts.fraction}
      </Text>
    </Box>
  );
}
