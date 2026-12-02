import Link from 'next/link';

// Petites icones dessinees en SVG (aucune librairie a installer)
const Fleche = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

// Logo : lettre R orange (dessinee en SVG) + mot RENFORT suivi d'un point orange
function Marque() {
  return (
    <Link href="/" className="lp-marque" aria-label="RENFORT - accueil">
      <svg viewBox="0 0 44 48" aria-hidden="true">
        <path fill="#f47a1f" fillRule="evenodd" d="M3 3h21c9.500 0 15.500 5 15.500 13 0 6-3.500 10.500-9.500 12.500L41 45H29.500L20 30.500h-6.500V45H3zM13.500 12v11h9.500c4 0 6.500-2 6.500-5.500S27 12 23 12z" />
      </svg>
      RENFORT<i>.</i>
    </Link>
  );
}

export default function Accueil() {
  return (
    <div className="lp" id="accueil">
      {/* ===== Haut de page : la photo reste en fond ===== */}
      <div className="lp-haut">
        <header className="lp-nav">
          <Marque />
          <nav className="lp-liens">
            <a href="#accueil" className="actif">Accueil</a>
            <a href="#esprit">À propos</a>
            <a href="#solutions">Services</a>
            <a href="#tarifs">Tarifs</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="lp-actions">
            <Link href="/etablissement/connexion" className="lp-btn lp-btn-vide">Se connecter</Link>
            <Link href="/demande-acces" className="lp-btn lp-btn-plein">S&apos;inscrire <Fleche /></Link>
          </div>
        </header>

        <section className="lp-hero">
          <p className="lp-eyebrow lp-eyebrow-trait">L&apos;humain fait la différence</p>
          <h1>
            Le bon renfort,<br />au <em>bon moment.</em>
          </h1>
          <svg className="lp-souligne" viewBox="0 0 560 14" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 9 C 140 2, 420 2, 558 8" fill="none" stroke="#f9a15c" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <p className="lp-texte">
            Trouvez rapidement les talents de l&apos;hôtellerie-restauration dont votre établissement a besoin.
          </p>
          <div className="lp-boutons">
            <Link href="/demande-acces" className="lp-btn lp-btn-plein">Trouver un extra <Fleche /></Link>
            <a href="#solutions" className="lp-btn lp-btn-vide">En savoir plus</a>
          </div>
          <div className="lp-serenite">
            <span>
              <svg viewBox="0 0 24 24" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.500L19 7" /></svg>
            </span>
            Moins de recherche. Plus de sérénité.
          </div>
        </section>
      </div>

      {/* ===== 3 avantages ===== */}
      <section className="lp-avantages">
        <div className="lp-avantage">
          <div className="lp-ico">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          </div>
          <div>
            <h3>Réponse sous 48h</h3>
            <p>Un renfort rapide et efficace.</p>
          </div>
        </div>
        <div className="lp-avantage">
          <div className="lp-ico">
            <svg viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z" /><path d="M8.500 12l2.500 2.500 4.500-5" /></svg>
          </div>
          <div>
            <h3>Talents vérifiés</h3>
            <p>Des professionnels de confiance.</p>
          </div>
        </div>
        <div className="lp-avantage">
          <div className="lp-ico">
            <svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>
          </div>
          <div>
            <h3>Une solution flexible</h3>
            <p>Pour tous vos besoins.</p>
          </div>
        </div>
      </section>

      {/* ===== Solutions ===== */}
      <section className="lp-solutions" id="solutions">
        <p className="lp-eyebrow">À chaque besoin, sa solution</p>
        <div className="lp-grille">
          <div className="lp-carte">
            <div className="lp-ico">
              <svg viewBox="0 0 24 24"><rect x="7" y="2.500" width="10" height="19" rx="2.500" /><path d="M11 18.500h2" /></svg>
            </div>
            <p className="petit">Pour les extras</p>
            <h3>Application Extra</h3>
            <p>Trouvez des missions partout, à tout moment.</p>
            <span className="lien">En savoir plus <Fleche /></span>
          </div>
          <Link href="/etablissement/connexion" className="lp-carte">
            <div className="lp-ico bleu">
              <svg viewBox="0 0 24 24"><path d="M5 21V4a1 1 0 011-1h8a1 1 0 011 1v17M15 9h3a1 1 0 011 1v11M3 21h18M9 7h2M9 11h2M9 15h2" /></svg>
            </div>
            <p className="petit">Pour les établissements</p>
            <h3>Plateforme Établissement</h3>
            <p>Publiez vos besoins et gérez vos équipes.</p>
            <span className="lien">En savoir plus <Fleche /></span>
          </Link>
          <Link href="/admin/connexion" className="lp-carte">
            <div className="lp-ico">
              <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 21h8M12 16v5" /></svg>
            </div>
            <p className="petit">Pour un suivi simplifié</p>
            <h3>Espace RENFORT</h3>
            <p>Une gestion simplifiée avec notre back-office.</p>
            <span className="lien">En savoir plus <Fleche /></span>
          </Link>
        </div>
        <p className="lp-rencontre">La bonne rencontre fait toute la différence.</p>
      </section>

      {/* ===== L'esprit RENFORT ===== */}
      <section className="lp-esprit" id="esprit">
        <div>
          <p className="lp-eyebrow">L&apos;esprit RENFORT</p>
          <h2>Votre métier, c&apos;est l&apos;accueil.<br />Le nôtre, c&apos;est le lien.</h2>
        </div>
        <p>
          Derrière chaque service réussi, il y a une équipe. RENFORT rapproche les talents et les
          établissements pour rendre le recrutement plus simple, plus humain et plus flexible.
        </p>
      </section>

      {/* ===== Tarifs ===== */}
      <section className="lp-accomp" id="tarifs">
        <div>
          <h2>Un accompagnement adapté.</h2>
          <p>Parlons de vos besoins pour trouver la formule qui vous correspond.</p>
        </div>
        <Link href="/demande-acces" className="lp-btn lp-btn-plein">Découvrir les tarifs <Fleche /></Link>
      </section>

      {/* ===== FAQ ===== */}
      <section className="lp-faq" id="faq">
        <h2>Vos questions, nos réponses.</h2>
        <details>
          <summary>À qui s&apos;adresse RENFORT ?</summary>
          <p>Aux établissements de l&apos;hôtellerie-restauration qui cherchent des renforts, et aux extras qui souhaitent trouver des missions.</p>
        </details>
        <details>
          <summary>Comment trouver un extra ?</summary>
          <p>Après validation de votre demande d&apos;accès par notre équipe, vous recherchez par poste, ville et disponibilités, ou vous publiez une mission.</p>
        </details>
        <details>
          <summary>Puis-je choisir mes disponibilités ?</summary>
          <p>Oui. Depuis l&apos;application, l&apos;extra renseigne ses créneaux et ne reçoit que les missions qui lui correspondent.</p>
        </details>
      </section>

      {/* ===== Pied de page ===== */}
      <footer className="lp-pied">
        <Marque />
        <span>L&apos;hôtellerie-restauration, mieux entourée.</span>
        <span className="droite">© 2026 RENFORT</span>
      </footer>
    </div>
  );
}