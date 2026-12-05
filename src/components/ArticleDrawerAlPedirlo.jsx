import React, { lazy, Suspense, useEffect, useState } from 'react';

// El lector de artículos trae consigo el intérprete de markdown (116 KB). Antes
// iba dentro del código de entrada de todas las visitas, aunque solo sirve al
// abrir un artículo (auditoría de eficiencia, área 3, 4 dic 2026). Ahora se
// baja la primera vez que alguien pide un artículo.
const ArticleDrawer = lazy(() => import('@/components/ArticleDrawer'));

const ArticleDrawerAlPedirlo = () => {
  // El último artículo pedido. Mientras el lector baja, este componente es el
  // único que escucha; cuando el lector se monta, arranca con ese artículo y
  // sigue escuchando por su cuenta.
  const [slugPedido, setSlugPedido] = useState(null);

  useEffect(() => {
    const alPedir = (e) => {
      const s = e.detail?.slug;
      if (s) setSlugPedido(s);
    };
    window.addEventListener('gatoencerrado:open-article-overlay', alPedir);
    return () => window.removeEventListener('gatoencerrado:open-article-overlay', alPedir);
  }, []);

  if (!slugPedido) return null;
  return (
    <Suspense fallback={null}>
      <ArticleDrawer slugInicial={slugPedido} />
    </Suspense>
  );
};

export default ArticleDrawerAlPedirlo;
