export async function onRequestGet() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>M4NA Digital Research Library</title>

<style>
* {
  box-sizing: border-box;
}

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
  max-width: 1450px;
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
  padding: 18px;
  box-shadow: 0 3px 16px rgba(0,0,0,.09);
}

.page-heading {
  text-align: center;
  font-weight: bold;
  color: #526b35;
  margin-bottom: 14px;
  font-size: 17px;
}

.two-pages {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  align-items: stretch;
}

.reading-panel {
  min-width: 0;
  min-height: 65vh;
  background: #fff;
  border: 1px solid #dce4d3;
  border-radius: 9px;
  overflow-wrap: anywhere;

  /* Discourage text selection */
  -webkit-user-select: none;
  user-select: none;
}

.panel-heading {
  background: #e8eee0;
  color: #344b2c;
  font-weight: bold;
  padding: 14px;
  border-bottom: 1px solid #dce4d3;
  text-align: center;
}

.panel-content {
  padding: 22px;
  white-space: pre-wrap;
  line-height: 1.85;
  font-size: 16px;
  overflow-wrap: anywhere;

  -webkit-user-select: none;
  user-select: none;
}

.panel-content img {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  margin: 0 auto;
  object-fit: contain;

  -webkit-user-select: none;
  user-select: none;
  -webkit-user-drag: none;
  pointer-events: none;
}

.controls {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 20px;
}

button {
  border: 0;
  border-radius: 6px;
  padding: 12px 19px;
  background: #526b35;
  color: white;
  font-size: 15px;
  cursor: pointer;
  transition: background .2s ease;
}

button:hover {
  background: #3e5428;
}

button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

.logout-button {
  background: #9b8a42;
  text-decoration: none;
  border-radius: 6px;
  padding: 12px 19px;
  color: white;
  font-size: 15px;
  font-weight: bold;
  display: inline-block;
}

.logout-button:hover {
  background: #796a30;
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
  line-height: 1.7;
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

@media(max-width:700px) {
  .container {
    padding: 0 8px;
  }

  .reader {
    padding: 9px;
  }

  .two-pages {
    gap: 8px;
  }

  .panel-heading {
    padding: 10px 5px;
    font-size: 13px;
  }

  .panel-content {
    padding: 12px 9px;
    font-size: 13px;
    line-height: 1.7;
  }

  .reading-panel {
    min-height: 65vh;
  }

  .book-title h2 {
    font-size: 19px;
  }

  header h1 {
    font-size: 21px;
  }

  button,
  .logout-button {
    padding: 10px 13px;
  }

  #languageDock {
    right: 8px;
    bottom: 8px;
  }
}

