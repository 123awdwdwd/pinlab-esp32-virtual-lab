const tourSteps=[
  {title:'Try a direct connection',hint:'The HC-SR04 ECHO pin outputs 5 V. What happens if we wire it straight to an ESP32 input?',label:'Try direct ECHO'},
  {title:'Fix the wiring and move the obstacle',hint:'Add a level shifter, then test a 25 cm obstacle against a 50 cm threshold.',label:'Fix wiring · test at 25 cm'},
  {title:'Simulate a missing echo',hint:'The wiring stays correct, but the sensor receives no echo. Compare this with the distance alarm from step 2.',label:'Simulate no echo'}
];
let tourStep=-1,tourSaved=null;
function tourView(message=''){
  const finished=tourStep>=tourSteps.length;
  const step=tourSteps[tourStep];
  $('tourProgress').textContent=finished?'3 / 3 complete':'Step '+(tourStep+1)+' of 3';
  $('tourStepTitle').textContent=finished?'Distance alarm and timeout are different':step.title;
  $('tourHint').textContent=finished?'A valid close reading triggers an alarm. A missing reading triggers a timeout instead.':step.hint;
  $('tourEvidence').textContent=message;
  $('tourNext').textContent=finished?'Replay demo':step.label;
}
function beginTour(){
  stopHeat();
  if(!tourSaved)tourSaved={state:structuredClone(snapshot()),t,history,rows,motionUntil,paused,held,frozen,cursor,last,speed:$('speed').value,span:$('span').value,serial:$('serial').textContent};
  frozen=held=false;cursor=null;$('speed').value='1';$('projects').hidden=true;
  rows=[];history={temp:[],hum:[],light:[],dist:[],motion:[]};t=motionUntil=0;
  paused=false;$('pause').textContent='Pause display';serial();
  cables={};rules={};pins={};wireState='untried';echoMissing=false;tourStep=0;
  $('envDist').value=86;chooseSensor('hcsr04');
  playback();$('tourPanel').hidden=false;$('tourStart').hidden=true;tourView();translate();$('tourNext').focus();
}
$('tourStart').onclick=beginTour;
$('tourNext').onclick=()=>{
  if(tourStep>=3)return beginTour();
  delete rules.hcsr04;chooseSensor('hcsr04');
  echoMissing=tourStep===2;
  if(tourStep===1)$('envDist').value=25;
  setWireState(tourStep===0?'wrong':'correct');
  tourStep++;
  tourView(['','Direct ECHO blocked: 5 V exceeds the ESP32 GPIO rating. Distance and export are paused.',
    'A valid reading near 25 cm is below 50 cm, so the distance alarm is now active.',
    'No echo: the reading is missing, not 0 cm. PinLab shows a timeout instead of a distance alarm.'][tourStep]);
  translate();
};
$('tourExit').onclick=()=>{
  stopHeat();
  const old=tourSaved;
  restore(old.state);({t,history,rows,motionUntil,paused}=old);
  $('serial').textContent=old.serial;$('pause').textContent=paused?'Resume display':'Pause display';
  $('projects').hidden=false;$('speed').value=old.speed;$('span').value=old.span;
  ({frozen,cursor}=old);
  tourSaved=null;tourStep=-1;
  renderSensors();renderWiring();renderWiringLab();syncAlarm();diagnose();
  held=old.held;last=old.last;bandHint();renderCode();display(last);showTasks();playback();
  $('tourPanel').hidden=true;$('tourStart').hidden=false;$('tourStart').focus();
};
try{restore(JSON.parse(localStorage.getItem(storageKey)));}catch{}
showTasks();chooseSensor(active);sample();playback();
