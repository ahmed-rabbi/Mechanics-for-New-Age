export async function onRequestGet() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>M4NA Digital Research Library</title>

<style>
* { box-sizing: border-box; }

body {
  margin: 0;
  background: #f2f4ed;
  color: #263421;
  font-family: Arial, sans-serif;
}

header {
  background: #344b2c;
  color: white;
  text-align: center;
  padding: 24px 15px;
}

header h1 {
  margin: 0 0 9px;
  font-size: 25px;
}

header p {
  margin: 0;
  color: #e1e9d6;
}

.container {
  max-width: 1100px;
  margin: 25px auto;
  padding: 0 15px;
}

.book-title {
  text-align: center;
  margin-bottom: 22px;
}

.book-title h2 {
  font-size: 23px;
  line-height: 1.4;
  margin: 0 0 8px;
}

.book-title p {
  color: #65745a;
  margin: 0;
}

.reader {
  background: white;
  border-radius: 12px;
  padding: 15px;
  box-shadow: 0 3px 16px rgba(0,0,0,.09);
}

.layout-controls {
  display: flex;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.layout-controls button {
  background: #e5ebdd;
  color: #344b2c;
  border: 1px solid #bdc8b3;
}

.layout-controls button.active {
  background: #526b35;
  color: white;
}

#bookViewport {
  height: 78vh;
  min-height: 350px;
  overflow: auto;
  background: #e9ece5;
  border-radius: 8px;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

#bookPages {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
  padding: 15px;
}

#bookViewport.horizontal {
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
}

#bookViewport.horizontal #bookPages {
  flex-direction: row;
  align-items: center;
  height: 100%;
  width: max-content;
}

.book-page {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 180px;
  scroll-snap-align: center;
}

#bookViewport.horizontal .book-page {
  width: min(85vw, 1000px);
  height: 100%;
  flex: 0 0 min(85vw, 1000px);
}

.book-page img {
  display: block;
  max-width: 100%;
  max-height: 75vh;
  height: auto;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
}

#bookViewport.horizontal .book-page img {
  max-height: 72vh;
}

.status {
  text-align: center;
  padding: 20px;
  color: #526b35;
}

.controls {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 18px;
}

button {
  border: 0;
  border-radius: 6px;
  padding: 12px 19px;
  background: #526b35;
  color: white;
  font-size: 15px;
  cursor: pointer;
}

button:hover {
  background: #3e5428;
}

button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

.page-input {
  width: 75px;
  padding: 11px;
  border: 1px solid #bdc8b3;
  border-radius: 6px;
  font-size: 15px;
  text-align: center;
}

.page-info {
  text-align: center;
  margin-top: 15px;
  color: #53634a;
}

.message {
  text-align: center;
  padding: 35px 15px;
  line-height: 1.6;
}

.message a {
  color: #526b35;
  font-weight: bold;
}

footer {
  text-align: center;
  padding: 25px 10px;
  color: #65745a;
  font-size: 13px;
}

@media(max-width:600px) {
  header h1 { font-size: 21px; }

  .book-title h2 { font-size: 19px; }

  .reader { padding: 9px; }

  #bookViewport { height: 72vh; }

  button { padding: 11px 14px; }
}
</style>
</head>

<body>

<header>
  <h1>MECHANICS FOR NEW AGE (M4NA)</h1>
  <p>Digital Research Library</p>
</header>

<main class="container">

<section class="book-title">
  <h2>Theories &amp; Elaborations of the Classical Mechanics of M4NA Framework</h2>
  <p>Shah Ahmed Fazley Rabbi, BAM, ndc</p>
</section>

<section class="reader">

  <div class="layout-controls">
    <button id="verticalButton" class="active">Vertical Reading</button>
    <button id="horizontalButton">Horizontal Reading</button>
  </div>

  <div id="bookViewport">
    <div id="bookPages">
      <div class="status">Verifying your M4NA membership...</div>
    </div>
  </div>

  <div class="controls">
    <button id="previous" disabled>← Previous</button>

    <label>
      Page
      <input class="page-input" id="pageNumber"
        type="number" min="1" max="365" value="1">
      of 365
    </label>

    <button id="go">Go</button>
    <button id="next" disabled>Next →</button>
  </div>

  <div class="page-info" id="pageInfo">
    Loading book...
  </div>

</section>
</main>

<footer>
  MECHANICS FOR NEW AGE (M4NA)<br>
  www.mechanicsfornewage.com
</footer>

