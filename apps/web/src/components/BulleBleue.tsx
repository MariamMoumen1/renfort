'use client';

// Grande bulle bleue décorative des pages de connexion (style : renfort-design.css).
// Un clic la fait rétrécir puis disparaître ; elle revient au prochain rechargement de la page.
import { useState } from 'react';

export default function BulleBleue() {
  const [etat, setEtat] = useState<'visible' | 'ferme' | 'parti'>('visible');
  if (etat === 'parti') return null;

  function masquer() {
    setEtat('ferme'); // lance l'animation de disparition (CSS)
    setTimeout(() => setEtat('parti'), 450); // puis retire l'élément
  }

  return (
    <button
      type="button"
      aria-label="Masquer la bulle décorative"
      title="Cliquez pour la faire disparaître"
      className={`renfort-bulle${etat === 'ferme' ? ' renfort-bulle-ferme' : ''}`}
      onClick={masquer}
    />
  );
}