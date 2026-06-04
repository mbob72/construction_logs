import { Button, Combobox, Group, Stack, Textarea, useCombobox, type InputWrapperProps } from '@mantine/core';
import { useEffect, useId, useMemo, useState } from 'react';
import { hasExactMatch } from './workType.utils';
import { useWorkTypesListQuery } from '../../../shared/api/appApi';

const MAX_WORK_TYPE_NAME_LENGTH = 50;

type WorkTypeSelectProps = Pick<InputWrapperProps, 'error' | 'withAsterisk'> & {
  value: string | null;
  onChange: (value: string | null) => void;
  onCreate: (name: string) => void;
};

export function WorkTypeSelect({ error, value, onChange, onCreate, withAsterisk }: WorkTypeSelectProps) {
  const { data: items = [] } = useWorkTypesListQuery(undefined);
  const combobox = useCombobox();
  const inputId = useId();
  const [search, setSearch] = useState('');
  const createValue = search.trim();
  const options = useMemo(() => items.map((x) => ({ value: x.id, label: x.name })), [items]);
  const filteredOptions = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();

    if (!normalizedSearch) return options;

    return options.filter((option) => option.label.toLocaleLowerCase().includes(normalizedSearch));
  }, [options, search]);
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
      <Combobox
        store={combobox}
        withinPortal={false}
        onOptionSubmit={(optionValue) => {
          const selected = items.find((item) => item.id === optionValue);
          if (!selected) return;
          onChange(selected.id);
          setSearch(selected.name);
          combobox.closeDropdown();
        }}
      >
        <Combobox.Target>
          <Textarea
            id={inputId}
            label="Тип работ"
            error={selectError}
            value={search}
            withAsterisk={withAsterisk}
            minRows={2}
            maxRows={2}
            autosize={false}
            onFocus={() => combobox.openDropdown()}
            onBlur={() => combobox.closeDropdown()}
            onChange={(event) => {
              const nextValue = event.currentTarget.value;
              setSearch(nextValue);
              if (!nextValue.trim()) {
                onChange(null);
              } else {
                const selected = items.find((item) => item.id === value);
                if (selected && selected.name !== nextValue) {
                  onChange(null);
                }
              }
              combobox.openDropdown();
              combobox.updateSelectedOptionIndex();
            }}
          />
        </Combobox.Target>
        <Combobox.Dropdown>
          <Combobox.Options>
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <Combobox.Option key={option.value} value={option.value}>
                  {option.label}
                </Combobox.Option>
              ))
            ) : (
              <Combobox.Empty>Ничего не найдено</Combobox.Empty>
            )}
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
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
