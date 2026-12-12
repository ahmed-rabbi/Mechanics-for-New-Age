```javascript
export async function onRequestGet() {
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>M4NA Research Paper 001</title>

<style>
*{box-sizing:border-box}

body{
margin:0;
background:#f3f5ed;
color:#46513d;
font:15px Arial,sans-serif
}

header{
background:#26321b;
color:white;
text-align:center;
padding:23px 15px
}

header h1{font-size:23px;margin:0 0 6px}
header p{margin:0;color:#dce7ca}

.wrap{max-width:1100px;margin:24px auto;padding:0 14px}

.title{text-align:center;margin:0 auto 18px}

.title h2{
color:#26321b;
font-size:clamp(20px,3vw,28px);
line-height:1.4
}

.title p{color:#69754d}

.reader{
background:white;
border:1px solid #e2e9d5;
border-radius:13px;
padding:clamp(14px,3vw,28px);
box-shadow:0 3px 15px #0000000c
}

.tools,.nav{
display:flex;
gap:10px;
justify-content:center;
align-items:center;
flex-wrap:wrap;
margin:12px 0
}

button{
border:0;
border-radius:6px;
background:#526b35;
color:white;
padding:11px 17px;
cursor:pointer
}

button:disabled{opacity:.45;cursor:not-allowed}

button.active{
background:#26321b;
outline:2px solid #b2cb70
}

/* Reading viewport */

#paperViewport{
width:100%;
min-height:48vh;
}

/* Vertical reading */

#paperViewport.vertical{
height:auto;
overflow:visible;
}

#pageStage.vertical{
display:block;
width:100%;
}

#pageStage.vertical .page-card{
width:100%;
margin-bottom:15px;
}

/* Horizontal two-page reading */

#paperViewport.horizontal{
height:72vh;
min-height:400px;
overflow-x:auto;
overflow-y:hidden;
scroll-behavior:smooth;
overscroll-behavior-x:contain;
}

#pageStage.horizontal{
display:flex;
flex-direction:row;
align-items:stretch;
gap:18px;
width:max-content;
min-width:100%;
height:100%;
padding:5px;
}

#pageStage.horizontal .page-card{
flex:0 0 min(44vw,470px);
width:min(44vw,470px);
height:100%;
overflow-y:auto;
}

/* Individual pages */

.page-card{
background:white;
border:1px solid #e2e9d5;
border-radius:9px;
padding:clamp(12px,2.5vw,25px);
line-height:1.85;
overflow-wrap:anywhere;
}

.page-card h1,.page-card h2{
color:#26321b;
line-height:1.35
}

.page-card .m4na-paper-equation{
background:#f7f9f2;
border:1px solid #e2e9d5;
padding:12px;
margin:12px 0
}

.page-card table{
border-collapse:collapse;
width:100%;
min-width:420px
}

.page-card .m4na-paper-table-wrap{
overflow-x:auto
}

.page-card th{
background:#26321b;
color:white;
padding:10px;
text-align:left
}

.page-card td{
border:1px solid #e2e9d5;
padding:9px
}

.page-card a{color:#526b35}

.page-heading{
color:#526b35;
font-size:13px;
font-weight:bold;
border-bottom:1px solid #e2e9d5;
padding-bottom:8px;
margin-bottom:15px
}

/* Translation */

.translation{
display:none;
margin-top:22px;
padding:15px;
border-top:2px solid #b2cb70;
background:#f7f9f2;
border-radius:7px;
white-space:pre-wrap;
line-height:1.85;
overflow-wrap:anywhere
}

.translation.visible{display:block}

.translation h3{
color:#26321b;
margin-top:0
}

.translation-status{
color:#69754d;
font-size:13px;
margin-top:10px
}

.pageinfo{
text-align:center;
color:#53634a;
margin:12px
}

.loading{
text-align:center;
padding:35px 10px;
color:#526b35
}

/* Language selector */

#languageDock{
position:fixed;
right:16px;
bottom:16px;
z-index:1000;
background:#344b2c;
color:white;
padding:10px 12px;
border-radius:10px;
box-shadow:0 3px 14px #0004;
display:flex;
flex-direction:column;
gap:6px;
font-size:13px
}

#languageSelect{
max-width:190px;
padding:8px;
border-radius:6px
}

@media(max-width:600px){

header h1{font-size:19px}

.reader{padding:9px}

#paperViewport.horizontal{
height:68vh;
min-height:350px
}

#pageStage.horizontal .page-card{
flex:0 0 85vw;
width:85vw;
}

#languageDock{
right:10px;
bottom:10px
}
}
</style>
</head>

<body>

<header>
<h1>MECHANICS FOR NEW AGE (M4NA)</h1>
<p>Digital Scientific Research Reader</p>
</header>

<main class="wrap">

<section class="title">
<h2>INSTANTANEOUS VELOCITY: A CRITICAL EXAMINATION OF NEWTON’S LIMITING PROCESS AND THE PRIMACY OF ACTUAL PHYSICAL MEASUREMENT</h2>
<p>Shah Ahmed Fazley Rabbi, BAM, ndc</p>
</section>

<section class="reader">

<div class="tools">
<button id="vertical" class="active">Vertical Reading</button>
<button id="horizontal">Horizontal Reading</button>
</div>

<div id="paperViewport" class="vertical">
<div id="pageStage" class="vertical">
<div class="loading">Verifying your M4NA membership...</div>
</div>
</div>

<div class="nav">
<button id="prev" disabled>← Previous</button>

<label>
Page
<input id="pageNo" type="number" min="1" value="1"
style="width:65px;padding:9px">
</label>

<span id="total">of …</span>
<button id="go">Go</button>
<button id="next" disabled>Next →</button>
</div>

<div class="pageinfo" id="info">Please wait…</div>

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

<script>
(()=>{
const viewport=document.getElementById('paperViewport');
const stage=document.getElementById('pageStage');
const no=document.getElementById('pageNo');
const total=document.getElementById('total');
const info=document.getElementById('info');
const prev=document.getElementById('prev');
const next=document.getElementById('next');
const lang=document.getElementById('languageSelect');
const vertical=document.getElementById('vertical');
const horizontal=document.getElementById
