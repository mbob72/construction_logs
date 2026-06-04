import { Select } from '@mantine/core';
import { useDispatch, useSelector } from 'react-redux';
import { selectSelectedUserId, selectUsers } from '../model/selectors';
import { selectUser } from '../model/userSlice';

export function UserSelector() {
  const users = useSelector(selectUsers);
  const selectedUserId = useSelector(selectSelectedUserId);
  const dispatch = useDispatch();

  return (
    <Select
      label="Текущий пользователь"
      placeholder="Выберите пользователя"
      data={users.map((u) => ({ value: u.id, label: u.name }))}
      value={selectedUserId}
      onChange={(value) => dispatch(selectUser(value))}
      aria-label="Выбор пользователя"
      disabled={users.length === 0}
      clearable
    />
  );
}
