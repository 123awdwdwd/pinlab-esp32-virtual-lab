const targets=['3V3','5V','GPIO 4','GPIO 5','GPIO 18','GPIO 27','GPIO 34','GND'];
let cables={},pick=null;
const parts=id=>SENSORS.find(s=>s.id===id).pins;
const expected=id=>parts(id).map(([,pin])=>targets.indexOf(pin.replace('Shift → ','')));
function links(id){
  const saved=cables[id];
  return Array.isArray(saved)?expected(id).map((_,i)=>Number.isInteger(saved[i])&&targets[saved[i]]?saved[i]:-1):expected(id);
}
function wired(id=active){
  const actual=links(id);
  return expected(id).every((n,i)=>actual[i]===n);
}
function changeLinks(values){
  cables[active]=values;
  board();diagnose();refresh();
}
function board(){
  pick=null;
  const pins=parts(active),actual=links(active),goal=expected(active);
  const y=i=>96+i*60,port=i=>42+i*40;
  const jack=(x,y,label,kind,i)=>`<g data-${kind}="${i}" tabindex="0" role="button" aria-label="${label}" transform="translate(${x} ${y})">
    <rect x="-19" y="-19" width="38" height="38" fill="transparent"/>
    <circle r="10" fill="#d3a553" stroke="#fff2bf"/><circle r="5" fill="#121a24"/>
    <text x="${kind==='from'?-19:18}" y="5" text-anchor="${kind==='from'?'end':'start'}">${label}</text></g>`;
  const paths=actual.map((n,i)=>{
    if(n<0)return '';
    const color=n!==goal[i]?'#fb7185':['#fbbf24','#22d3ee','#a78bfa','#94a3b8'][i];
    return `<path d="M136 ${y(i)} C228 ${y(i)},228 ${port(n)},316 ${port(n)}" stroke="${color}" fill="none" stroke-width="4"/>`;
  }).join('');
  $('wiring').innerHTML=`<svg viewBox="0 0 536 366" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="metal"><stop stop-color="#788597"/><stop offset=".46" stop-color="#e1e7ec"/><stop offset="1" stop-color="#96a1b2"/></linearGradient></defs>
    <rect x="6" y="45" width="146" height="274" rx="12" fill="#123c54" stroke="#47839e"/>
    <text x="79" y="68" text-anchor="middle">${SENSORS.find(s=>s.id===active).name}</text>
    <rect x="296" y="10" width="230" height="338" rx="12" fill="#12332e" stroke="#458578"/>
    <rect x="398" y="28" width="100" height="153" fill="#18272f"/>
    <path d="M399 70 V39 h12 v22 h14 V39 h14 v22 h14 V39 h14 v22 h15 V39" stroke="#dba960" stroke-width="4" fill="none"/>
    <rect x="398" y="76" width="100" height="105" rx="4" fill="url(#metal)"/>
    <g style="fill:#263546" text-anchor="middle"><text x="443" y="120">ESP32</text><text x="443" y="141">WROOM</text></g>
    <rect x="421" y="209" width="45" height="44" fill="#10151b" stroke="#657080"/>
    <circle cx="400" cy="220" r="5" fill="${wired()&&!wireBlocked()?'#2dd4bf':'#fb7185'}"/>
    <rect x="413" y="313" width="60" height="44" rx="5" fill="url(#metal)"/>
    <rect x="422" y="344" width="42" height="8" rx="4" fill="#192329"/>
    ${[411,481].map(x=>`<circle cx="${x}" cy="288" r="11" stroke="#bac2ce" fill="#20242c"/>`).join('')}
    ${paths}<path id="lead" stroke="#2dd4bf" fill="none" stroke-width="3" pointer-events="none"/>
    ${pins.map(([name],i)=>jack(136,y(i),name==='ECHO'?'ECHO ⇢ 3V3':name,'from',i)).join('')}
    ${targets.map((label,i)=>jack(316,port(i),label,'to',i)).join('')}</svg>`;
  const bad=actual.findIndex((n,i)=>n!==goal[i]);
  $('wireStatus').textContent=wireBlocked()?tr('Complete the voltage challenge first.','请先完成电平转换挑战。'):bad<0?
    tr('✓ All connections match the sketch','✓ 接线与程序一致'):
    pins[bad][0]+(actual[bad]<0?tr(' disconnected',' 未连接'):tr(' mismatch',' 接错'))+' → '+targets[goal[bad]];
  $('wireStatus').className=bad<0?'ok':'error';
  $('clear').disabled=$('preset').disabled=wireBlocked();
}
function selectContact(el){
  if(!el)return;
  if(el.hasAttribute('data-from')){
    pick=+el.dataset.from;
    $('wireStatus').textContent=parts(active)[pick][0]+tr(' → select destination',' → 请选择目标端子');
  }else if(pick!==null){
    const next=links(active);next[pick]=+el.dataset.to;changeLinks(next);
  }
}
const panel=$('wiring');
panel.onpointerdown=e=>{
  const src=e.target.closest('[data-from]');
  if(!src)return;
  selectContact(src);panel.setPointerCapture(e.pointerId);
};
panel.onpointermove=e=>{
  if(pick===null||!panel.hasPointerCapture(e.pointerId))return;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(panel.firstChild.getScreenCTM().inverse());
  $('lead').setAttribute('d','M136 '+(96+60*pick)+' L'+pt.x+' '+pt.y);
};
panel.onpointerup=e=>{
  $('lead')?.removeAttribute('d');
  selectContact(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-to]'));
};
panel.onpointercancel=()=>board();
panel.onkeydown=e=>{
  if(['Enter',' '].includes(e.key)){e.preventDefault();selectContact(e.target.closest('g[role]'));}
};
$('clear').onclick=()=>changeLinks(parts(active).map(()=>-1));
$('preset').onclick=()=>changeLinks(expected(active));
$('clear').textContent=tr('Clear wires','清空接线');
$('preset').textContent=tr('Restore wiring','恢复接线');
$('instructions').textContent=tr('Drag a gold terminal to the board or tap both ends. Simplified layout, not a physical pin map.','从金色端子拖到开发板，或依次点击两端。示意布局，实际引脚位置以板卡为准。');

