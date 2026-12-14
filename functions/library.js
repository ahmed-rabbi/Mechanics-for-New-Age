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
  min-width: 0;
  overflow-y: auto;
  padding: 24px;
  background: #fff;
  border: 1px solid #dce4d3;
  border-radius: 10px;
  box-shadow: 0 3px 12px rgba(0,0,0,.06);
}

.reading-page h3 {
  margin: 0 0 18px;
  padding-bottom: 12px;
  color: #344b2c;
  font-size: 18px;
  border-bottom: 1px solid #dce4d3;
}

.page-content {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: 16px;
  line-height: 1.85;
}

.controls {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin: 18px auto 0;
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
  font-size: 14px;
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

@media(max-width:700px) {
  body {
    padding: 8px;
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
    font-size: 14px;
    line-height: 1.7;
  }

  button {
    padding: 10px 12px;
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

  <div class="pages">

    <section class="reading-page">
      <h3>Original English</h3>
      <div id="englishText" class="page-content">
        Verifying your M4NA membership...
      </div>
    </section>

    <section class="reading-page">
      <h3 id="translationHeading">বাংলা — Translated Text</h3>
      <div id="translatedText" class="page-content">
        Preparing translated text...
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
        max="365"
        value="1">
      of 365
    </label>

    <button id="go">Go</button>
    <button id="next" disabled>Next →</button>
  </div>

  <div class="page-info" id="pageInfo">
    Loading book...
  </div>

</main>

<div id="languageDock">
  <label for="languageSelect">Reading language</label>

  <select id="languageSelect">
    <option value="bn" selected>বাংলা (Bengali)</option>
    <option value="en">English</option>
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

  const englishText = document.getElementById("englishText");
  const translatedText = document.getElementById("translatedText");
  const translationHeading = document.getElementById("translationHeading");

  const pageNumber = document.getElementById("pageNumber");
  const pageInfo = document.getElementById("pageInfo");

  const previous = document.getElementById("previous");
  const next = document.getElementById("next");
  const go = document.getElementById("go");

  const languageSelect = document.getElementById("languageSelect");

  let currentPage = 1;
  let selectedLanguage = "bn";
  let authenticated = false;
  let stopped = false;
  let requestNumber = 0;

  const pageTexts = new Map();
  const translations = new Map();

  function updateControls() {
    pageNumber.value = currentPage;
    previous.disabled = currentPage <= 1;
    next.disabled = currentPage >= totalPages;

    pageInfo.textContent =
      "Page " + currentPage + " of " + totalPages;
  }

  function showMessage(message, signIn) {
    stopped = true;

    englishText.textContent = message;
    translatedText.textContent = "";

    if (signIn) {
      const link = document.createElement("a");
      link.href = "/login";
      link.textContent = "Sign in to your M4NA account";

      englishText.appendChild(document.createElement("br"));
      englishText.appendChild(link);
    }

    pageInfo.textContent = "Library access unavailable.";
  }

  async function translateText(text, language) {
    const chunks = text.match(/[\\s\\S]{1,2500}/g) || [];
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
        throw new Error("Translation service unavailable.");
      }

      const data = await response.json();

      const translated = Array.isArray(data[0])
        ? data[0].map(item => item[0] || "").join("")
        : "";

      translatedChunks.push(translated);
    }

    return translatedChunks.join("");
  }

  async function showTranslation(text, page, language, requestId) {
    if (!text) {
      translatedText.textContent =
        "No extracted English text is available for this page.";
      return;
    }

    if (language === "en") {
      translationHeading.textContent = "English";
      translatedText.textContent = text;
      return;
    }

    const key = page + ":" + language;

    if (translations.has(key)) {
      if (requestId === requestNumber) {
        translatedText.textContent = translations.get(key);
      }
      return;
    }

    translatedText.textContent = "Preparing translation...";

    try {
      const result = await translateText(text, language);

      translations.set(key, result);

      if (
        requestId === requestNumber &&
        currentPage === page &&
        selectedLanguage === language
      ) {
        translatedText.textContent = result;
      }

    } catch (error) {
      if (requestId === requestNumber) {
        translatedText.textContent =
          "Translation is temporarily unavailable. Please try again.";
      }
    }
  }

  async function loadPage(number) {
    if (!authenticated || stopped) return;

    const requestId = ++requestNumber;

    currentPage = number;
    updateControls();

    englishText.textContent = "Loading English text...";
    translatedText.textContent = "Preparing translated text...";

    try {
      let text = pageTexts.get(number);

      if (text === undefined) {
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
          throw new Error("Unable to retrieve this page.");
        }

        const data = await response.json();
        text = data.text_en || "";

        pageTexts.set(number, text);
      }

      if (requestId !== requestNumber) return;

      if (!text) {
        englishText.textContent =
          "No extracted English text is available for this page.";

        translatedText.textContent =
          "No translated text is available for this page.";

        return;
      }

      englishText.textContent = text;

      await showTranslation(
        text,
        number,
        selectedLanguage,
        requestId
      );

    } catch (error) {
      if (requestId === requestNumber) {
        englishText.textContent =
          "Unable to retrieve English text. Please try again.";

        translatedText.textContent =
          "Translation is currently unavailable.";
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

  languageSelect.addEventListener("change", () => {
    selectedLanguage = languageSelect.value;

    const languageNames = {
      en: "English",
      bn: "বাংলা — Bengali",
      ar: "العربية — Arabic",
      hi: "हिन्दी — Hindi",
      id: "Indonesian",
      pt: "Português",
      ru: "Русский",
      es: "Español",
      fr: "Français",
      de: "Deutsch"
    };

    translationHeading.textContent =
      languageNames[selectedLanguage] || "Translated Text";

    if (authenticated) {
      loadPage(currentPage);
    }
  });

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

  document.addEventListener("keydown", event => {
    if (event.target === pageNumber) return;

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
        return;
      }

      if (!response.ok) {
        showMessage(
          "Unable to verify your M4NA membership. Please try again.",
          false
        );
        return;
      }

      const data = await response.json();

      authenticated = true;

      if (data.text_en !== undefined) {
        pageTexts.set(1, data.text_en || "");
      }

      loadPage(1);

    } catch (error) {
      showMessage(
        "Connection error. Please refresh and try again.",
        false
      );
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
