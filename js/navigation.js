function preference(key){
  try{return localStorage.getItem('pinlab:'+key);}catch{return null;}
}
function remember(key,value){
  try{localStorage.setItem('pinlab:'+key,value);}catch{}
}
function theme(light){
  document.documentElement.dataset.theme=light?'light':'dark';
  $('theme').textContent=light?tr('☾ Dark','☾ 深色'):tr('☀ Light','☀ 浅色');
  $('theme').setAttribute('aria-pressed',String(light));
}
theme(preference('theme')==='light');
$('theme').onclick=()=>{
  theme(document.documentElement.dataset.theme!=='light');
  remember('theme',document.documentElement.dataset.theme);
};

const sections=[
  ['pickSensor',tr('Sensors','传感器')],
  ['signalPanel',tr('Signal','波形')],
  ['bench',tr('Wiring','接线')],
  ['rulesTitle',tr('Alarm','报警')],
  ['codeTitle',tr('Code','代码')]
];
function jump(id){
  if(id==='bench'&&wireBlocked())id='labTitle';
  if(id==='projects')$('projects').open=true;
  const target=$(id);
  target.tabIndex=-1;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
}
$('quick').setAttribute('aria-label',tr('Lab sections','实验区导航'));
for(const [id,label] of sections){
  const button=document.createElement('button');
  button.textContent=label;
  button.onclick=()=>jump(id);
  $('quick').append(button);
}
function indicateSection(){
  const offset=$('quick').offsetHeight+80;
  let current=0,closest=-Infinity;
  sections.forEach(([id],i)=>{
    const top=$(id).getBoundingClientRect().top;
    if(top<=offset&&top>closest){current=i;closest=top;}
  });
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)current=sections.length-1;
  [...$('quick').children].forEach((button,i)=>{
    button.setAttribute('aria-current',i===current?'location':'false');
  });
}
window.addEventListener('scroll',indicateSection,{passive:true});
indicateSection();

const tips=[
 ['pickSensor',tr('Select DHT22. Raise room temperature to 35 °C.','选择 DHT22，将室温调到 35 °C。')],
 ['rulesTitle',tr('Set temperature above 30 °C and hysteresis to 3 °C.','设置温度高于 30 °C 报警，回差设为 3 °C。')],
 ['signalPanel',tr('Check the alarm. Tap the trace to pause, then resume.','观察报警，点波形暂停测量，再点继续。')],
 ['bench',tr('Try swapping a wire, then restore the preset.','试着改接一根导线，再点击恢复接线。')],
 ['codeTitle',tr('Review the sketch. Use the report button above for a PDF.','查看生成的程序。可用顶部实验报告按钮保存 PDF。')]
];
$('guide').innerHTML=`<summary>${tr('First experiment · Quick start','首次实验 · 快速上手')}</summary>
  <div class="guideSteps">${tips.map(([id,label],i)=>`<button data-jump="${id}"><b>0${i+1}</b>${label}</button>`).join('')}</div>
  <button class="ghost" id="finishGuide">${tr('Close guide','收起引导')}</button>`;
$('guide').open=!preference('guide')&&!preference('v2');
$('guide').ontoggle=()=>remember('guide',$('guide').open?'open':'closed');
$('finishGuide').onclick=()=>{$('guide').open=false;};
$('guide').querySelectorAll('[data-jump]').forEach(button=>{
  button.onclick=()=>jump(button.dataset.jump);
});
$('shortcuts').querySelector('a[href="#bench"]').onclick=e=>{e.preventDefault();jump('bench');};
