'use client';

import { useEffect } from 'react';

/** Position an explicitly requested verse; never animate religious text. */
export function ReaderPosition({ayah}:{ayah:number}) {
  useEffect(()=>{if(ayah>1&&!location.hash)document.getElementById(`ayah-${ayah}`)?.scrollIntoView({behavior:'instant',block:'center'});},[ayah]);
  return null;
}
