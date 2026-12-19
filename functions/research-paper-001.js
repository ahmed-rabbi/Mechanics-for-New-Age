export async function onRequestGet() {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>M4NA Research Paper 001</title>

<style>
*{box-sizing:border-box}

body{
  margin:0;
  background:#f2f4ed;
  color:#263421;
  font-family:Arial,sans-serif;
}

header{
  background:#344b2c;
  color:white;
  text-align:center;
  padding:25px 15px;
}

header h1{
  margin:0 0 8px;
  font-size:23px;
}

header p{margin:5px 0}

.container{
  max-width:1250px;
  margin:25px auto;
  padding:0 15px;
}

.paper-title{
  text-align:center;
  margin-bottom:20px;
}

.paper-title h2{
  color:#344b2c;
  line-height:1.5;
  font-size:23px;
}

.author{
  color:#777;
  margin:15px 0 25px;
}

.reader{
  background:white;
  border:1px solid #d9dfd1;
  border-radius:10px;
  padding:20px;
  box-shadow:0 2px 8px rgba(0,0,0,.05);
}

.page-heading{
  text-align:center;
  color:#526b35;
  font-weight:bold;
  margin-bottom:15px;
}

.two-pages{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:15px;
}

.reading-panel{
  min-width:0;
  min-height:420px;
  background:white;
  border:1px solid #dce4d3;
  border-radius:8px;
  overflow-wrap:anywhere;
}

.panel-heading{
  background:#e8eee0;
  color:#344b2c;
  font-weight:bold;
  padding:14px;
  text-align:center;
  border-bottom:1px solid #dce4d3;
}

.panel-content{
  padding:22px;
  line-height:1.85;
  font-size:16px;
  white-space:pre-wrap;
  overflow-wrap:anywhere;
}

.controls{
  display:flex;
  justify-content:center;
  align-items:center;
  gap:12px;
  flex-wrap:wrap;
  margin:20px 0;
}

button{
  background:#344b2c;
  color:white;
  border:0;
  border-radius:5px;
  padding:11px 20px;
  cursor:pointer;
  font-size:15px;
}

button:disabled{
  opacity:.4;
  cursor:not-allowed;
}

input{
  width:65px;
  padding:10px;
  border:1px solid #aaa;
  border-radius:5px;
  text-align:center;
}

input,select{font-size:14px}

.status{
  text-align:center;
  padding:12px;
  color:#6b6b6b;
}

.account-controls{
  display:flex;
  justify-content:center;
  gap:12px;
  flex-wrap:wrap;
  margin:20px 0;
}

.account-link{
  display:inline-block;
  padding:12px 22px;
  background:#9b8a42;
  color:white;
  text-decoration:none;
  border-radius:5px;
}

.logout-link{
  background:#344b2c;
}

#languageDock{
  position:fixed;
  right:16px;
  bottom:16px;
  z-index:1000;
  background:#344b2c;
  color:white;
  padding:12px;
  border-radius:10px;
  box-shadow:0 3px 14px #0004;
  display:flex;
  flex-direction:column;
  gap:7px;
  font-size:13px;
}

#languageSelect{
  max-width:190px;
  padding:9px;
  border-radius:6px;
  border:1px solid #bdc8b3;
  background:white;
  color:#263421;
}

footer{
  text-align:center;
  padding:25px 10px;
  color:#68715e;
  font-size:13px;
}

@media(max-width:700px){
  .container{padding:0 8px}
  .reader{padding:10px}
  .two-pages{grid-template-columns:1fr}
  .paper-title h2{font-size:19px}
  .panel-content{padding:15px;font-size:15px}
  #languageDock{right:8px;bottom:8px}
}

</style>
</head>

<body>

<header>
  <h1>MECHANICS FOR NEW AGE (M4NA)</h1>
  <p>Digital Scientific Research Reader</p>
  <p>Redefining the Foundations of Mechanics &amp; Cosmology</p>
</header>