const faults=[
 [tr('Open DATA line','DATA 断线'),tr('Reconnect DATA','重新连接 DATA'),tr('No frames arrive with an open data line. Check continuity first.','数据线断开时收不到帧，优先检查连接。')],
 [tr('Constant bias','固定偏差'),tr('Recalibrate offset','校准零点偏差'),tr('The reading stayed 8 °C high at every setpoint. Compare at several temperatures.','各温度点都高出 8 °C，建议多点对照校准。')],
 [tr('Interference','信号干扰'),tr('Remove interference','移除干扰源'),tr('The setpoint was steady while the readings jumped. Compare repeated samples.','环境稳定但读数跳动，建议连续采样比较。')],
 [tr('Frozen output','输出冻结'),tr('Restart sensor','重启传感器'),tr('The output stayed at 19 °C when the temperature changed. Check for stale samples.','环境变化时仍保持 19 °C，检查是否重复读取旧数据。')]
];
let problem=null,attempts,startTime;
function trace(){
  const v=+$('testTemp').value;
  $('testLabel').textContent=tr('Reference temperature ','参考温度 ')+v+' °C';
  $('trace').textContent=[-6,3,-1,8,-4].map((d,i)=>{
    const measured=problem===null?v:['—',v+8,v+d,19][problem];
    return 'T+'+i*2+'s   DATA   '+measured+' °C';
  }).join('\n');
}
$('caseTitle').textContent=tr('Fault lab · DHT22','故障排查 · DHT22');
$('brief').textContent=tr('Independent simulation. Change the reference temperature and compare five samples. Each failed check costs 10 points.','独立模拟实验。改变参考温度，对比五次采样。每次答错扣 10 分。');
$('newCase').textContent=tr('Start random fault','随机出题');
$('causeLabel').textContent=tr('Diagnosis','判断故障');
$('fixLabel').textContent=tr('Repair','选择修复措施');
$('verify').textContent=tr('Apply and verify','执行并验证');
$('testTemp').oninput=trace;
$('newCase').onclick=()=>{
  problem=Math.floor(Math.random()*faults.length);attempts=0;startTime=Date.now();
  $('caseBody').hidden=false;$('verify').disabled=false;$('result').textContent='';
  ['cause','fix'].forEach((id,j)=>{
    const choices=faults.map((f,i)=>new Option(f[j],i));
    if(j)choices.reverse();
    $(id).replaceChildren(new Option(tr('Select…','请选择…'),''),...choices);
    $(id).disabled=false;
  });
  trace();
};
$('verify').onclick=()=>{
  const cause=$('cause').value,fix=$('fix').value;
  if(!cause||!fix){$('result').textContent=tr('Select both fields.','请完成两项选择。');return;}
  if(+cause!==problem||+fix!==problem){
    attempts++;
    $('result').textContent=+cause===problem?tr('Diagnosis correct. Try a different repair.','定位正确，请重新选择修复措施。'):tr('Review the samples at another temperature.','定位有误，请换一个温度观察。');
    return;
  }
  const f=faults[problem];
  $('result').textContent='✓ '+f[0]+' → '+f[1]+' · '+Math.round((Date.now()-startTime)/1000)+' s · '+Math.max(0,100-10*attempts)+'/100 · '+f[2];
  problem=null;trace();
  $('cause').disabled=$('fix').disabled=$('verify').disabled=true;
};

