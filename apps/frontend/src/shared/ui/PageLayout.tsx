import { AppShell, Container, Group, Title } from '@mantine/core';
import { ReactNode } from 'react';

export function PageLayout({ headerRight, children }: { headerRight?: ReactNode; children: ReactNode }) {
  return (
    <AppShell header={{ height: 64 }}>
      <AppShell.Header>
        <Container size="lg" h="100%">
          <Group justify="space-between" h="100%">
            <Title order={3}>Work Journal</Title>
            {headerRight}
          </Group>
        </Container>
      </AppShell.Header>
      <AppShell.Main>
        <Container size="lg" py="md">{children}</Container>
      </AppShell.Main>
    </AppShell>
  );
}