@media print {
  html,
  body {
    display: none !important;
    visibility: hidden !important;
  }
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
  <h2>Theories &amp; Elaborations of M4NA Classical Mechanics</h2>
  <p>Shah Ahmed Fazley Rabbi, BAM, ndc</p>
</section>

<section class="reader">

  <div class="page-heading" id="pageHeading">
    Verifying your M4NA membership...
  </div>

  <div class="two-pages">

    <section class="reading-panel">
      <div class="panel-heading">
        Original English
      </div>
      <div class="panel-content" id="englishText">
        Verifying membership...
      </div>
    </section>

    <section class="reading-panel">
      <div class="panel-heading" id="translationHeading">
        Translated Text
      </div>
      <div class="panel-content" id="translatedText">
        Preparing reader...
      </div>
    </section>

  </div>

  <div class="controls">

    <button id="previous" disabled>← Previous</button>

    <label>
      Page
      <input
        class="page-input"
        id="pageNumber"
        type="number"
        min="1"
        max="363"
        value="1">
      of 363
    </label>

    <button id="go">Go</button>

    <button id="next" disabled>Next →</button>

    <a
      class="logout-button"
      id="logoutButton"
      href="/auth/logout">
      Sign Out
    </a>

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
  const totalPages = 363;

  const imagePages = {
    1: {
      heading: "Front Cover Photograph",
      alt: "M4NA Classical Mechanics front cover"
    },
    2: {
      heading: "Copyright Page Photograph",
      alt: "M4NA copyright registration certificate"
    },
    363: {
      heading: "Back Cover Photograph",
      alt: "M4NA Classical Mechanics back cover"
    }
  };

  const englishText = document.getElementById("englishText");
  const translatedText = document.getElementById("translatedText");
  const pageHeading = document.getElementById("pageHeading");
  const translationHeading = document.getElementById("translationHeading");
  const pageNumber = document.getElementById("pageNumber");
  const pageInfo = document.getElementById("pageInfo");

  const previous = document.getElementById("previous");
  const next = document.getElementById("next");
  const go = document.getElementById("go");
  const languageSelect = document.getElementById("languageSelect");

  let currentPage = 1;
  let selectedLanguage = "en";
  let authenticated = false;
  let requestNumber = 0;

  const pageTexts = new Map();
  const translations = new Map();

  const languageNames = {
    en: "English",
    bn: "বাংলা (Bengali)",
    ar: "العربية (Arabic)",
    hi: "हिन्दी (Hindi)",
    id: "Indonesian",
    pt: "Português",
    ru: "Русский",
    es: "Español",
    fr: "Français",
    de: "Deutsch"
  };

  // Discourage browser print and save shortcuts.
  document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (
      (event.ctrlKey || event.metaKey) &&
      (key === "p" || key === "s")
    ) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
  }, true);

  // Prevent the browser context menu inside reading panels.
  document.addEventListener("contextmenu", event => {
    if (event.target.closest(".reading-panel")) {
      event.preventDefault();
    }
  });

  // Prevent dragging text or images from reading panels.
  document.addEventListener("dragstart", event => {
    if (event.target.closest(".reading-panel")) {
      event.preventDefault();
    }
  });

  function isImagePage(number) {
    return Object.prototype.hasOwnProperty.call(
      imagePages,
      number
    );
  }

  function updateControls() {
    pageNumber.value = currentPage;
    previous.disabled = currentPage <= 1;
    next.disabled = currentPage >= totalPages;

    pageHeading.textContent =
      "Page " + currentPage + " of " + totalPages;

    pageInfo.textContent =
      "Currently reading page " + currentPage +
      " of " + totalPages;
  }

  function showMessage(message, signIn = false) {
    englishText.textContent = message;
    translatedText.replaceChildren();

    translationHeading.textContent = "Translated Text";

    if (signIn) {
      const link = document.createElement("a");

      link.href = "/login?return_to=%2Flibrary";
      link.textContent = "Sign in to your M4NA account";

      translatedText.appendChild(link);
    }
  }

  function showBookImage(number, requestId) {
    const imageUrl = "/api/library/page/" + number;
    const imageDetails = imagePages[number];

    englishText.replaceChildren();
    translatedText.replaceChildren();

    translationHeading.textContent = imageDetails.heading;

    const leftImage = document.createElement("img");
    leftImage.src = imageUrl;
    leftImage.alt = imageDetails.alt;
    leftImage.draggable = false;

    const rightImage = document.createElement("img");
    rightImage.src = imageUrl;
    rightImage.alt = imageDetails.alt;
    rightImage.draggable = false;

    leftImage.addEventListener("error", () => {
      if (requestId !== requestNumber) return;

      englishText.textContent =
        "The photograph could not be loaded. Please try again.";
    });

    rightImage.addEventListener("error", () => {
      if (requestId !== requestNumber) return;

      translatedText.textContent =
        "The photograph could not be loaded. Please try again.";
    });

    englishText.appendChild(leftImage);
    translatedText.appendChild(rightImage);
  }

  async function translateText(text, language, page, requestId) {
    if (!text) {
      return "No English text is available to translate.";
    }

    const key = page + ":" + language;

    if (translations.has(key)) {
      return translations.get(key);
    }

    const chunks = text.match(/[\\s\\S]{1,3000}/g) || [];
    const results = [];

    for (const chunk of chunks) {
      const url =
        "https://translate.googleapis.com/translate_a/single" +
        "?client=gtx&sl=en&tl=" +
        encodeURIComponent(language) +
        "&dt=t&q=" +
        encodeURIComponent(chunk);

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Translation service unavailable.");
      }

      const data = await response.json();

      const translated = Array.isArray(data[0])
        ? data[0].map(item => item[0] || "").join("")
        : "";

      results.push(translated);
    }

    const result = results.join("");

    if (requestId === requestNumber) {
      translations.set(key, result);
    }

    return result;
  }

  async function displayTranslation(text, page, requestId) {
    translationHeading.textContent =
      selectedLanguage === "en"
        ? "English"
        : languageNames[selectedLanguage];

    if (selectedLanguage === "en") {
      translatedText.textContent = text ||
        "No extracted English text is available for this page.";
      return;
    }

    translatedText.textContent = "Preparing translation...";

    try {
      const result = await translateText(
        text,
        selectedLanguage,
        page,
        requestId
      );

      if (requestId !== requestNumber) return;

      translatedText.textContent = result;

    } catch (error) {
      if (requestId !== requestNumber) return;

      translatedText.textContent =
        "Translation is temporarily unavailable. Please try again.";
    }
  }

  async function loadPage(number) {
    if (!authenticated) return;

    const requestId = ++requestNumber;

    currentPage = number;
    updateControls();

    if (isImagePage(number)) {
      showBookImage(number, requestId);
      return;
    }

    translationHeading.textContent = "Translated Text";

    englishText.textContent = "Loading English text...";
    translatedText.textContent = "Preparing translation...";

    try {
      let text;

      if (pageTexts.has(number)) {
        text = pageTexts.get(number);
      } else {
        const response = await fetch(
          "/api/library/text/" + number,
          {
            credentials: "same-origin",
            cache: "no-store"
          }
        );

        if (response.status === 401) {
          authenticated = false;

          showMessage(
            "Your M4NA membership session has expired. Please sign in again.",
            true
          );

          return;
        }

        if (!response.ok) {
          throw new Error("Unable to retrieve book page.");
        }

        const data = await response.json();

        text = data.text_en || "";

        pageTexts.set(number, text);
      }

      if (requestId !== requestNumber) return;

      englishText.textContent = text ||
        "No extracted English text is available for this page.";

      await displayTranslation(text, number, requestId);

    } catch (error) {
      if (requestId !== requestNumber) return;

      englishText.textContent =
        "Unable to retrieve this page. Please try again.";

      translatedText.textContent =
        "Translation is unavailable.";
    }
  }

  function goToPage(number) {
    if (
      !Number.isInteger(number) ||
      number < 1 ||
      number > totalPages
    ) {
      pageInfo.textContent =
        "Enter a page number between 1 and 363.";
      return;
    }

    loadPage(number);
  }

  previous.addEventListener("click", () => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  });

  next.addEventListener("click", () => {
    if (currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  });

  go.addEventListener("click", () => {
    goToPage(Number(pageNumber.value));
  });

  pageNumber.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      goToPage(Number(pageNumber.value));
    }
  });

  languageSelect.addEventListener("change", () => {
    selectedLanguage = languageSelect.value;

    if (!authenticated) return;

    if (isImagePage(currentPage)) {
      translationHeading.textContent =
        imagePages[currentPage].heading;
      return;
    }

    if (pageTexts.has(currentPage)) {
      const requestId = ++requestNumber;

      displayTranslation(
        pageTexts.get(currentPage),
        currentPage,
        requestId
      );
    }
  });

  document.addEventListener("keydown", event => {
    if (
      event.target === pageNumber ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return;
    }

    if (event.key === "ArrowLeft" && currentPage > 1) {
      goToPage(currentPage - 1);
    }

    if (event.key === "ArrowRight" && currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  });

  async function verifyAndStart() {
    try {
      const response = await fetch(
        "/api/library/text/1",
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

        pageHeading.textContent = "Membership required";
        pageInfo.textContent = "Please sign in to continue.";

        document.getElementById("logoutButton").style.display = "none";
        return;
      }

      if (!response.ok) {
        showMessage(
          "Unable to verify your M4NA membership. Please try again."
        );

        pageInfo.textContent =
          "Library service temporarily unavailable.";

        document.getElementById("logoutButton").style.display = "none";
        return;
      }

      const data = await response.json();

      authenticated = true;
      pageTexts.set(1, data.text_en || "");

      await loadPage(1);

    } catch (error) {
      showMessage(
        "Connection error. Please refresh and try again."
      );

      pageInfo.textContent =
        "Unable to connect to the library.";

      document.getElementById("logoutButton").style.display = "none";
    }
  }

  verifyAndStart();

})();
</script>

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