<main class="container">

  <section class="paper-title">
    <h2 id="paperTitle">
      INSTANTANEOUS VELOCITY: A CRITICAL EXAMINATION OF
      NEWTON’S LIMITING PROCESS AND THE PRIMACY OF
      ACTUAL PHYSICAL MEASUREMENT
    </h2>

    <div class="author">
      Shah Ahmed Fazley Rabbi, BAM, ndc
    </div>
  </section>

  <section class="reader">

    <div id="status" class="status">
      Checking your M4NA membership...
    </div>

    <div class="page-heading" id="pageHeading">
      Digital Scientific Research Reader
    </div>

    <div class="two-pages">

      <section class="reading-panel">
        <div class="panel-heading">
          ORIGINAL — ENGLISH
        </div>

        <article class="panel-content" id="paperContent">
          Checking membership...
        </article>
      </section>

      <section class="reading-panel">
        <div class="panel-heading" id="translationHeading">
          TRANSLATED VERSION
        </div>

        <article class="panel-content" id="translatedContent">
          Preparing reader...
        </article>
      </section>

    </div>

    <div class="controls">

      <button id="previous" disabled>
        ← Previous
      </button>

      <span>
        Page
        <input id="pageNumber"
          type="number" min="1" max="23" value="1">
        of <strong id="totalPages">23</strong>
      </span>

      <button id="next" disabled>
        Next →
      </button>

    </div>

  </section>

  <div class="account-controls">

    <a class="account-link" id="loginLink"
       href="/login?return_to=%2Fresearch-paper-001">
       Sign in with M4NA Account
    </a>

    <a class="account-link logout-link" id="logoutLink"
       href="/auth/logout">
       Sign Out
    </a>

  </div>

</main>

<div id="languageDock">

  <label for="languageSelect">
    Reading language
  </label>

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
  Mechanics for New Age — A Global Platform for Scientific Discovery.
</footer>

