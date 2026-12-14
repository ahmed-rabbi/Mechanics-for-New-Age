export async function onRequestGet() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>M4NA Classical Mechanics Reader</title>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 16px;
  background: #f2f4ed;
  color: #263421;
  font-family: Arial, sans-serif;
}

.reader {
  max-width: 1400px;
  margin: 0 auto;
}

.pages {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  height: calc(100vh - 115px);
  min-height: 350px;
}

.reading-page {
  background: white;
  border: 1px solid #dce4d3;
  border-radius: 10px;
  padding: 24px;
  overflow-y: auto;
  line-height: 1.8;
  overflow-wrap: anywhere;
}

.reading-page h3 {
  margin-top: 0;
  padding-bottom: 12px;
  border-bottom: 2px solid #dce4d3;
  color: #344b2c;
  font-size: 19px;
}

.page-content {
  white-space: pre-wrap;
  font-size: 15px;
  line-height: 1.85;
}

.controls {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 16px;
}

button {
  border: 0;
  border-radius: 6px;
  padding: 11px 18px;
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
  padding: 10px;
  border: 1px solid #bdc8b3;
  border-radius: 6px;
  text-align: center;
  font-size: 15px;
}

.page-info {
  text-align: center;
  margin-top: 12px;
  color: #53634a;
}

.translation-heading {
  color: #526b35;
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

.message {
  text-align: center;
  padding: 35px 15px;
  line-height: 1.7;
}

.message a {
  color: #526b35;
  font-weight: bold;
}

@media(max-width:650px) {
  body {
    padding: 10px;
  }

  .pages {
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    height: calc(100vh - 125px);
  }

  .reading-page {
    padding: 12px;
  }

  .reading-page h3 {
    font-size: 15px;
  }

  .page-content {
    font-size: 13px;
  }

  .controls {
    gap: 7px;
  }

  button {
    padding: 10px;
    font-size: 13px;
  }

  #languageDock {
    right: 10px;
    bottom: 10px;
  }
}
</style>
</head>

<body>

<main class="reader">

  <section class="pages">

    <article class="reading-page">
      <h3>Original English</h3>
      <div id="englishText" class="page-content">
        Verifying your M4NA membership...
      </div>
    </article>

    <article class="reading-page">
      <h3 id="translationHeading" class="translation-heading">
        বাংলা — Translated Text
      </h3>
      <div id="translatedText" class="page-content">
        Preparing translation...
      </div>
    </article>

  </section>

  <div class="controls">

    <button id="previous" disabled>
      ← Previous
    </button>

    <label>
      Page
      <input
        class="page-input"
        id="pageNumber"
        type="number"
        min="1"
        max="365"
        value="1">
      of 365
    </label>

    <button id="go">Go</button>

    <button id="next" disabled>
      Next →
    </button>

  </div>

  <div class="page-info" id="pageInfo">
    Loading library...
  </div>

</main>

<div id="languageDock">

  <label for="languageSelect">
    Reading language
  </label>

  <select id="languageSelect">
    <option value="en">English</option>
    <option value="bn" selected>বাংলা (Bengali)</option>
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

