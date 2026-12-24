(()=>{
const home=document.querySelector('.collection'),main=document.querySelector('main');
const projects=window.PORTFOLIO_PROJECTS,content=window.PORTFOLIO_CONTENT.projects;
if(home){
 const selected=projects.find(p=>p.id===location.hash.slice(1))||projects[0];
 location.replace(selected.page);
 return;
}
const prefix=main.dataset.projectPage?'../':'';
document.querySelector('.project-ribbon')?.remove();
document.body.insertAdjacentHTML('afterbegin',`<header class="mast"><a href="${prefix}index.html" class="brand">Noah Koury <small>Structural Engineering</small></a>
<nav><a href="${prefix}about.html">Profile</a><a href="${prefix}contact.html">Contact ↗</a></nav></header>
<aside class="rail"><a href="${prefix}works.html">Selected work &nbsp; / &nbsp; 09</a><nav></nav></aside>`);
const rail=document.querySelector('.rail nav');
const links=projects.map(({id,page},i)=>{
 const a=document.createElement('a');
 a.textContent=content[id].title;
 a.dataset.number=String(i+1).padStart(2,'0');
 a.href=prefix+page;
 rail.append(a);
 return a;
});
function activate(i){
 links.forEach((a,j)=>a.setAttribute('aria-current',i===j?'true':'false'));
 const a=links[i];
 if(a&&rail.scrollWidth>rail.clientWidth)rail.scrollLeft=a.offsetLeft-rail.clientWidth/2+a.clientWidth/2;
}
const i=projects.findIndex(p=>p.id===main.dataset.projectPage);
activate(i);
addEventListener('resize',()=>activate(i));
if(i<0)return;
const hero=main.querySelector('.project-hero');
hero.id='model';
const title=hero.querySelector('.project-title');
const type=title.querySelector('.project-kicker');

const foot=document.createElement('div');
foot.className='foot';
foot.append(title);
foot.insertAdjacentHTML('beforeend','<a class="jump" href="#notes">Design notes ↓</a>');
main.querySelector('.design-note').id='notes';
hero.prepend(type);
hero.append(foot);

const target=document.getElementById(location.hash.slice(1));
if(target)target.scrollIntoView({behavior:'instant'});
})();

