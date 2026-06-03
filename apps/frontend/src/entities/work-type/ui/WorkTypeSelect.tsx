import { Button, Group, Select, Stack } from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import { hasExactMatch } from './workType.utils';
import { useWorkTypesListQuery } from '../../../shared/api/appApi';

export function WorkTypeSelect({ value, onChange, onCreate }: { value: string | null; onChange: (v: string | null) => void; onCreate: (name: string) => void; }) {
  const { data: items = [] } = useWorkTypesListQuery(undefined);
  const [search, setSearch] = useState('');
  const createValue = search.trim();
  const options = useMemo(() => items.map((x) => ({ value: x.id, label: x.name })), [items]);
  const exactMatch = hasExactMatch(items, search);
  const showCreate = createValue.length > 0 && !exactMatch;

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
        label="Work type"
        data={options}
        value={value}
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
            variant="light"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onCreate(createValue)}
          >
            Add "{createValue}" to list
          </Button>
        </Group>
      ) : null}
    </Stack>
  );
}
