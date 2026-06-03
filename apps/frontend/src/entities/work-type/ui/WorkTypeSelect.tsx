import { Button, Group, Select, Stack, type SelectProps } from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import { hasExactMatch } from './workType.utils';
import { useWorkTypesListQuery } from '../../../shared/api/appApi';

const MAX_WORK_TYPE_NAME_LENGTH = 50;

type WorkTypeSelectProps = Pick<SelectProps, 'error' | 'withAsterisk'> & {
  value: string | null;
  onChange: (value: string | null) => void;
  onCreate: (name: string) => void;
};

export function WorkTypeSelect({ error, value, onChange, onCreate, withAsterisk }: WorkTypeSelectProps) {
  const { data: items = [] } = useWorkTypesListQuery(undefined);
  const [search, setSearch] = useState('');
  const createValue = search.trim();
  const options = useMemo(() => items.map((x) => ({ value: x.id, label: x.name })), [items]);
  const exactMatch = hasExactMatch(items, search);
  const showCreate = createValue.length > 0 && !exactMatch;
  const createNameError = createValue.length > MAX_WORK_TYPE_NAME_LENGTH
    ? `Название типа работ не должно превышать ${MAX_WORK_TYPE_NAME_LENGTH} символов`
    : null;
  const selectError = createNameError ?? error;

  useEffect(() => {
    if (!value) {
      setSearch('');
    }
  }, [value]);

  useEffect(() => {
    if (!value) return;
    const selected = items.find((item) => item.id === value);
    if (selected) {
      setSearch(selected.name);
    }
  }, [value, items]);

  return (
    <Stack>
      <Select
        searchable
        label="Тип работ"
        data={options}
        error={selectError}
        value={value}
        withAsterisk={withAsterisk}
        searchValue={search}
        onSearchChange={setSearch}
        onChange={(v) => {
          onChange(v);
          if (!v) return;
          const selected = items.find((item) => item.id === v);
          if (selected) {
            setSearch(selected.name);
          }
        }}
      />
      {showCreate ? (
        <Group>
          <Button
            disabled={Boolean(createNameError)}
            variant="light"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onCreate(createValue)}
          >
            Добавить «{createValue}» в список
          </Button>
        </Group>
      ) : null}
    </Stack>
  );
}
