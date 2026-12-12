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

#paperViewport{
width:100%;
min-height:48vh
}

#paperViewport.vertical{
height:auto;
overflow:visible
}

#pageStage.vertical{
display:block;
width:100%
}

#pageStage.vertical .page-card{
width:100%;
margin-bottom:15px
}

#paperViewport.horizontal{
height:72vh;
min-height:400px;
overflow:hidden
}

#pageStage.horizontal{
display:grid;
grid-template-columns:repeat(2,minmax(0,1fr));
gap:18px;
width:100%;
height:100%;
padding:5px
}

#pageStage.horizontal .page-card{
min-width:0;
height:100%;
overflow-y:auto
}

.page-card{
background:white;
border:1px solid #e2e9d5;
border-radius:9px;
padding:clamp(12px,2.5vw,25px);
line-height:1.85;
overflow-wrap:anywhere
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

.error{
color:#a12b20;
text-align:center;
padding:25px
}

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

#pageStage.horizontal{
gap:8px;
grid-template-columns:repeat(2,minmax(0,1fr))
}

#pageStage.horizontal .page-card{
padding:9px;
font-size:13px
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
(function(){

const viewport=document.getElementById('paperViewport');
const stage=document.getElementById('pageStage');
const no=document.getElementById('pageNo');
const total=document.getElementById('total');
const info=document.getElementById('info');
const prev=document.getElementById('prev');
const next=document.getElementById('next');
const lang=document.getElementById('languageSelect');
const vertical=document.getElementById('vertical');
const horizontal=document.getElementById('horizontal');

let currentPage=1;
let totalPages=0;
let readingMode='vertical';
let loading=false;
let requestNumber=0;

const pageCache={};
const textCache={};

function escapeHTML(value){
return String(value).replace(/[&<>"']/g,function(c){
return {
'&':'&amp;',
'<':'&lt;',
'>':'&gt;',
'"':'&quot;',
"'":'&#39;'
}[c];
});
}

async function getPage(n){

if(pageCache[n]) return pageCache[n];

const response=await fetch(
'/api/research-paper/page/'+n,
{
method:'GET',
credentials:'same-origin',
cache:'no-store'
}
);

if(response.status===401){
throw new Error('Your M4NA membership could not be verified. Please sign in again.');
}

if(response.status===503){
throw new Error('The research service is temporarily unavailable. Please try again later.');
}

if(!response.ok){
throw new Error('Unable to load research page '+n+'.');
}

const data=await response.json();

if(!data.html){
throw new Error('The research page content is missing.');
}

if(data.total_pages){
totalPages=Number(data.total_pages);
}

pageCache[n]=data;
return data;
}

async function getText(n){

if(textCache[n]!==undefined) return textCache[n];

const response=await fetch(
'/api/research-paper/text/'+n,
{
method:'GET',
credentials:'same-origin',
cache:'no-store'
}
);

if(!response.ok){
throw new Error('Unable to retrieve translation text for page '+n+'.');
}

const data=await response.json();

textCache[n]=data.text || '';
return textCache[n];
}

function makePage(data,n){

const card=document.createElement('article');
card.className='page-card';

const heading=document.createElement('div');
heading.className='page-heading';
heading.textContent='M4NA RESEARCH PAPER 001 — PAGE '+n;

card.appendChild(heading);

const content=document.createElement('div');
content.className='paper-content';
content.innerHTML=data.html;

card.appendChild(content);

const translation=document.createElement('div');
translation.className='translation';
translation.id='translation-'+n;

card.appendChild(translation);

return card;
}

async function translateCard(card,n,language){

const box=card.querySelector('.translation');

if(!box) return;

if(language==='en'){
box.classList.remove('visible');
box.innerHTML='';
return;
}

box.classList.add('visible');
box.innerHTML='<h3>Translation</h3><div>Translating page...</div>';

try{

const text=await getText(n);

if(!text){
box.innerHTML='<h3>Translation</h3><div>Translation text is unavailable.</div>';
return;
}

const url='https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl='
+encodeURIComponent(language)
+'&dt=t&q='+encodeURIComponent(text);

const response=await fetch(url);

if(!response.ok){
throw new Error('Translation service unavailable.');
}

const result=await response.json();

let translated='';

if(Array.isArray(result[0])){
result[0].forEach(function(part){
if(part && part[0]) translated+=part[0];
});
}

if(!translated) throw new Error('No translated text was returned.');

box.innerHTML='';

const heading=document.createElement('h3');
heading.textContent='Translation';

const output=document.createElement('div');
output.textContent=translated;

box.appendChild(heading);
box.appendChild(output);

}catch(error){

box.innerHTML='';
const heading=document.createElement('h3');
heading.textContent='Translation';

const message=document.createElement('div');
message.textContent=error.message || 'Translation could not be completed.';

box.appendChild(heading);
box.appendChild(message);

}
}

async function showPages(){

if(loading) return;

loading=true;

const thisRequest=++requestNumber;

stage.innerHTML='<div class="loading">Loading research pages...</div>';

info.textContent='Loading...';

try{

const pageNumbers=readingMode==='horizontal'
?[currentPage,currentPage+1]
:[currentPage];

const validNumbers=pageNumbers.filter(function(n){
return n<=totalPages || totalPages===0;
});

const pages=await Promise.all(
validNumbers.map(function(n){
return getPage(n);
})
);

if(thisRequest!==requestNumber) return;

if(!totalPages){
throw new Error('The total number of pages could not be determined.');
}

stage.innerHTML='';

for(let i=0;i<pages.length;i++){

const pageNumber=validNumbers[i];
const card=makePage(pages[i],pageNumber);

stage.appendChild(card);

if(lang.value!=='en'){
translateCard(card,pageNumber,lang.value);
}
}

if(pages.length===0){
throw new Error('No research pages were returned.');
}

no.value=currentPage;
no.max=totalPages;
total.textContent='of '+totalPages;

prev.disabled=currentPage<=1;
next.disabled=currentPage>=totalPages;

vertical.classList.toggle('active',readingMode==='vertical');
horizontal.classList.toggle('active',readingMode==='horizontal');

viewport.className=readingMode;
stage.className=readingMode;

info.textContent=readingMode==='horizontal'
?'Pages '+currentPage+'–'+Math.min(currentPage+1,totalPages)+' of '+totalPages
:'Page '+currentPage+' of '+totalPages;

}catch(error){

if(thisRequest===requestNumber){

stage.innerHTML='';
const message=document.createElement('div');
message.className='error';
message.textContent=error.message || 'Unable to load the research paper.';
stage.appendChild(message);

info.textContent='Reader could not load.';

}

}finally{

if(thisRequest===requestNumber){
loading=false;
}

}

}

function goToPage(n){

if(!Number.isInteger(n) || n<1 || n>totalPages){
info.textContent='Please enter a page number between 1 and '+totalPages+'.';
return;
}

currentPage=n;
showPages();

}

prev.addEventListener('click',function(){

if(readingMode==='horizontal'){
goToPage(Math.max(1,currentPage-2));
}else{
goToPage(currentPage-1);
}

});

next.addEventListener('click',function(){

if(readingMode==='horizontal'){
goToPage(Math.min(totalPages,currentPage+2));
}else{
goToPage(currentPage+1);
}

});

document.getElementById('go').addEventListener('click',function(){
goToPage(Number(no.value));
});

no.addEventListener('keydown',function(event){
if(event.key==='Enter'){
goToPage(Number(no.value));
}
});

vertical.addEventListener('click',function(){

if(readingMode==='vertical') return;

readingMode='vertical';
showPages();

});

horizontal.addEventListener('click',function(){

if(readingMode==='horizontal') return;

readingMode='horizontal';
showPages();

});

lang.addEventListener('change',function(){

const cards=stage.querySelectorAll('.page-card');

cards.forEach(function(card){

const heading=card.querySelector('.page-heading');
if(!heading) return;

const match=heading.textContent.match(/PAGE (\\d+)/);
if(!match) return;

translateCard(card,Number(match[1]),lang.value);

});

});

showPages();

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
'Content-Type':'text/html; charset=UTF-8',
'Cache-Control':'no-store'
}
});
}
