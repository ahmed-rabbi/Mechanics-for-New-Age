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

header h1 { margin: 0 0 9px; font-size: 25px; }
header p { margin: 0; color: #e1e9d6; }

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

.book-title p { color: #65745a; margin: 0; }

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
  gap: 22px;
  padding: 15px;
}

#bookViewport.horizontal {
  overflow-x: auto;
  overflow-y: auto;
  scroll-snap-type: x mandatory;
}

#bookViewport.horizontal #bookPages {
  flex-direction: row;
  align-items: flex-start;
  width: max-content;
  min-height: 100%;
}

.book-page {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 180px;
  scroll-snap-align: start;
}

#bookViewport.horizontal .book-page {
  width: min(85vw, 850px);
  flex: 0 0 min(85vw, 850px);
}

.page-image {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 180px;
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
  max-height: 65vh;
}

.page-text {
  width: 100%;
  max-width: 850px;
  margin: 18px auto 10px;
  padding: 20px;
  background: #fff;
  border: 1px solid #dce4d3;
  border-radius: 9px;
  line-height: 1.75;
  overflow-wrap: anywhere;
}

.page-text h3 {
  color: #344b2c;
  font-size: 17px;
  margin: 0 0 12px;
}

.text-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
  width: 100%;
}

.text-column {
  min-width: 0;
  padding: 15px;
  background: #fbfcf9;
  border: 1px solid #dce4d3;
  border-radius: 8px;
}

.text-column h4 {
  color: #344b2c;
  margin: 0 0 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #dce4d3;
}

.english-text,
.translation-text {
  white-space: pre-wrap;
  line-height: 1.75;
  font-size: 15px;
  overflow-wrap: anywhere;
}

.translation-text {
  margin: 0;
  padding: 0;
  border: 0;
}

.translation-column[hidden] {
  display: none;
}

@media(max-width:600px) {
  .text-columns {
    grid-template-columns: 1fr;
  }
}

.translation-heading {
  color: #526b35;
  font-weight: bold;
  margin-bottom: 8px;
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

button:hover { background: #3e5428; }
button:disabled { opacity: .45; cursor: not-allowed; }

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

#languageDock {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 1000;
  background: #344b2c;
  color: white;
  padding: 10px 12px;
  border-radius: 10px;
  box-shadow: 0 3px 14px #0004;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
}

#languageSelect {
  max-width: 190px;
  padding: 8px;
  border-radius: 6px;
  border: 1px solid #bdc8b3;
  background: white;
  color: #263421;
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
  .page-text { padding: 14px; }
  #languageDock { right: 10px; bottom: 10px; }
}
</style>
</head>

<body>

<header>
  <h1>MECHANICS FOR NEW AGE (M4NA)</h1>
  <p>Digital Research Library</p>
</header>

<main class="container">
<section style="
  background:#fff;
  border:1px solid #dce4d3;
  border-radius:10px;
  padding:18px;
  margin-bottom:25px;
  text-align:center;
  box-shadow:0 3px 12px rgba(0,0,0,.06);
">
  <h2 style="color:#344b2c;margin:0 0 10px;">
    M4NA Research Publications
  </h2>

  <h3 style="margin:12px 0 8px;">Research Paper 001</h3>

  <p style="line-height:1.6;">
    INSTANTANEOUS VELOCITY: A CRITICAL EXAMINATION OF
    NEWTON’S LIMITING PROCESS AND THE PRIMACY OF
    ACTUAL PHYSICAL MEASUREMENT
  </p>

  <p>Shah Ahmed Fazley Rabbi, BAM, ndc</p>

  <a href="/research-paper-001" style="
    display:inline-block;
    background:#526b35;
    color:white;
    text-decoration:none;
    padding:12px 22px;
    border-radius:6px;
    font-weight:bold;
  ">Read Research Paper 001 →</a>
</section>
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

<div id="languageDock">
  <label for="languageSelect">Reading language</label>
  <select id="languageSelect">
    <option value="en">English</option>
    <option value="bn">বাংলা (Bengali)</option>
    <option value="ar">العربية (Arabic)</option>
    <option value="hi">हिन्दी (Hindi)</option>
    <option value="id">Indonesian</option>
    <option value="pt">Português</option>
    <option value="ru">Русский</option>
    <option value="es">Español</option>
    <option value="fr">Français</option>
    <option value="de">Deutsch</option>
  </select>
