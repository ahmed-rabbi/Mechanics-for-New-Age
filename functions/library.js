export async function onRequestGet() {
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Theories & Elaborations of M4NA Classical Mechanics</title>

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

.wrap{max-width:1450px;margin:24px auto;padding:0 14px}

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

#pageStage{width:100%}

.page-card{
width:100%;
background:white;
border:1px solid #e2e9d5;
border-radius:9px;
padding:clamp(12px,2vw,22px);
margin-bottom:20px
}

.page-heading{
color:#526b35;
font-size:13px;
font-weight:bold;
border-bottom:1px solid #e2e9d5;
padding-bottom:8px;
margin-bottom:15px
}

.language-pair{
display:grid;
grid-template-columns:minmax(0,1fr) minmax(0,1fr);
gap:18px;
align-items:start
}

.language-panel{
min-width:0;
border:1px solid #e2e9d5;
border-radius:9px;
padding:clamp(12px,2vw,22px);
line-height:1.85;
overflow-wrap:anywhere
}

.panel-heading{
font-size:13px;
font-weight:bold;
color:#526b35;
background:#f3f6ec;
padding:10px;
border-radius:6px;
margin-bottom:15px
}

.english-panel{order:1}
.translated-panel{order:2}

.panel-content,
.translation-content{
white-space:pre-wrap;
line-height:1.85;
overflow-wrap:anywhere;
word-break:normal
}

.translation-status{
color:#69754d;
font-size:13px;
margin-top:10px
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

.pageinfo{
text-align:center;
color:#53634a;
margin:12px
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

#pageStage.stacked .language-pair{
display:flex;
flex-direction:column
}

#pageStage.stacked .language-panel{width:100%}

#pageStage.stacked .translated-panel{order:1}
#pageStage.stacked .english-panel{order:2}

@media(max-width:700px){

header h1{font-size:19px}

.reader{padding:9px}

.language-pair{
display:flex;
flex-direction:column;
gap:12px
}

.language-panel{
width:100%;
padding:12px;
font-size:14px
}

.translated-panel{order:1}
.english-panel{order:2}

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
<h2>THEORIES &amp; ELABORATIONS OF M4NA CLASSICAL MECHANICS</h2>
<p>Shah Ahmed Fazley Rabbi, BAM, ndc</p>
</section>

<section class="reader">

<div class="tools">
<button id="automatic" class="active">Automatic Layout</button>
<button id="stacked">Stacked Layout</button>
</div>

<div id="pageStage" class="automatic">
<div class="loading">Verifying your M4NA membership...</div>
</div>

<div class="nav">
<button id="prev" disabled>← Previous</button>

<label>
Page
<input id="pageNo" type="number" min="1" max="365" value="1"
style="width:65px;padding:9px">
</label>

<span id="total">of 365</span>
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

const stage=document.getElementById('pageStage');
const no=document.getElementById('pageNo');
const info=document.getElementById('info');
const prev=document.getElementById('prev');
const next=document.getElementById('next');
const lang=document.getElementById('languageSelect');
const automatic=document.getElementById('automatic');
const stacked=document.getElementById('stacked');

const totalPages=365;

let currentPage=1;
let layoutMode='automatic';
let loading=false;
let requestNumber=0;
let translationNumber=0;

const pageCache={};
const translationCache={};

function makePage(data,n){

const card=document.createElement('article');
card.className='page-card';

const heading=document.createElement('div');
heading.className='page-heading';
heading.textContent='M4NA CLASSICAL MECHANICS — PAGE '+n;

card.appendChild(heading);

const pair=document.createElement('div');
pair.className='language-pair';

const english=document.createElement('section');
english.className='language-panel english-panel';

const englishHeading=document.createElement('div');
englishHeading.className='panel-heading';
englishHeading.textContent='ORIGINAL — ENGLISH';

const englishContent=document.createElement('div');
englishContent.className='panel-content';

/* Display original book text safely as plain text. */
englishContent.textContent=data.text_en || 'No English text is available for this page.';

english.appendChild(englishHeading);
english.appendChild(englishContent);

const translated=document.createElement('section');
translated.className='language-panel translated-panel';

const translatedHeading=document.createElement('div');
translatedHeading.className='panel-heading';
translatedHeading.textContent='CONVERTED LANGUAGE';

const translatedContent=document.createElement('div');
translatedContent.className='translation-content';
translatedContent.textContent='Select a language to translate this page.';

translated.appendChild(translatedHeading);
translated.appendChild(translatedContent);

pair.appendChild(english);
pair.appendChild(translated);

card.appendChild(pair);

return card;
}

async function getPage(n){

if(pageCache[n]!==undefined){
return pageCache[n];
}

const response=await fetch(
'/api/library/text/'+n,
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
throw new Error('The library service is temporarily unavailable. Please try again later.');
}

if(response.status===404){
throw new Error('Book page '+n+' could not be found.');
}

if(!response.ok){
throw new Error('Unable to load book page '+n+'.');
}

const data=await response.json();

if(typeof data.text_en!=='string'){
throw new Error('The original English book text is missing.');
}

pageCache[n]=data;

return data;
}

function splitText(text,maxLength){

const paragraphs=text.split(/\\n+/);
const chunks=[];
let current='';

paragraphs.forEach(function(paragraph){

if(!paragraph) return;

if(paragraph.length>maxLength){

if(current){
chunks.push(current);
current='';
}

for(let i=0;i<paragraph.length;i+=maxLength){
chunks.push(paragraph.substring(i,i+maxLength));
}

return;
}

if(current.length+paragraph.length+2>maxLength){

if(current) chunks.push(current);
current=paragraph;

}else{

current=current
?current+'\\n\\n'+paragraph
:paragraph;

}

});

if(current) chunks.push(current);

return chunks;
}

async function translateText(text,language){

const chunks=splitText(text,3500);
const translatedChunks=[];

for(let i=0;i<chunks.length;i++){

const url='https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl='
+encodeURIComponent(language)
+'&dt=t&q='+encodeURIComponent(chunks[i]);

const response=await fetch(url);

if(!response.ok){
throw new Error('Translation service is unavailable. Please try again.');
}

const result=await response.json();

let translated='';

if(Array.isArray(result[0])){

result[0].forEach(function(part){

if(part && part[0]){
translated+=part[0];
}

});

}

if(!translated){
throw new Error('The translation service returned no translated text.');
}

translatedChunks.push(translated);

}

return translatedChunks.join('\\n\\n');
}

async function translateCard(card,n,language){

const thisTranslation=++translationNumber;

const output=card.querySelector('.translation-content');
const heading=card.querySelector('.translated-panel .panel-heading');

if(!output || !heading) return;

heading.textContent=language==='en'
?'ENGLISH VERSION'
:'TRANSLATION — '+lang.options[lang.selectedIndex].text;

if(language==='en'){

output.textContent='English is already displayed in the original panel. Select another language to see its translation here.';
return;

}

const cacheKey=n+':'+language;

if(translationCache[cacheKey]!==undefined){

output.textContent=translationCache[cacheKey];
return;

}

output.textContent='Translating page...';

try{

const data=await getPage(n);

if(!data.text_en.trim()){
throw new Error('There is no English text to translate on this page.');
}

const translated=await translateText(data.text_en,language);

if(
thisTranslation!==translationNumber ||
lang.value!==language
){
return;
}

translationCache[cacheKey]=translated;
output.textContent=translated;

}catch(error){

if(
thisTranslation!==translationNumber ||
lang.value!==language
){
return;
}

output.textContent=error.message || 'Translation could not be completed.';

}

}

async function showPage(){

if(loading) return;

loading=true;

const thisRequest=++requestNumber;

stage.innerHTML='<div class="loading">Loading book page...</div>';
info.textContent='Loading...';

try{

const data=await getPage(currentPage);

if(thisRequest!==requestNumber) return;

stage.innerHTML='';

const card=makePage(data,currentPage);

stage.appendChild(card);
stage.className=layoutMode;

no.value=currentPage;

prev.disabled=currentPage<=1;
next.disabled=currentPage>=totalPages;

automatic.classList.toggle('active',layoutMode==='automatic');
stacked.classList.toggle('active',layoutMode==='stacked');

info.textContent='Page '+currentPage+' of '+totalPages;

await translateCard(card,currentPage,lang.value);

}catch(error){

if(thisRequest===requestNumber){

stage.innerHTML='';

const message=document.createElement('div');
message.className='error';
message.textContent=error.message || 'Unable to load the book.';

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

if(loading) return;

currentPage=n;
showPage();

}

prev.addEventListener('click',function(){
goToPage(currentPage-1);
});

next.addEventListener('click',function(){
goToPage(currentPage+1);
});

document.getElementById('go').addEventListener('click',function(){
goToPage(Number(no.value));
});

no.addEventListener('keydown',function(event){

if(event.key==='Enter'){
goToPage(Number(no.value));
}

});

automatic.addEventListener('click',function(){

layoutMode='automatic';
stage.className=layoutMode;

automatic.classList.add('active');
stacked.classList.remove('active');

});

stacked.addEventListener('click',function(){

layoutMode='stacked';
stage.className=layoutMode;

stacked.classList.add('active');
automatic.classList.remove('active');

});

lang.addEventListener('change',function(){

translationNumber++;

const card=stage.querySelector('.page-card');

if(card){
translateCard(card,currentPage,lang.value);
}

});

showPage();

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
