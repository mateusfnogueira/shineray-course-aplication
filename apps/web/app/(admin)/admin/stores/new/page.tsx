'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function NewStorePage(): React.JSX.Element {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/stores?dialog=create');
  }, [router]);

  return <p className="text-sm text-muted-foreground">Abrindo cadastro de loja…</p>;
}