<script>
(() => {
  const totalPages = 365;

  const viewport = document.getElementById("bookViewport");
  const pagesContainer = document.getElementById("bookPages");
  const pageNumber = document.getElementById("pageNumber");
  const pageInfo = document.getElementById("pageInfo");
  const previous = document.getElementById("previous");
  const next = document.getElementById("next");
  const go = document.getElementById("go");

  const verticalButton = document.getElementById("verticalButton");
  const horizontalButton = document.getElementById("horizontalButton");

  let currentPage = 1;
  let horizontal = false;
  let authenticated = false;
  let stopped = false;
  const pageElements = [];
  const pageURLs = new Map();
  const loadingPages = new Set();

  function updateControls() {
    pageNumber.value = currentPage;
    previous.disabled = currentPage <= 1;
    next.disabled = currentPage >= totalPages;
    pageInfo.textContent = "Page " + currentPage + " of " + totalPages;
  }

  function showMessage(message, signIn = false) {
    pagesContainer.innerHTML = "";

    const box = document.createElement("div");
    box.className = "message";
    box.textContent = message;

    if (signIn) {
      const link = document.createElement("a");
      link.href = "/login";
      link.textContent = "Sign in to your M4NA account";
      box.appendChild(document.createElement("br"));
      box.appendChild(link);
    }

    pagesContainer.appendChild(box);
  }

  async function loadImage(number) {
    if (!authenticated || stopped || loadingPages.has(number)) return;

    const slot = pageElements[number - 1];

    if (slot.querySelector("img")) return;

    loadingPages.add(number);

    try {
      const response = await fetch(
        "/api/library/page/" + number,
        {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store"
        }
      );

      if (response.status === 401) {
        stopped = true;
        showMessage(
          "Access to this book requires an active M4NA member account.",
          true
        );
        pageInfo.textContent = "Please sign in to continue.";
        return;
      }

      if (!response.ok) {
        slot.textContent = "Unable to load page " + number + ".";
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      pageURLs.set(number, url);

      const image = document.createElement("img");
      image.alt = "M4NA book page " + number;
      image.draggable = false;
      image.src = url;

      image.addEventListener("contextmenu", event => {
        event.preventDefault();
      });

      slot.innerHTML = "";
      slot.appendChild(image);

    } catch (error) {
      slot.textContent = "Connection error. Please try again.";
    } finally {
      loadingPages.delete(number);
    }
  }

  function createPages() {
    pagesContainer.innerHTML = "";

    for (let number = 1; number <= totalPages; number++) {
      const slot = document.createElement("div");
      slot.className = "book-page";
      slot.dataset.page = number;
      slot.textContent = "Loading page " + number + "...";

      pagesContainer.appendChild(slot);
      pageElements.push(slot);
    }
  }

  const loadObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting || stopped) return;

      const number = Number(entry.target.dataset.page);
      loadImage(number);
    });
  }, {
    root: viewport,
    rootMargin: "150% 150%",
    threshold: 0
  });

  const unloadObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) return;

      const number = Number(entry.target.dataset.page);
      const url = pageURLs.get(number);

      if (!url || number === currentPage) return;

      const image = entry.target.querySelector("img");

      if (image) {
        image.remove();
        URL.revokeObjectURL(url);
        pageURLs.delete(number);
        entry.target.textContent = "Page " + number;
      }
    });
  }, {
    root: viewport,
    rootMargin: "300% 300%",
    threshold: 0
  });

  function observePages() {
    pageElements.forEach(slot => {
      loadObserver.observe(slot);
      unloadObserver.observe(slot);
    });
  }

  function goToPage(number) {
    if (!Number.isInteger(number) || number < 1 || number > totalPages) {
      pageInfo.textContent = "Enter a page number between 1 and 365.";
      return;
    }

    currentPage = number;
    updateControls();

    const slot = pageElements[number - 1];

    slot.scrollIntoView({
      behavior: "smooth",
      block: horizontal ? "nearest" : "start",
      inline: horizontal ? "center" : "nearest"
    });

    loadImage(number);
  }

  function setLayout(useHorizontal) {
    horizontal = useHorizontal;

    viewport.classList.toggle("horizontal", horizontal);
    verticalButton.classList.toggle("active", !horizontal);
    horizontalButton.classList.toggle("active", horizontal);

    goToPage(currentPage);
  }

  verticalButton.addEventListener("click", () => setLayout(false));
  horizontalButton.addEventListener("click", () => setLayout(true));

  previous.addEventListener("click", () => {
    if (currentPage > 1) goToPage(currentPage - 1);
  });

  next.addEventListener("click", () => {
    if (currentPage < totalPages) goToPage(currentPage + 1);
  });

  go.addEventListener("click", () => {
    goToPage(Number(pageNumber.value));
  });

  pageNumber.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      goToPage(Number(pageNumber.value));
    }
  });

  const activeObserver = new IntersectionObserver(entries => {
    const visible = entries
      .filter(entry => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

    if (visible.length) {
      currentPage = Number(visible[0].target.dataset.page);
      updateControls();
    }
  }, {
    root: viewport,
    threshold: [0.4, 0.6, 0.8]
  });

  function observeActivePages() {
    pageElements.forEach(slot => activeObserver.observe(slot));
  }

  document.addEventListener("keydown", event => {
    if (event.target === pageNumber) return;

    if (event.key === "ArrowLeft" && currentPage > 1) {
      goToPage(currentPage - 1);
    }

    if (event.key === "ArrowRight" && currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  });

  document.addEventListener("contextmenu", event => {
    event.preventDefault();
  });

  createPages();

  // Verify access before displaying the book.
  loadImage(1).then(() => {
    if (stopped) return;

    authenticated = true;

    observePages();
    observeActivePages();
    updateControls();

    goToPage(1);
  });

})();
</script>
<!-- M4NA AI Research Assistant -->
<script
  src="https://mechanicsfornewage.com/wp-content/plugins/rapls-ai-chatbot/assets/js/embed-loader.js"
  data-site="https://mechanicsfornewage.com"
  data-color="#526b35"
  data-position="right"
  async>
</script>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}
