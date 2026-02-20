<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>United Fleet Lookup</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />

    <!-- Google AdSense -->
    <script
      async
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8223191710151053"
      crossorigin="anonymous"
    ></script>

    <!-- Jetstream-like Font Stack -->
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Source+Sans+Pro:wght@300;400;600&display=swap"
      rel="stylesheet"
    />

    <!-- CSS -->
    <link rel="stylesheet" href="assets/styles-new.css" />
  </head>

  <body>
    <!-- Floating header -->
    <header class="ufl-header">
      <div class="ufl-header-inner">
        <div class="ufl-brand">United Fleet Lookup</div>

        <nav class="ufl-header-nav">
          <a
            class="ufl-donate-cta"
            href="https://buy.stripe.com/6oUcN59jQcaG34Y1s8co000"
            target="_blank"
            rel="noopener noreferrer"
          >
            Donate
          </a>
        </nav>
      </div>

      <!-- Optional runway bar – add 'runway-active' to enable animation -->
      <div class="ufl-runway-bar runway-active"></div>
    </header>

    <main>
      <!-- Hero / intro strip above search (UNBOXED) -->
      <section class="ufl-hero-strip">
        <div class="ufl-hero-inner">
          <span class="ufl-about-badge">Community Resource</span>
        </div>
      </section>

      <!-- WHAT (bubble) -->
      <section class="ufl-section ufl-about ufl-about--what">
        <div class="ufl-section-inner ufl-about-card">
          <div class="ufl-about-header">
            <h2>What is United Fleet Lookup?</h2>
          </div>

          <p>
            United Fleet Lookup is an independently maintained reference tool for
            aviation enthusiasts, frequent flyers, and industry observers seeking
            quick access to information about United Airlines’ active fleet.
          </p>

          <p>
            Users can search aircraft by registration, fleet number, or aircraft
            type to better understand fleet composition, aircraft variants, and
            operational capacity. Data is compiled from publicly available
            aviation sources and reviewed regularly.
          </p>
        </div>
      </section>

      <!-- WHY (bubble) -->
      <section class="ufl-section ufl-about ufl-about--why">
        <div class="ufl-section-inner ufl-about-card">
          <div class="ufl-about-header">
            <h2>Why United Fleet Lookup?</h2>
          </div>

          <p>
            There are many sites that display information about airlines and
            their fleets. The issue I’ve found with most of these sites is that
            each presents a different level of detail, often requiring multiple
            searches across sources to find specific information.
          </p>

          <p>
            For aviation enthusiasts and United frequent travelers like myself, I
            have curated a database that, in addition to commonly published data,
            tracks unique aspects of United Airlines’ fleet, including paint
            status, NEXT progress, and Starlink installations, along with
            milestone dates such as first flight and delivery. Essentially, an
            all-in-one resource.
          </p>

          <p>I hope you find this site helpful.</p>

          <p>- Zack</p>
        </div>
      </section>

      <!-- CTA button linking to the tracker (now below the second bubble) -->
      <div class="ufl-cta-band">
        <a href="/lookup.html" class="ufl-primary-cta">Go to Fleet Lookup</a>
      </div>
    </main>

    <footer>
      &copy; <span id="year"></span> United Fleet Lookup
      <div class="ufl-footer-disclaimer">
        <i>Not affiliated with or endorsed by United Airlines.</i>
      </div>
    </footer>

    <!-- Main JS as ES module -->
    <script type="module" src="assets/main.js?v=5"></script>
  </body>
</html>