import { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { MobileNav } from './MobileNav';
import { useCreateModal } from '@/contexts/CreateModalContext';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { openCreateModal } = useCreateModal();

  return (
    <div className="min-h-screen bg-background">
      <Navbar onCreateClick={() => openCreateModal('challenge')} />
      <main className="pt-20 pb-24 md:pb-8">{children}</main>
      <MobileNav onCreateClick={() => openCreateModal('challenge')} />
    </div>
  );
}