</div>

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
  const languageSelect = document.getElementById("languageSelect");

  let currentPage = 1;
  let horizontal = false;
  let authenticated = false;
  let stopped = false;
  let selectedLanguage = "en";

  const pageElements = [];
  const pageURLs = new Map();
  const loadingPages = new Set();
  const loadingTexts = new Set();
  const pageTexts = new Map();
  const translations = new Map();

  function updateControls() {
    pageNumber.value = currentPage;
    previous.disabled = currentPage <= 1;
    next.disabled = currentPage >= totalPages;
    pageInfo.textContent = "Page " + currentPage + " of " + totalPages;
  }

  function showMessage(message, signIn = false) {
    stopped = true;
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

  function createPages() {
    pagesContainer.innerHTML = "";

    for (let number = 1; number <= totalPages; number++) {
      const slot = document.createElement("div");
      slot.className = "book-page";
      slot.dataset.page = number;

      const imageArea = document.createElement("div");
      imageArea.className = "page-image";
      imageArea.textContent = "Loading page " + number + "...";

      const textArea = document.createElement("div");
      textArea.className = "page-text";

      const heading = document.createElement("h3");
      heading.textContent = "Page " + number + " — English text";

      const english = document.createElement("div");
      english.className = "english-text";
      english.textContent = "Loading English text...";

      const translation = document.createElement("div");
      translation.className = "translation-text";
      translation.hidden = true;

      const columns = document.createElement("div");
columns.className = "text-columns";

const englishColumn = document.createElement("div");
englishColumn.className = "text-column";

const englishHeading = document.createElement("h4");
englishHeading.textContent = "Original English";

englishColumn.appendChild(englishHeading);
englishColumn.appendChild(english);

const translationColumn = document.createElement("div");
translationColumn.className = "text-column translation-column";
translationColumn.hidden = true;

const translationHeading = document.createElement("h4");
translationHeading.textContent = "Translated Language";

translationColumn.appendChild(translationHeading);
translationColumn.appendChild(translation);

columns.appendChild(englishColumn);
columns.appendChild(translationColumn);

textArea.appendChild(heading);
textArea.appendChild(columns);

      slot.appendChild(imageArea);
      slot.appendChild(textArea);

      pagesContainer.appendChild(slot);
      pageElements.push(slot);
    }
  }

  function showTranslation(number) {
  const slot = pageElements[number - 1];
  if (!slot) return;

  const translationBox = slot.querySelector(".translation-text");
  const translationColumn = slot.querySelector(".translation-column");

  if (selectedLanguage === "en") {
    translationColumn.hidden = true;
    translationBox.textContent = "";
    return;
  }

    translationColumn.hidden = false;
  translationBox.hidden = false;

  const key = number + ":" + selectedLanguage;
  if (translations.has(key)) {
    translationBox.textContent = translations.get(key);
    return;
  }

  translationBox.textContent = "Preparing translation...";

  translatePage(number, selectedLanguage);
}

  async function translatePage(number, language) {
    const key = number + ":" + language;

    if (translations.has(key)) {
      showTranslation(number);
      return;
    }

    const original = pageTexts.get(number);
    if (!original) return;

    try {
      const chunks = original.match(/[\\s\\S]{1,3000}/g) || [];
      const translatedChunks = [];

      for (const chunk of chunks) {
        const url =
          "https://translate.googleapis.com/translate_a/single" +
          "?client=gtx&sl=en&tl=" + encodeURIComponent(language) +
          "&dt=t&q=" + encodeURIComponent(chunk);

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("Translation service unavailable.");
        }

        const data = await response.json();

        const translated = Array.isArray(data[0])
          ? data[0].map(item => item[0] || "").join("")
          : "";

        translatedChunks.push(translated);
      }

      const result = translatedChunks.join("");
      translations.set(key, result);

      if (selectedLanguage === language) {
        showTranslation(number);
      }

    } catch (error) {
      const slot = pageElements[number - 1];

      if (selectedLanguage === language && slot) {
        const box = slot.querySelector(".translation-text");
        box.hidden = false;
        box.textContent =
          "Translation is temporarily unavailable. Please try again.";
      }
    }
  }

  async function loadText(number) {
    if (
      !authenticated ||
      stopped ||
      loadingTexts.has(number) ||
      pageTexts.has(number)
    ) return;

    loadingTexts.add(number);

    const slot = pageElements[number - 1];
    const english = slot.querySelector(".english-text");

    try {
      const response = await fetch(
        "/api/library/text/" + number,
        {
          credentials: "same-origin",
          cache: "no-store"
        }
      );

      if (response.status === 401) {
        showMessage(
          "Your M4NA membership session has expired. Please sign in again.",
          true
        );
        return;
      }

      if (!response.ok) {
        english.textContent = "English text is temporarily unavailable.";
        return;
      }

      const data = await response.json();
      const text = data.text_en || "";

      pageTexts.set(number, text);

      english.textContent = text ||
        "No extracted English text is available for this page.";

      showTranslation(number);

    } catch (error) {
      english.textContent =
        "Unable to retrieve English text. Please try again.";
    } finally {
      loadingTexts.delete(number);
    }
  }

  async function loadImage(number) {
    if (!authenticated || stopped || loadingPages.has(number)) return;

    const slot = pageElements[number - 1];
    if (!slot || slot.querySelector("img")) return;

    loadingPages.add(number);

    try {
      const response = await fetch(
        "/api/library/page/" + number,
        {
          credentials: "same-origin",
          cache: "no-store"
        }
      );

      if (response.status === 401) {
        showMessage(
          "Access to this book requires an active M4NA member account.",
          true
        );
        return;
      }

      if (!response.ok) {
        slot.querySelector(".page-image").textContent =
          "Unable to load page " + number + ".";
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

      const imageArea = slot.querySelector(".page-image");
      imageArea.replaceChildren(image);

    } catch (error) {
      slot.querySelector(".page-image").textContent =
        "Connection error. Please try again.";
    } finally {
      loadingPages.delete(number);
    }
  }

  const loadObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting || stopped) return;

      const number = Number(entry.target.dataset.page);

      loadImage(number);
      loadText(number);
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

        entry.target.querySelector(".page-image").textContent =
          "Page " + number;
      }
    });
  }, {
    root: viewport,
    rootMargin: "300% 300%",
    threshold: 0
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

  function observePages() {
    pageElements.forEach(slot => {
      loadObserver.observe(slot);
      unloadObserver.observe(slot);
      activeObserver.observe(slot);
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
      block: horizontal ? "start" : "start",
      inline: horizontal ? "start" : "nearest"
    });

    loadImage(number);
    loadText(number);
  }

  function setLayout(useHorizontal) {
    horizontal = useHorizontal;

    viewport.classList.toggle("horizontal", horizontal);
    verticalButton.classList.toggle("active", !horizontal);
    horizontalButton.classList.toggle("active", horizontal);

    goToPage(currentPage);
  }

  languageSelect.addEventListener("change", () => {
    selectedLanguage = languageSelect.value;

    pageTexts.forEach((text, number) => {
      showTranslation(number);
    });
  });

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

  async function verifyAndStart() {
    createPages();

    try {
      const response = await fetch(
        "/api/library/page/1",
        {
          credentials: "same-origin",
          cache: "no-store"
        }
      );

      if (response.status === 401) {
        showMessage(
          "Access to this book requires an active M4NA member account.",
          true
        );
        pageInfo.textContent = "Please sign in to continue.";
        return;
      }

      if (!response.ok) {
        showMessage(
          "Unable to verify your M4NA membership. Please try again."
        );
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      authenticated = true;

      const firstSlot = pageElements[0];
      const image = document.createElement("img");

      image.alt = "M4NA book page 1";
      image.draggable = false;
      image.src = url;

      image.addEventListener("contextmenu", event => {
        event.preventDefault();
      });

      firstSlot.querySelector(".page-image").replaceChildren(image);
      pageURLs.set(1, url);

      observePages();
      updateControls();
      loadText(1);

      goToPage(1);

    } catch (error) {
      showMessage("Connection error. Please refresh and try again.");
      pageInfo.textContent = "Unable to connect to the library.";
    }
  }

  verifyAndStart();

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
