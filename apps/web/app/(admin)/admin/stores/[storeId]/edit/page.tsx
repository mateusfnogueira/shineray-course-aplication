'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function EditStorePage(): React.JSX.Element {
  const { storeId } = useParams<{ storeId: string }>();
  const router = useRouter();

  useEffect(() => {
    router.replace(`/admin/stores?dialog=edit&storeId=${encodeURIComponent(storeId)}`);
  }, [router, storeId]);

  return <p className="text-sm text-muted-foreground">Abrindo edição da loja…</p>;
}
