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
color:#fff;
text-align:center;
padding:23px 15px
}

header h1{font-size:23px;margin:0 0 6px}
header p{margin:0;color:#dce7ca}

.wrap{max-width:1050px;margin:24px auto;padding:0 14px}

.title{text-align:center;margin:0 auto 18px}

.title h2{
color:#26321b;
font-size:clamp(20px,3vw,28px);
line-height:1.4
}

.title p{color:#69754d}

.reader{
background:#fff;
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

/* Main paper area */

#paperPage{
min-height:48vh;
padding:clamp(12px,3vw,30px);
border:1px solid #e2e9d5;
border-radius:9px;
line-height:1.85;
overflow-wrap:anywhere;
background:#fff
}

#paperPage h1,#paperPage h2{
color:#26321b;
line-height:1.35
}

#paperPage .m4na-paper-equation{
background:#f7f9f2;
border:1px solid #e2e9d5;
padding:12px;
margin:12px 0
}

#paperPage table{
border-collapse:collapse;
width:100%;
min-width:420px
}

#paperPage .m4na-paper-table-wrap{
overflow-x:auto
}

#paperPage th{
background:#26321b;
color:#fff;
padding:10px;
text-align:left
}

#paperPage td{
border:1px solid #e2e9d5;
padding:9px
}

#paperPage a{color:#526b35}

/* Horizontal reading */

#paperPage.horizontal-mode{
height:65vh;
min-height:400px;
overflow-x:auto;
overflow-y:hidden;
column-width:min(78vw,760px);
column-gap:38px;
column-fill:auto;
scroll-behavior:smooth;
overscroll-behavior-x:contain;
}

#paperPage.horizontal-mode>*{
break-inside:avoid;
}

/* Translation is OUTSIDE the horizontal paper container */

#translation{
display:none;
margin-top:20px;
padding:20px;
border:1px solid #e2e9d5;
border-radius:9px;
background:#f7f9f2;
white-space:pre-wrap;
line-height:1.85;
overflow-wrap:anywhere
}

#translation.visible{display:block}

#translation h3{
color:#26321b;
margin-top:0
}

.pageinfo{
text-align:center;
color:#53634a;
margin:12px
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

#paperPage{padding:12px}

#paperPage.horizontal-mode{
column-width:85vw;
height:60vh;
min-height:350px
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

<article id="paperPage">
Verifying your M4NA membership...
</article>

<div id="translation"></div>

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
const box=document.getElementById('paperPage');
const translationBox=document.getElementById('translation');
const no=document.getElementById('pageNo');
const total=document.getElementById('total');
const info=document.getElementById('info');
const prev=document.getElementById('prev');
const next=document.getElementById('next');
const lang=document.getElementById('languageSelect');
const vertical=document.getElementById('vertical');
const horizontal=document.getElementById('horizontal');

let page=1;
let count=0;
let requestNumber=0;
let translationNumber=0;
let horizontalMode=false;

function controls(){
no.value=page;
total.textContent='of '+count;
prev.disabled=page<=1;
next.disabled=page>=count;
info.textContent='Page '+page+' of '+count;
}

function removeTranslation(){
translationBox.innerHTML='';
translationBox.classList.remove('visible');
}

async function load(n){

if(!Number.isInteger(n)||n<1||(count&&n>count))return;

const thisRequest=++requestNumber;
translationNumber++;

removeTranslation();

box.textContent='Loading page '+n+'…';

try{

const r=await fetch('/api/research-paper/page/'+n,{
credentials:'same-origin',
cache:'no-store'
});

if(thisRequest!==requestNumber)return;

if(r.status===401){
box.textContent='Access requires an active M4NA member account. Please sign in.';
info.textContent='Membership verification required.';
return;
}

if(!r.ok)throw Error('Reader service unavailable');

const d=await r.json();

if(thisRequest!==requestNumber)return;

page=n;
count=d.total_pages;

box.innerHTML=d.html;

/* Preserve the selected reading mode */
box.classList.toggle('horizontal-mode',horizontalMode);

/* Start the new page at its beginning */
box.scrollLeft=0;
box.scrollTop=0;

controls();

if(lang.value!=='en'){
await translate();
}

}catch(e){

if(thisRequest!==requestNumber)return;

box.textContent='Unable to load this page. Please refresh or try again.';
info.textContent='Reader unavailable.';

}
}

async function translate(){

const thisTranslation=++translationNumber;

removeTranslation();

if(lang.value==='en')return;

info.textContent='Translating page '+page+'…';

try{

const r=await fetch('/api/research-paper/text/'+page,{
credentials:'same-origin',
cache:'no-store'
});

if(!r.ok)throw Error('Translation text unavailable');

const d=await r.json();
const source=d.text||'';

if(!source)throw Error('No text available');

const chunks=source.match(/[\\s\\S]{1,2500}/g)||[];
let output='';

for(const chunk of chunks){

if(thisTranslation!==translationNumber)return;

const url='https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl='+
encodeURIComponent(lang.value)+'&dt=t&q='+encodeURIComponent(chunk);

const response=await fetch(url);

if(!response.ok)throw Error('Translation service unavailable');

const result=await response.json();

output+=(result[0]||[]).map(item=>item[0]||'').join('');

}

if(thisTranslation!==translationNumber)return;

const heading=document.createElement('h3');
heading.textContent='Translated Text';

const content=document.createElement('div');
content.textContent=output;

translationBox.append(heading,content);
translationBox.classList.add('visible');

info.textContent='Page '+page+' of '+count+' — Translation complete.';

}catch(e){

if(thisTranslation!==translationNumber)return;

info.textContent='Translation temporarily unavailable. Original text remains available.';

}
}

/* Navigation */

prev.onclick=()=>load(page-1);
next.onclick=()=>load(page+1);

document.getElementById('go').onclick=()=>{
load(Number(no.value));
};

no.onkeydown=e=>{
if(e.key==='Enter')load(Number(no.value));
};

/* Language selection */

lang.onchange=()=>{

if(lang.value==='en'){

translationNumber++;
removeTranslation();
info.textContent='Page '+page+' of '+count;

}else{

translate();

}
};

/* Vertical Reading */

vertical.onclick=()=>{

horizontalMode=false;

box.classList.remove('horizontal-mode');

vertical.classList.add('active');
horizontal.classList.remove('active');

box.scrollTop=0;
box.scrollLeft=0;

};

/* Horizontal Reading */

horizontal.onclick=()=>{

horizontalMode=true;

box.classList.add('horizontal-mode');

horizontal.classList.add('active');
vertical.classList.remove('active');

box.scrollTop=0;
box.scrollLeft=0;

};

/* Convert mouse-wheel movement into horizontal scrolling */

box.addEventListener('wheel',e=>{

if(!horizontalMode)return;

if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){

if(box.scrollWidth>box.clientWidth){

e.preventDefault();
box.scrollLeft+=e.deltaY;

}

}

},{passive:false});

/* Initial page */

load(1);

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

return new Response(html,{
headers:{
"Content-Type":"text/html; charset=UTF-8",
"Cache-Control":"no-store"
}
});
}
```
