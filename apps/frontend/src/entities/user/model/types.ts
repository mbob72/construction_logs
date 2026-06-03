export type DemoUser = { id: string; name: string; role?: string };

export type UserState = {
  selectedUserId: string | null;
  users: DemoUser[];
};