<script>
(() => {

  const totalPages = 365;

  const englishText =
    document.getElementById("englishText");

  const translatedText =
    document.getElementById("translatedText");

  const translationHeading =
    document.getElementById("translationHeading");

  const pageNumber =
    document.getElementById("pageNumber");

  const pageInfo =
    document.getElementById("pageInfo");

  const previous =
    document.getElementById("previous");

  const next =
    document.getElementById("next");

  const go =
    document.getElementById("go");

  const languageSelect =
    document.getElementById("languageSelect");

  let currentPage = 1;
  let selectedLanguage = "bn";
  let authenticated = false;
  let requestNumber = 0;

  const pageTexts = new Map();
  const translations = new Map();

  const languageNames = {
    en: "English",
    bn: "বাংলা",
    ar: "العربية",
    hi: "हिन्दी",
    id: "Indonesian",
    pt: "Português",
    ru: "Русский",
    es: "Español",
    fr: "Français",
    de: "Deutsch"
  };

  function updateControls() {

    pageNumber.value = currentPage;

    previous.disabled = currentPage <= 1;
    next.disabled = currentPage >= totalPages;

    pageInfo.textContent =
      "Page " + currentPage + " of " + totalPages;

  }

  function showMessage(message, signIn = false) {

    englishText.textContent = message;
    translatedText.textContent = "";

    if (signIn) {

      const link = document.createElement("a");

      link.href = "/login";
      link.textContent =
        "Sign in to your M4NA account";

      translatedText.appendChild(link);

    }

  }

  async function translatePage(number, language) {

    const key = number + ":" + language;

    if (language === "en") {

      translationHeading.textContent =
        "English — Original Text";

      translatedText.textContent =
        pageTexts.get(number) || "";

      return;

    }

    translationHeading.textContent =
      languageNames[language] + " — Translated Text";

    if (translations.has(key)) {

      translatedText.textContent =
        translations.get(key);

      return;

    }

    const original = pageTexts.get(number);

    if (!original) {

      translatedText.textContent =
        "No English text is available to translate.";

      return;

    }

    translatedText.textContent =
      "Preparing translation...";

    const thisRequest = requestNumber;

    try {

      const chunks =
        original.match(/[\\s\\S]{1,2500}/g) || [];

      const translatedChunks = [];

      for (const chunk of chunks) {

        const url =
          "https://translate.googleapis.com/translate_a/single" +
          "?client=gtx&sl=en&tl=" +
          encodeURIComponent(language) +
          "&dt=t&q=" +
          encodeURIComponent(chunk);

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("Translation unavailable");
        }

        const data = await response.json();

        const translated =
          Array.isArray(data[0])
            ? data[0].map(item => item[0] || "").join("")
            : "";

        translatedChunks.push(translated);

      }

      const result = translatedChunks.join("");

      translations.set(key, result);

      if (
        thisRequest === requestNumber &&
        currentPage === number &&
        selectedLanguage === language
      ) {

        translatedText.textContent = result;

      }

    } catch (error) {

      if (
        thisRequest === requestNumber &&
        currentPage === number
      ) {

        translatedText.textContent =
          "Translation is temporarily unavailable. Please try again.";

      }

    }

  }

  async function loadPage(number) {

    if (!authenticated) return;

    requestNumber++;

    const thisRequest = requestNumber;

    currentPage = number;

    updateControls();

    englishText.textContent =
      "Loading English text...";

    translatedText.textContent =
      "Preparing translation...";

    if (pageTexts.has(number)) {

      englishText.textContent =
        pageTexts.get(number) ||
        "No extracted English text is available for this page.";

      await translatePage(number, selectedLanguage);

      return;

    }

    try {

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

        throw new Error("Unable to retrieve page text");

      }

      const data = await response.json();

      const text = data.text_en || "";

      pageTexts.set(number, text);

      if (thisRequest !== requestNumber) return;

      englishText.textContent =
        text ||
        "No extracted English text is available for this page.";

      await translatePage(number, selectedLanguage);

    } catch (error) {

      if (thisRequest === requestNumber) {

        englishText.textContent =
          "Unable to retrieve English text. Please try again.";

        translatedText.textContent =
          "Translation is unavailable.";

      }

    }

  }

  function goToPage(number) {

    if (
      !Number.isInteger(number) ||
      number < 1 ||
      number > totalPages
    ) {

      pageInfo.textContent =
        "Enter a page number between 1 and 365.";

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

    if (authenticated) {
      loadPage(currentPage);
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

  async function verifyMembership() {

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
          "Access to this library requires an active M4NA member account.",
          true
        );

        pageInfo.textContent =
          "Please sign in to continue.";

        return;

      }

      if (!response.ok) {

        showMessage(
          "Unable to verify your M4NA membership. Please try again."
        );

        return;

      }

      const data = await response.json();

      authenticated = true;

      pageTexts.set(1, data.text_en || "");

      loadPage(1);

    } catch (error) {

      showMessage(
        "Connection error. Please refresh and try again."
      );

      pageInfo.textContent =
        "Unable to connect to the library.";

    }

  }

  verifyMembership();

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