<script>
(function(){

  const TOTAL_PAGES = 23;

  let currentPage = 1;
  let authenticated = false;
  let selectedLanguage = "en";
  let requestNumber = 0;

  const content =
    document.getElementById("paperContent");

  const translatedContent =
    document.getElementById("translatedContent");

  const status =
    document.getElementById("status");

  const pageHeading =
    document.getElementById("pageHeading");

  const pageInput =
    document.getElementById("pageNumber");

  const previous =
    document.getElementById("previous");

  const next =
    document.getElementById("next");

  const loginLink =
    document.getElementById("loginLink");

  const logoutLink =
    document.getElementById("logoutLink");

  const languageSelect =
    document.getElementById("languageSelect");

  const translationHeading =
    document.getElementById("translationHeading");

  document.getElementById("totalPages").textContent =
    TOTAL_PAGES;

  const pageTexts = new Map();
  const translations = new Map();

  const languageNames = {
    en:"English",
    bn:"বাংলা (Bengali)",
    ar:"العربية (Arabic)",
    hi:"हिन्दी (Hindi)",
    id:"Indonesian",
    pt:"Português",
    ru:"Русский",
    es:"Español",
    fr:"Français",
    de:"Deutsch"
  };

  loginLink.style.display = "none";
  logoutLink.style.display = "none";

  function updateControls(){

    pageInput.value = currentPage;

    previous.disabled = currentPage <= 1;
    next.disabled = currentPage >= TOTAL_PAGES;

    pageHeading.textContent =
      "Page " + currentPage + " of " + TOTAL_PAGES;

  }

  function showLogin(message){

    authenticated = false;

    content.textContent = message;
    translatedContent.textContent = "";

    status.textContent =
      "Your M4NA membership could not be verified.";

    loginLink.style.display = "inline-block";
    logoutLink.style.display = "none";

    previous.disabled = true;
    next.disabled = true;

  }

  async function translateText(
    text,
    language,
    page,
    requestId
  ){

    if(!text) return "";

    const key = page + ":" + language;

    if(translations.has(key)){
      return translations.get(key);
    }

    const chunks = text.match(/[\\s\\S]{1,3000}/g) || [];
    const results = [];

    for(const chunk of chunks){

      const url =
        "https://translate.googleapis.com/translate_a/single" +
        "?client=gtx&sl=en&tl=" +
        encodeURIComponent(language) +
        "&dt=t&q=" +
        encodeURIComponent(chunk);

      const response = await fetch(url);

      if(!response.ok){
        throw new Error("Translation service unavailable.");
      }

      const data = await response.json();

      results.push(
        Array.isArray(data[0])
          ? data[0].map(item => item[0] || "").join("")
          : ""
      );

    }

    const result = results.join("");

    if(requestId === requestNumber){
      translations.set(key, result);
    }

    return result;

  }

  async function displayTranslation(
    text,
    page,
    requestId
  ){

    translationHeading.textContent =
      selectedLanguage === "en"
        ? "ENGLISH"
        : languageNames[selectedLanguage];

    if(selectedLanguage === "en"){

      translatedContent.textContent =
        text || "No English text is available.";

      return;

    }

    translatedContent.textContent =
      "Preparing translation...";

    try{

      const result = await translateText(
        text,
        selectedLanguage,
        page,
        requestId
      );

      if(requestId !== requestNumber) return;

      translatedContent.textContent =
        result || "No translation is available.";

    }catch(error){

      if(requestId !== requestNumber) return;

      translatedContent.textContent =
        "Translation is temporarily unavailable. Please try again.";

    }

  }

  async function loadPage(page){

    page = Number(page);

    if(
      !Number.isInteger(page) ||
      page < 1 ||
      page > TOTAL_PAGES
    ){

      status.textContent =
        "Enter a page number between 1 and 23.";

      return;

    }

    if(!authenticated) return;

    const requestId = ++requestNumber;

    currentPage = page;

    updateControls();

    content.textContent = "Loading English text...";
    translatedContent.textContent = "Preparing translation...";

    status.textContent = "Loading research paper...";

    try{

      let text;

      if(pageTexts.has(page)){

        text = pageTexts.get(page);

      }else{

        const response = await fetch(
          "/api/research-paper/page/" + page,
          {
            method:"GET",
            credentials:"same-origin",
            cache:"no-store",
            headers:{
              "Accept":"application/json"
            }
          }
        );

        const data = await response.json();

        if(response.status === 401 || response.status === 403){

          showLogin(
            "Please sign in with your M4NA account."
          );

          return;

        }

        if(!response.ok){

          throw new Error(
            data.error || "Unable to load this page."
          );

        }

        if(data.html === undefined){

          throw new Error(
            "Research paper content was not returned."
          );

        }

        if(data.title){
          document.getElementById("paperTitle").textContent =
            data.title;
        }

        content.innerHTML = data.html;

        // Extract readable text for translation.
        const temporary = document.createElement("div");
        temporary.innerHTML = data.html;

        text = temporary.innerText ||
               temporary.textContent || "";

        pageTexts.set(page, {
          html:data.html,
          text:text
        });

      }

      if(requestId !== requestNumber) return;

      const pageData =
        typeof text === "object"
          ? text
          : {html:"",text:text};

      if(pageData.html){
        content.innerHTML = pageData.html;
      }else{
        content.textContent = pageData.text;
      }

      await displayTranslation(
        pageData.text,
        page,
        requestId
      );

      if(requestId !== requestNumber) return;

      status.textContent = "M4NA member access verified.";

      previous.disabled = page <= 1;
      next.disabled = page >= TOTAL_PAGES;

      window.scrollTo({
        top:0,
        behavior:"smooth"
      });

    }catch(error){

      if(requestId !== requestNumber) return;

      status.textContent =
        error.message || "Unable to load the paper.";

      previous.disabled = true;
      next.disabled = true;

    }

  }

  previous.addEventListener("click",function(){

    if(currentPage > 1){
      loadPage(currentPage - 1);
    }

  });

  next.addEventListener("click",function(){

    if(currentPage < TOTAL_PAGES){
      loadPage(currentPage + 1);
    }

  });

  pageInput.addEventListener("change",function(){
    loadPage(pageInput.value);
  });

  document.addEventListener("keydown",function(event){

    if(event.target.tagName === "INPUT") return;

    if(event.key === "ArrowLeft" && currentPage > 1){
      loadPage(currentPage - 1);
    }

    if(event.key === "ArrowRight" && currentPage < TOTAL_PAGES){
      loadPage(currentPage + 1);
    }

  });

  languageSelect.addEventListener("change",function(){

    selectedLanguage = languageSelect.value;

    if(!authenticated) return;

    const pageData = pageTexts.get(currentPage);

    if(pageData){

      const text =
        typeof pageData === "object"
          ? pageData.text
          : pageData;

      const requestId = ++requestNumber;

      displayTranslation(
        text,
        currentPage,
        requestId
      );

    }

  });

  async function verifyAndStart(){

    try{

      const response = await fetch(
        "/api/research-paper/page/1",
        {
          credentials:"same-origin",
          cache:"no-store",
          headers:{
            "Accept":"application/json"
          }
        }
      );

      if(response.status === 401 || response.status === 403){

        showLogin(
          "Access to this research paper requires an active M4NA member account."
        );

        return;

      }

      if(!response.ok){

        throw new Error(
          "Unable to verify your M4NA membership."
        );

      }

      const data = await response.json();

      if(data.html === undefined){
        throw new Error("Research paper content was not returned.");
      }

      authenticated = true;

      loginLink.style.display = "none";
      logoutLink.style.display = "inline-block";

      pageTexts.set(1,{
        html:data.html,
        text:(function(){
          const temporary = document.createElement("div");
          temporary.innerHTML = data.html;
          return temporary.innerText || temporary.textContent || "";
        })()
      });

      await loadPage(1);

    }catch(error){

      status.textContent =
        error.message || "Unable to connect to the research reader.";

      loginLink.style.display = "none";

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
