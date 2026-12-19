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
header p{
  margin:5px 0;
}
.container{
  max-width:1050px;
  margin:25px auto;
  padding:0 15px;
}
.paper{
  background:white;
  border:1px solid #d9dfd1;
  border-radius:10px;
  padding:30px;
  min-height:420px;
  box-shadow:0 2px 8px rgba(0,0,0,.05);
}
.paper h2{
  color:#344b2c;
  line-height:1.5;
  font-size:23px;
}
.author{
  color:#777;
  margin:15px 0 25px;
}
#paperContent{
  line-height:1.8;
  font-size:16px;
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
.status{
  text-align:center;
  padding:12px;
  color:#6b6b6b;
}
.login{
  display:inline-block;
  margin-top:15px;
  padding:12px 22px;
  background:#9b8a42;
  color:white;
  text-decoration:none;
  border-radius:5px;
}
footer{
  text-align:center;
  padding:25px 10px;
  color:#68715e;
  font-size:13px;
}
@media(max-width:600px){
  .paper{padding:18px}
  .paper h2{font-size:19px}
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

  <div class="paper">
    <h2 id="paperTitle">
      INSTANTANEOUS VELOCITY: A CRITICAL EXAMINATION OF
      NEWTON’S LIMITING PROCESS AND THE PRIMACY OF
      ACTUAL PHYSICAL MEASUREMENT
    </h2>

    <div class="author">
      Shah Ahmed Fazley Rabbi, BAM, ndc
    </div>

    <div id="status" class="status">
      Checking your M4NA membership...
    </div>

    <article id="paperContent"></article>
  </div>

  <div class="controls">
    <button id="previous" disabled>Previous</button>
    <span>
      Page
      <input id="pageNumber" type="number" min="1" max="23" value="1">
      of <strong id="totalPages">23</strong>
    </span>
    <button id="next" disabled>Next</button>
  </div>

  <div class="controls">
    <a class="login" id="loginLink"
       href="/login?return_to=%2Fresearch-paper-001">
       Sign in with M4NA Account
    </a>
  </div>

</main>

<footer>
  Mechanics for New Age — A Global Platform for Scientific Discovery.
</footer>

<script>
(function(){

  const TOTAL_PAGES = 23;

  let currentPage = 1;

  const content = document.getElementById("paperContent");
  const status = document.getElementById("status");
  const pageInput = document.getElementById("pageNumber");
  const previous = document.getElementById("previous");
  const next = document.getElementById("next");
  const loginLink = document.getElementById("loginLink");

  document.getElementById("totalPages").textContent = TOTAL_PAGES;

  async function loadPage(page){

    page = Number(page);

    if(!Number.isInteger(page) || page < 1 || page > TOTAL_PAGES){
      status.textContent = "Please enter a page number between 1 and 23.";
      return;
    }

    currentPage = page;
    pageInput.value = page;

    content.innerHTML = "";
    status.textContent = "Loading research paper page " + page + "...";

    previous.disabled = true;
    next.disabled = true;

    try{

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

      if(!response.ok){

        if(response.status === 401 || response.status === 403){
          status.innerHTML =
            'Your M4NA membership could not be verified. ' +
            '<br>Please sign in with your M4NA account.';
          loginLink.style.display = "inline-block";
          return;
        }

        throw new Error(data.error || "Unable to load this page.");
      }

      if(data.html === undefined){
        throw new Error("The paper page content was not returned.");
      }

      if(data.title){
        document.getElementById("paperTitle").textContent = data.title;
      }

      content.innerHTML = data.html;

      status.textContent = "Page " + page + " of " + TOTAL_PAGES;

      previous.disabled = page <= 1;
      next.disabled = page >= TOTAL_PAGES;

      loginLink.style.display = "none";

      window.scrollTo({top:0,behavior:"smooth"});

    }catch(error){

      status.textContent = error.message || "Unable to load the paper.";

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

  loginLink.style.display = "none";

  loadPage(1);

})();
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
