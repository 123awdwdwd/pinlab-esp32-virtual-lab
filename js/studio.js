// One simulation tick always represents 0.5 s, independent of playback speed.
let frozen=false, clockId, cursor=null, held=false, heatStep=0;
const windowSize=()=>Number($('span').value);
function playback(){
  clearInterval(clockId);
  if(!frozen)clockId=setInterval(sample,500/Number($('speed').value));
  $('run').textContent=frozen?tr('▶ Resume','▶ 继续'):tr('Ⅱ Pause','Ⅱ 暂停');
  $('run').setAttribute('aria-pressed',String(frozen));
  $('step').disabled=!frozen;
  $('speed').disabled=frozen;
  if(!frozen)cursor=null;
  drawChart();
}
function clearSamples(repaint=true){
  stopHeat();held=false;cursor=null;
  t=motionUntil=0;rows=[];
  for(const key of Object.keys(history))history[key]=[];
  serial();if(repaint)refresh();
}
$('scope').innerHTML=`
 <button id="run"></button><button id="step">${tr('+0.5 s','单步 0.5 秒')}</button>
 <select id="speed" aria-label="${tr('Playback speed','仿真倍速')}"><option value=".5">0.5×</option><option selected value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select>
 <select id="span" aria-label="${tr('Time window','时间窗口')}"><option value="60">60 s</option><option value="30">30 s</option><option value="10">10 s</option></select>
 <button id="resetSamples">${tr('Clear samples','清空采样')}</button>`;
$('run').onclick=()=>{frozen=!frozen;playback();};
$('speed').onchange=playback;
$('span').onchange=()=>{cursor=null;drawChart();};
$('step').onclick=()=>{cursor=null;sample();};
$('resetSamples').onclick=()=>clearSamples();
function measure(offset){
  if(!rows.length)return;
  cursor=Math.max(0,Math.min(rows.length-1,windowSize()*2-1,offset));
  frozen=true;playback();
}
$('chart').tabIndex=0;
$('chart').onclick=e=>{
  const width=$('chart').getBoundingClientRect().width;
  measure(Math.round((width-17-e.offsetX)/(width-75)*(windowSize()*2-1)));
};
$('chart').onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();measure((cursor??0)+(e.key==='ArrowLeft'?1:-1));
  }
};
function showProbe(ctx,x,y){
  $('probe').textContent=tr('Click a trace to pause and inspect · ← → move cursor','点击波形暂停测量 · ← → 移动游标');
  if(cursor===null||!rows.at(-1-cursor))return;
  ctx.strokeStyle='#e0edf8';ctx.beginPath();ctx.moveTo(x,10);ctx.lineTo(x,y);ctx.stroke();
  const values=PLOTS_FOR[active].map(k=>{
    const v=history[k].at(-1-cursor);
    return v==null?'—':v.toFixed(2)+' '+PLOTS[k].unit;
  });
  $('probe').textContent='t = '+rows.at(-1-cursor)[0]+' s   ·   '+values.join('   /   ');
}
function band(){
  return active==='pir'?0:$('band').valueAsNumber;
}
function bandHint(){
  const b=band(),threshold=$('alarmThreshold').valueAsNumber;
  const level=threshold+(rule().op==='gt'?-b:b);
  $('bandHint').textContent=validRule()?(b?tr('Release at ','解除报警 ')+(rule().op==='gt'?'≤ ':'≥ ')+Number(level.toFixed(6))+' '+PLOTS[rule().metric].unit:tr('0 disables hysteresis','设为 0 关闭回差')):tr('Check threshold and release range','检查阈值与解除点是否在范围内');
}
$('bandLabel').textContent=tr('Hysteresis · primary channel','报警回差 · 主通道');
$('band').oninput=()=>{
  const r=rule();(r.bands??={})[r.metric]=$('band').value;
  held=false;refresh();
};

// Project files contain configuration only. Never import scores or sample history.
const projectKey='pinlab:projects:1';
let library=[];
try{library=JSON.parse(localStorage.getItem(projectKey)||'[]');}catch{}
if(!Array.isArray(library))library=[];
$('projects').innerHTML=`
 <summary>${tr('Experiment projects','实验项目')}</summary>
 <div class="projectControls">
 <input id="projectName" maxlength="48" aria-label="${tr('Name','名称')}" placeholder="${tr('Project name','项目名称')}">
 <button id="saveProject">${tr('Save new','另存')}</button>
 <select id="catalog" aria-label="${tr('Saved projects','已保存的项目')}"></select>
 <button id="openProject">${tr('Load','加载')}</button>
 <button id="removeProject">${tr('Delete','删除')}</button>
 <button id="exportProject">${tr('Export JSON','导出 JSON')}</button>
 <button id="importProject">${tr('Import JSON','导入 JSON')}</button>
 <input id="upload" type="file" accept=".json" hidden>
 </div><p id="projectStatus" role="status"></p>`;