$('shortcuts').innerHTML=`<a href="#bench">${tr('Wiring','接线板')}</a>
<a href="#trouble">${tr('Fault lab','故障排查')}</a>
<button class="tour-primary" id="print">${tr('Report · Print / PDF','实验报告 · 打印 / PDF')}</button>`;
function buildReport(){
  const root=$('report');
  root.replaceChildren();
  function add(tag,text){
    const el=document.createElement(tag);el.textContent=text;root.append(el);return el;
  }
  const name=SENSORS.find(s=>s.id===active).name;
  add('h1','PinLab 2.0 · '+name);
  add('p',new Date().toLocaleString()+' · '+tr('Simulation · Tasks ','仿真实验 · 任务得分 ')+$('score').textContent);
  add('h2',tr('Connections and signal history','接线与信号历史'));
  const figures=add('div','');
  const chart=new Image();chart.src=$('chart').toDataURL();
  if(!wireBlocked())figures.append(panel.firstChild.cloneNode(true));
  figures.append(chart);
  add('p',$('wireStatus').textContent+' · '+$('chartLegend').textContent);
  add('h2',tr('Recent samples for this experiment','本实验最近采样'));
  const data=rows.filter(r=>r[1]===active);
  const table=add('table','');
  [['s','°C','%RH','lux','cm','ECHO','PIR','AL'],...data.slice(-8).map(([sec,id,...rest])=>[sec,...rest])].forEach(values=>{
    const row=table.insertRow();
    for(const v of values)row.insertCell().textContent=v===''?'—':v;
  });
  add('h2',tr('Observations','实验结论'));
  add('p',tr('Current status · ','当前状态 · ')+$('alarmBox').textContent);
  add('p',tr('Samples / alarms / unavailable','采样数 / 报警次数（按采样点） / 无法判断')+' · '+[data.length,data.filter(r=>r[8]===1).length,data.filter(r=>r[8]==='NA').length].join(' / '));
  add('p',tr('Chart shows the selected '+windowSize()+' s window across modes. Table uses only this mode. Settings may have changed.','图表显示跨模式最近 '+windowSize()+' 秒仿真历史，表格仅列当前模式，期间配置可能发生变化。'));
  if($('result').textContent.startsWith('✓'))add('p',tr('Separate fault lab · ','独立故障实验 · ')+$('result').textContent);
}
window.addEventListener('beforeprint',buildReport);
$('print').onclick=()=>{buildReport();window.print();};
window.addEventListener('afterprint',()=>$('report').replaceChildren());
