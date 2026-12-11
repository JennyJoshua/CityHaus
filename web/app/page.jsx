const stayTypes = [
  "Hotels",
  "Guesthouses",
  "Lodges",
  "Apartments",
  "Homestays",
  "Private rooms"
];

export default function HomePage() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="/" aria-label="CityHaus home">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>CityHaus</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a className="nav-cta" href="#hosts">List your place</a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">STAY LOCAL. EXPLORE PNG.</p>
          <h1>Find a place that feels like <em>your place.</em></h1>
          <p className="hero-description">
            Explore places to stay across Papua New Guinea. Connect directly
            with accommodation providers, with no booking fees or online
            payment in this first release.
          </p>
          <a className="primary-button" href="#browse">Explore accommodation <span aria-hidden="true">→</span></a>
          <p className="hero-note">Browse freely. No guest account required.</p>
        </div>
        <div className="hero-art" role="img" aria-label="Illustration of a welcoming PNG island home">
          <div className="sun" />
          <div className="hill hill-back" />
          <div className="hill hill-front" />
          <div className="house">
            <div className="roof" />
            <div className="house-body"><span className="door" /><span className="window" /></div>
          </div>
          <div className="art-caption">Your next stay starts here.</div>
        </div>
      </section>

      <section className="browse-section" id="browse">
        <div className="section-heading">
          <div>
            <p className="eyebrow">DISCOVER PNG</p>
            <h2>Find your kind of stay</h2>
          </div>
          <p className="section-intro">From city stays to quiet getaways, discover accommodation that suits your journey.</p>
        </div>
        <div className="stay-types" aria-label="Accommodation types">
          {stayTypes.map((type) => <span className="stay-chip" key={type}>{type}</span>)}
        </div>
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">⌂</div>
          <h3>Verified places are coming soon</h3>
          <p>
            We are preparing the first CityHaus listings. Only approved,
            eligible accommodation will appear here once the listing and
            verification systems are connected.
          </p>
          <span className="status-note">Development preview · Listings are not live yet</span>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <p className="eyebrow">SIMPLE BY DESIGN</p>
        <h2>A more direct way to find a stay</h2>
        <div className="steps">
          <article><span>01</span><h3>Explore</h3><p>Browse accommodation options across Papua New Guinea without creating a guest account.</p></article>
          <article><span>02</span><h3>Compare</h3><p>Review location, accommodation type, amenities and prices shown in PGK.</p></article>
          <article><span>03</span><h3>Enquire directly</h3><p>Contact the host about your stay. CityHaus does not promise availability or take payments in Phase 1.</p></article>
        </div>
      </section>

      <section className="host-section" id="hosts">
        <div>
          <p className="eyebrow">FOR ACCOMMODATION PROVIDERS</p>
          <h2>Have a place to share?</h2>
          <p>CityHaus will give eligible hosts a place to present their accommodation to travellers across PNG.</p>
        </div>
        <span className="coming-soon">Provider registration opens after verification setup</span>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="/"><span className="brand-mark">C</span><span>CityHaus</span></a>
        <p>Built for stays across Papua New Guinea.</p>
        <span>© {new Date().getFullYear()} CityHaus</span>
      </footer>
    </main>
  );
}