function note(en,zh){$('projectStatus').textContent=tr(en,zh);}
function catalog(){
  $('catalog').replaceChildren(...library.map((item,i)=>new Option(item.name,i)));
  $('openProject').disabled=$('removeProject').disabled=!library.length;
}
catalog();
note('Load or import replaces settings and clears samples. Scores stay local.','加载或导入将替换当前设置并清空采样，得分保留在本机。');
function config(){
  const {completed:omit,...settings}=snapshot();
  return structuredClone({version:1,name:$('projectName').value.trim()||active,...settings});
}
function saveList(items){
  try{
    localStorage.setItem(projectKey,JSON.stringify(items));library=items;catalog();
    note('Project list updated','项目列表已更新');
  }catch{note('Storage unavailable. Export JSON instead.','本地存储不可用，请导出 JSON。');}
}
$('saveProject').onclick=()=>{const p=config();try{validateProject(p);saveList([p,...library]);}catch{invalid();}};
$('removeProject').onclick=()=>{
  const i=$('catalog').selectedIndex;
  if(confirm(tr('Delete project ','删除项目 ')+library[i].name+'?'))saveList(library.filter((_,n)=>n!==i));
};
function validateProject(p){
  function check(ok){if(!ok)throw Error('Invalid project');}
  function numeric(x){
    check((typeof x==='string'||typeof x==='number')&&x!==''&&Number.isFinite(+x));
    return +x;
  }
  check(p.version===1&&typeof p.name==='string'&&p.name.length<=48&&typeof p.active==='string'&&Object.hasOwn(metrics,p.active));
  check(Array.isArray(p.values)&&p.values.length===env.length);
  check(['wrong','untried','correct'].includes(p.wireState)&&typeof p.echoMissing==='boolean');
  const clean={active:p.active,wireState:p.wireState,echoMissing:p.echoMissing,rules:{},cables:{},pins:{},completed,
    values:p.values.map((x,i)=>{
      const n=numeric(x);check(n>=+$(env[i]).min&&n<=+$(env[i]).max);return n;
    })};
  for(const [id,keys] of Object.entries(metrics)){
    const wire=p.cables[id],r=p.rules[id];
    if(wire!==undefined){
      check(Array.isArray(wire)&&wire.length===parts(id).length&&wire.every(n=>Number.isInteger(n)&&n>=-1&&n<targets.length));
      clean.cables[id]=wire;
    }
    if(p.pins?.[id])clean.pins[id]=String(numeric(p.pins[id]));
    if(!r||!keys.length)continue;
    check(keys.includes(r.metric)&&['gt','lt'].includes(r.op));
    const next={metric:r.metric,op:r.op,values:{...defaults},bands:{},bright:numeric(r.bright)};
    check(next.bright>=0&&next.bright<=2000);
    for(const k of keys){
      const field=$('env'+k[0].toUpperCase()+k.slice(1));
      const v=numeric(r.values[k]),b=numeric(r.bands?.[k]??0);
      check(v>=+field.min&&v<=+field.max&&b>=0&&b<=+field.max- +field.min);
      next.values[k]=String(v);next.bands[k]=String(b);
    }
    clean.rules[id]=next;
  }
  return clean;
}
function loadConfig(p){
  if(tourSaved)return;
  const settings=validateProject(p);
  if(rows.length&&!confirm(tr('Replace settings and clear samples?','替换设置并清空采样？')))return;
  restore(settings);$('projectName').value=p.name;
  clearSamples(false);chooseSensor(active);showTasks();
  note('Configuration loaded','已加载实验配置');
}
function invalid(){note('Check the project format and numeric settings.','请检查项目格式与数值设置。');}
$('openProject').onclick=()=>{try{loadConfig(structuredClone(library[$('catalog').selectedIndex]));}catch{invalid();}};
$('exportProject').onclick=()=>{
  const data=config();
  try{validateProject(data);}catch{return invalid();}
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.download='PinLab-'+data.name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('importProject').onclick=()=>$('upload').click();
$('upload').onchange=async()=>{
  const file=$('upload').files[0];$('upload').value='';
  if(!file)return;
  if(file.size>65536)return invalid();
  try{loadConfig(JSON.parse(await file.text()));}catch{invalid();}
};
