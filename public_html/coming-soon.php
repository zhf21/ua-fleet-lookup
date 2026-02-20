<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>United Fleet Lookup</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <!-- Google AdSense -->
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8223191710151053" crossorigin="anonymous"></script>

  <!-- Jetstream-like Font Stack -->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Source+Sans+Pro:wght@300;400;600&display=swap" rel="stylesheet">

  <!-- Main site stylesheet (contains header styles) -->
  <link rel="stylesheet" href="assets/styles.css">

  <!-- Coming Soon page–specific styling -->
  <link rel="stylesheet" href="assets/coming-soon.css">
</head>

<body>

  <!-- Main-site Header (nav removed) -->
  <header class="ufl-header">
    <div class="ufl-header-inner">
      <div class="ufl-brand">United Fleet Lookup</div>
      <!-- No nav tabs on Coming Soon -->
    </div>

    <!-- Animated runway bar inside header -->
    <div class="ufl-runway-bar runway-active"></div>
  </header>

  <main class="cs-main">
    <div class="cs-hero-container">
      <h1 class="cs-title">Something New Is Preparing for Departure…</h1>

      <p class="cs-subtitle">
        A resource for fleet followers, enthusiasts, and anyone who wants to understand their aircraft better.
      </p>

      <p class="cs-tagline">
        Optimized for precision. Designed for clarity. Built for the United community.
      </p>
    </div>
  </main>

  <footer>
    &copy; <span id="year"></span> United Fleet Lookup
  </footer>

  <script>
    document.getElementById("year").textContent = new Date().getFullYear();
  </script>

</body>
</html>