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
  max-width: 1050px;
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

.page-area {
  min-height: 350px;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #e9ece5;
  border-radius: 8px;
  overflow: hidden;
}

#bookPage {
  display: block;
  max-width: 100%;
  height: auto;
  max-height: 78vh;
  object-fit: contain;
  user-select: none;
  -webkit-user-drag: none;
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
  padding: 12px 21px;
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
  header h1 {
    font-size: 21px;
  }

  .book-title h2 {
    font-size: 19px;
  }

  .reader {
    padding: 10px;
  }

  .page-area {
    min-height: 250px;
  }

  button {
    padding: 11px 15px;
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
    <h2>Theories &amp; Elaborations of the Classical Mechanics of M4NA Framework</h2>
    <p>Shah Ahmed Fazley Rabbi, BAM, ndc</p>
  </section>

  <section class="reader">

    <div class="page-area" id="pageArea">
      <div class="status" id="status">Verifying your M4NA membership...</div>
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

  const pageArea = document.getElementById("pageArea");
  const pageNumber = document.getElementById("pageNumber");
  const pageInfo = document.getElementById("pageInfo");
  const previous = document.getElementById("previous");
  const next = document.getElementById("next");
  const go = document.getElementById("go");

  let currentPage = 1;
  let currentImageUrl = null;
  let loading = false;

  function showMessage(message, signIn = false) {
    pageArea.innerHTML = "";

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

    pageArea.appendChild(box);
  }

  async function loadPage(number) {
    if (loading) return;

    if (!Number.isInteger(number) || number < 1 || number > totalPages) {
      pageInfo.textContent = "Please enter a page number between 1 and 365.";
      return;
    }

    loading = true;
    previous.disabled = true;
    next.disabled = true;
    go.disabled = true;

    pageArea.innerHTML = '<div class="status">Loading page ' + number + '...</div>';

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
        showMessage(
          "Access to this book requires an active M4NA member account.",
          true
        );
        pageInfo.textContent = "Please sign in to continue.";
        return;
      }

      if (!response.ok) {
        showMessage("The requested book page could not be loaded. Please try again.");
        pageInfo.textContent = "Error: " + response.status;
        return;
      }

      const imageBlob = await response.blob();

      if (currentImageUrl) {
        URL.revokeObjectURL(currentImageUrl);
      }

      currentImageUrl = URL.createObjectURL(imageBlob);

      const image = document.createElement("img");
      image.id = "bookPage";
      image.alt = "M4NA book page " + number;
      image.draggable = false;
      image.src = currentImageUrl;

      image.addEventListener("contextmenu", event => event.preventDefault());

      pageArea.innerHTML = "";
      pageArea.appendChild(image);

      currentPage = number;
      pageNumber.value = number;
      pageInfo.textContent = "Page " + number + " of " + totalPages;

    } catch (error) {
      showMessage("Unable to connect to the library. Please refresh and try again.");
      pageInfo.textContent = "Connection error.";
    } finally {
      loading = false;
      previous.disabled = currentPage <= 1;
      next.disabled = currentPage >= totalPages;
      go.disabled = false;
    }
  }

  previous.addEventListener("click", () => {
    if (currentPage > 1) loadPage(currentPage - 1);
  });

  next.addEventListener("click", () => {
    if (currentPage < totalPages) loadPage(currentPage + 1);
  });

  go.addEventListener("click", () => {
    loadPage(Number(pageNumber.value));
  });

  pageNumber.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      loadPage(Number(pageNumber.value));
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" && currentPage > 1) {
      loadPage(currentPage - 1);
    }

    if (event.key === "ArrowRight" && currentPage < totalPages) {
      loadPage(currentPage + 1);
    }
  });

  document.addEventListener("contextmenu", event => {
    event.preventDefault();
  });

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
