const metrics={dht22:['temp','hum'],ldr:['light'],hcsr04:['dist'],pir:[],combo:['temp']};
const defaults={temp:30,hum:70,light:1000,dist:50};
const env=['envTemp','envHum','envLight','envDist'];
const signals={dht22:['DATA',4],ldr:['AO',34],pir:['OUT',27],hcsr04:['ECHO',18],combo:['AO',34]};
const challenges=[
 ['Check DHT22 DATA on GPIO 4','检查 DHT22 的 DATA 接线（GPIO 4）'],
 ['Fix HC-SR04 ECHO voltage','为 HC-SR04 的 ECHO 正确降压'],
 ['Trigger distance < 50 cm','触发距离低于 50 cm 的报警'],
 ['Test a missing echo','模拟一次回波丢失'],
 ['Trigger temperature > 30 °C AND light < 500 lux','触发温度高于 30 °C 且光照低于 500 lux 的联合报警']
];
const storageKey='pinlab:v2';
let rules={},pins={},completed=challenges.map(()=>false),rows=[],paused=false,last;
function snapshot(){
  return {active,wireState,echoMissing,cables,rules,pins,completed,values:env.map(id=>$(id).value)};
}
function persist(){
  if(tourSaved)return;
  try{
    localStorage.setItem(storageKey,JSON.stringify(snapshot()));
    $('saved').textContent=tr('Saved on this device','已保存在本机');
  }catch{$('saved').textContent=tr('Session only','仅本次会话有效');}
}
function restore(data){
  if(!data||!Object.hasOwn(metrics,data.active)||!Array.isArray(data.values))return;
  active=data.active;
  cables=data.cables||{};
  wireState=['correct','wrong'].includes(data.wireState)?data.wireState:'untried';
  echoMissing=wireState==='correct'&&data.echoMissing===true;
  rules=data.rules||{};pins=data.pins||{};
  completed=challenges.map((_,i)=>data.completed?.[i]===true);
  env.forEach((id,i)=>$(id).value=data.values[i]);
}
function wireBlocked(){return active==='hcsr04'&&wireState!=='correct';}
function echoTimeout(){return active==='hcsr04'&&echoMissing&&!wireBlocked();}
function distanceValid(){return wireState==='correct'&&!echoMissing&&wired('hcsr04');}
function rule(){
  const metric=metrics[active][0];
  return rules[active]??={metric,op:active==='hcsr04'?'lt':'gt',values:{...defaults},bright:500};
}
function validRule(){
  const input=$('alarmThreshold'),b=band();
  const release=input.valueAsNumber+(rule().op==='gt'?-b:b);
  return active==='pir'||(b>=0&&release>=+input.min&&release<=+input.max&&$('alarmThreshold').value!==''&&$('alarmThreshold').validity.valid&&
    (active!=='combo'||($('bright').value!==''&&$('bright').validity.valid)));
}
function syncAlarm(){
  const r=rule(),allowed=metrics[active],metric=$('alarmMetric'),input=$('alarmThreshold');
  for(const o of metric.options)o.disabled=!allowed.includes(o.value);
  metric.disabled=input.disabled=$('alarmOp').disabled=!allowed.length;
  $('bands').hidden=!allowed.length;
  $('band').value=r.bands?.[r.metric]??0;
  $('joint').hidden=active!=='combo';
  metric.value=r.metric||'';
  $('alarmOp').value=r.op;
  $('bright').value=r.bright;
  input.value=r.values[r.metric]??'';
  if(!allowed.length){$('limits').textContent=tr('Motion triggers the alarm','检测到运动即报警');return;}
  const source=$('env'+r.metric[0].toUpperCase()+r.metric.slice(1));
  input.min=source.min;input.max=source.max;
  $('limits').textContent=tr('Range ','范围 ')+source.min+' … '+source.max+' '+PLOTS[r.metric].unit;
}
function diagnose(){
  const [signal,pin]=signals[active],chosen=pins[active],out=$('diagnosis');
  $('pin').replaceChildren(new Option(signal+tr(' → Choose GPIO',' → 选择引脚'),''),
    ...[4,18,26,27,34].map(n=>new Option(signal+' → GPIO '+n,n)));
  $('pin').value=chosen||'';
  $('pin').disabled=wireBlocked();
  const wrong=chosen&&+chosen!==pin;
  out.className=wrong?'wiring-note error':'wiring-note ok';
  out.textContent=wireBlocked()?tr('Resolve the ECHO voltage first.','请先解决 ECHO 电压问题。'):
    !chosen?tr('Separate pin quiz. Use the gold terminals to rewire.','独立引脚练习。请用上方金色端子更改实际仿真接线。'):
    wrong?signal+tr(' mismatch. ',' 接错。')+(+chosen===26?tr('GPIO 26 is reserved for alarms. ','GPIO 26 已用于报警。 '):'')+
      tr('The sketch expects GPIO ','程序指定的是 GPIO ')+pin:tr('✓ Matches the sketch','✓ 与程序一致');
  if(wired()&&active==='dht22'&&+chosen===4)award(0);
}
function chooseSensor(id){
  if(active!==id)held=false;
  active=id;renderSensors();renderWiring();renderWiringLab();syncAlarm();diagnose();refresh();
}
function setWireState(next){
  wireState=next;
  if(next!=='correct')echoMissing=false;
  else award(1);
  renderWiringLab();board();diagnose();refresh();
}
$('wireDirect').onclick=()=>setWireState('wrong');
$('wireShift').onclick=()=>setWireState('correct');
$('echoToggle').onclick=()=>{
  echoMissing=!echoMissing;
  if(echoMissing)award(3);
  renderWiringLab();refresh();
};
$('pin').onchange=()=>{pins[active]=$('pin').value;diagnose();persist();};
function award(i){
  if(tourSaved||completed[i])return;
  completed[i]=true;showTasks();persist();
}
function showTasks(){
  $('score').textContent=completed.filter(Boolean).length*20+'/100';
  $('tasks').replaceChildren(...challenges.map(([en,cn],i)=>{
    const item=document.createElement('li');
    item.textContent=(completed[i]?'✓ ':'')+tr(en,cn);
    if(completed[i])item.className='done';
    return item;
  }));
}
function alarmState(r){
  if(!wired()||wireBlocked()||echoTimeout()||!validRule())return held=false;
  if(active==='pir')return r.motion;
  const {metric,op}=rule(),th=$('alarmThreshold').valueAsNumber;
  const edge=th+(held?(op==='gt'?-band():band()):0);
  return held=(op==='gt'?r[metric]>edge:r[metric]<edge)&&(active!=='combo'||r.light<$('bright').valueAsNumber);
}
function display(r){
  $('tempVal').textContent=`(${$('envTemp').value} °C)`;
  $('humVal').textContent=`(${$('envHum').value} %RH)`;
  $('lightVal').textContent=`(${$('envLight').value} lux)`;
  $('distVal').textContent=`(${$('envDist').value} cm)`;
  $('readings').innerHTML=[
    ['Temperature',r.temp.toFixed(1),'°C'],['Humidity',r.hum.toFixed(0),'%RH'],
    ['Light',Math.round(r.light),'lux'],['Distance',!distanceValid()?'—':r.dist.toFixed(0),echoMissing?'timeout':wireState!=='correct'?'':'cm']
  ].map(x=>`<div class="reading"><div class="name">${x[0]}</div><div class="value">${x[1]} <span class="unit">${x[2]}</span></div></div>`).join('')
   +`<div class="reading" style="display:none"></div>`;
  const on=alarmState(r),box=$('alarmBox');
  box.className='alarm'+(on?' on':'');
  if(!wired()&&!wireBlocked()){
    box.className='alarm fault';box.textContent=tr('Check the wiring. Sampling and export paused.','请检查接线，当前实验暂停采样和导出。');
    for(const k of PLOTS_FOR[active]){
      const tile=$('readings').children[['temp','hum','light','dist'].indexOf(k)];
      if(tile)tile.querySelector('.value').textContent='—';
    }
  }
  else if(wireBlocked()){box.className='alarm';box.textContent='Distance and alarm paused until the ECHO connection is valid.';}
  else if(echoTimeout()){box.className='alarm fault';box.textContent='⚠ Measurement timeout: no echo received. There is no distance reading; the distance alarm was not evaluated.';}
  else if(active==='pir')box.textContent=on?'⚠ Motion detected · GPIO 26 alarm active':'✓ No motion · PIR alarm off';
  else if(!validRule())box.textContent='Enter a valid alarm threshold to enable the alarm and export code.';
  else box.textContent=on?`⚠ ALARM: ${$('alarmMetric').value} ${$('alarmOp').value==='gt'?'above':'below'} ${$('alarmThreshold').valueAsNumber} — GPIO 26 alarm active`:'✓ Selected sensor is within the configured range';
  drawChart();
  if(chinese&&on&&active!=='pir')box.textContent='⚠ 报警 · '+$('alarmMetric').selectedOptions[0].textContent+(rule().op==='gt'?' > ':' < ')+$('alarmThreshold').value+' · GPIO 26';
  if(on&&band()>0){
    const rValue=r[rule().metric],threshold=$('alarmThreshold').valueAsNumber;
    if(rule().op==='gt'?rValue<=threshold:rValue>=threshold)
      box.textContent=tr('⚠ Alarm held · ','⚠ 回差保持报警 · ')+$('bandHint').textContent;
  }
  if(on&&active==='combo')box.textContent+=' · lux < '+$('bright').value;
  if(on&&active==='hcsr04'&&rule().op==='lt'&&+rule().values.dist===50)award(2);
  if(on&&active==='combo'&&rule().op==='gt'&&+rule().values.temp===30&&+rule().bright===500)award(4);
  $('limits').classList.toggle('bad',!validRule());
  translate();
}
function refresh(){
  bandHint();last=readings();renderCode();display(last);persist();
}
function sample(){
  t+=0.5;
  if($('scenario').disabled){
    heatStep++;
    $('envTemp').value=Math.min(42,24+heatStep*1.2);
    $('envHum').value=Math.max(25,55-heatStep*1.5);
    if(heatStep>=16)stopHeat();
    persist();
  }
  if(Math.random()<.012)motionUntil=t+3;
  last=readings();
  const missing=k=>!wired()&&PLOTS_FOR[active].includes(k);
  for(const k of Object.keys(history)){
    history[k].push(missing(k)||(k==='dist'&&!distanceValid())?null:Number(last[k]));
    if(history[k].length>120)history[k].shift();
  }
  const status=!wired('hcsr04')||wireState!=='correct'?'blocked':echoMissing?'timeout':'ok';
  const value=(k,d)=>missing(k)?'':last[k].toFixed(d);
  rows.push([t,active,value('temp',2),value('hum',2),value('light',1),
    distanceValid()?last.dist.toFixed(2):'',status,missing('motion')?'':+last.motion,
    !wired()||wireBlocked()||echoTimeout()||!validRule()?'NA':+alarmState(last)]);
  if(rows.length>120)rows.shift();
  if(!paused)serial();
  display(last);
}
function serial(){
  $('serial').textContent=rows.slice(-20).map(([sec,id,c,h,l,d,status,m,a])=>
    sec+'s '+id+' '+c+'°C '+h+'% '+l+'lx '+(d?d+'cm':status)+' PIR='+m+' AL='+a).join('\n');
  $('serial').scrollTop=$('serial').scrollHeight;
}
$('pause').onclick=()=>{
  paused=!paused;
  $('pause').textContent=paused?tr('Resume display','继续显示'):tr('Pause display','暂停显示');
  if(!paused)serial();
};
$('csv').onclick=()=>{
  const a=document.createElement('a');
  const csv=['seconds,sensor,temp_C,humidity_pct,light_lux,distance_cm,echo,motion,alarm',...rows.map(r=>r.join(','))].join('\r\n');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download='pinlab.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('alarmMetric').oninput=()=>{held=false;rule().metric=$('alarmMetric').value;syncAlarm();refresh();};
for(const id of ['alarmOp','alarmThreshold','bright']){
  $(id).oninput=()=>{
    const r=rule();
    held=false;r.op=$('alarmOp').value;r.values[r.metric]=$('alarmThreshold').value;r.bright=$('bright').value;
    refresh();
  };
}
for(const id of env)$(id).oninput=refresh;
$('motion').onclick=()=>{motionUntil=t+3;chooseSensor('pir');};
function stopHeat(){$('scenario').disabled=false;}
$('scenario').onclick=()=>{
  if(!['dht22','combo'].includes(active))chooseSensor('dht22');
  $('scenario').disabled=true;
  heatStep=0;
};
window.addEventListener('resize',drawChart);
