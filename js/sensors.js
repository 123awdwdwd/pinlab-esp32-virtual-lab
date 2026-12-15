const SENSORS=[
 {id:'dht22',name:'DHT22',desc:'Temperature + humidity · GPIO 4',color:'#2dd4bf',pins:[['VCC','3V3'],['DATA','GPIO 4'],['GND','GND']]},
 {id:'hcsr04',name:'HC-SR04',desc:'Ultrasonic distance · GPIO 5 / 18',color:'#60a5fa',pins:[['VCC','5V'],['TRIG','GPIO 5'],['ECHO','Shift → GPIO 18'],['GND','GND']]},
 {id:'ldr',name:'LDR Module',desc:'Ambient light · GPIO 34 (ADC)',color:'#fbbf24',pins:[['VCC','3V3'],['AO','GPIO 34'],['GND','GND']]},
 {id:'pir',name:'PIR HC-SR501',desc:'Motion detection · GPIO 27',color:'#f87171',pins:[['VCC','5V'],['OUT','GPIO 27'],['GND','GND']]}
];
SENSORS.push({id:'combo',name:'DHT22 + LDR',desc:'Temperature AND light · GPIO 4 / 34',color:'#c4a4ff',
 pins:[['VCC ×2','3V3'],['DATA','GPIO 4'],['AO','GPIO 34'],['GND ×2','GND']]});
let active='dht22', t=0, history={temp:[],hum:[],light:[],dist:[],motion:[]}, motionUntil=0, wireState='untried', echoMissing=false;
const $=id=>document.getElementById(id);
const noise=a=>(Math.random()-.5)*2*a;

function renderSensors(){
  $('sensors').innerHTML=SENSORS.map(s=>`<button class="sensor ${s.id===active?'active':''}" data-id="${s.id}">
    <span class="dot" style="background:${s.color}"></span><span><b>${s.name}</b><small>${s.desc}</small></span></button>`).join('');
  document.querySelectorAll('.sensor').forEach(b=>b.onclick=()=>{chooseSensor(b.dataset.id);});
}
function renderWiringLab(){
  $('wiringLab').hidden=active!=='hcsr04';
  $('envDist').disabled=wireState!=="correct"||echoMissing;
  $('echoControls').hidden=active!=='hcsr04'||wireBlocked();
  $('echoToggle').setAttribute('aria-pressed',String(echoMissing));
  $('echoToggle').textContent=echoMissing?'Restore echo':'Simulate no echo';
  $('wireDirect').setAttribute('aria-pressed',String(wireState==='wrong'));
  $('wireShift').setAttribute('aria-pressed',String(wireState==='correct'));
  const feedback=$('wireFeedback');
  feedback.dataset.state=wireState;
  feedback.textContent={
    untried:'Choose a connection to unlock distance readings and sketch export.',
    wrong:'Blocked: the 5 V ECHO output exceeds the ESP32 GPIO rating. Use a level shifter before GPIO 18 and share ground.',
    correct:'Connection accepted. Change Obstacle distance to see the reading and alarm react, then download the sketch.'
  }[wireState];
  $('wiring').hidden=wireBlocked();
  $('wiringNote').hidden=wireBlocked();
}
function renderWiring(){
  const s=SENSORS.find(x=>x.id===active);
  const cn={dht22:'裸传感器请按数据手册为 DATA 接上拉电阻，模块可能已内置。',hcsr04:'ECHO 输出 5 V，接入 GPIO 18 前请转换到 3.3 V，并共地。',ldr:'使用兼容 3.3 V 的模块，检查 AO 电压。照度为未校准估算值。',pir:'请确认模块供电要求以及 OUT 为 3.3 V 逻辑。',combo:'使用 3.3 V 光敏模块和带上拉的 DHT22 模块，并共地。'};
  const notes={
    combo:'Use a 3.3 V LDR module and a DHT22 module with a DATA pull-up. Share ground.',
    dht22:'For a bare DHT22, add a DATA-to-3.3 V pull-up per its datasheet (typically 4.7–10 kΩ); modules may already include it.',
    hcsr04:'Do not connect ECHO directly: it outputs 5 V. Use a 5 V-to-3.3 V unidirectional level shifter on ECHO before GPIO 18, with a shared ground. Verify your module and board pinout.',
    ldr:'Power only a 3.3 V-compatible module at 3.3 V and verify that AO stays in the board’s allowed input range; the lux estimate is not calibrated.',
    pir:'Check the module’s power requirements and verify OUT is 3.3 V logic before wiring it to GPIO 27.'
  };
  $('wiringNote').textContent=notes[s.id]+' GPIO 26 is an alarm logic output: use an appropriate driver/module rather than powering a buzzer directly from the pin.';
  if(chinese)$('wiringNote').textContent=cn[active]+' GPIO 26 仅输出报警逻辑，请使用驱动模块。';
  const rows=s.pins.map((p,i)=>`<g><circle cx="150" cy="${69+i*37}" r="6" fill="${s.color}"/>
    <text x="101" text-anchor="end" y="${74+i*37}" fill="#e6edf3" font-size="14">${p[0]}</text>
    <path d="M156 ${69+i*37} C 230 ${69+i*37}, 250 ${69+i*37}, 320 ${69+i*37}" stroke="${s.color}" fill="none" stroke-width="2.5"/>
    <circle cx="326" cy="${69+i*37}" r="6" fill="#e6edf3"/>
    <text x="342" y="${74+i*37}" fill="#e6edf3" font-size="14">${p[1]}</text></g>`).join('');
  $('wiring').innerHTML=`<svg width="520" height="230" viewBox="0 0 520 230">
    <rect x="20" y="25" width="130" height="180" rx="14" fill="#1c2330" stroke="#2a3342"/>
    <text x="85" y="48" text-anchor="middle" fill="#8b98a9" font-size="13">${s.name}</text>
    <rect x="330" y="15" width="150" height="200" rx="14" fill="#10251f" stroke="#1f5c50"/>
    <text x="405" y="40" text-anchor="middle" fill="#2dd4bf" font-size="14" font-weight="bold">ESP32</text>${rows}</svg>`;
}
function readings(){
  const temp=+$('envTemp').value+Math.sin(t/9)*0.4+noise(.15);
  const hum=Math.min(99,Math.max(1,+$('envHum').value+Math.cos(t/11)*1.5+noise(.6)));
  const light=Math.max(0,+$('envLight').value*(1+Math.sin(t/7)*.05)+noise(12));
  const dist=Math.max(2,+$('envDist').value+noise(1.2));

  return {temp,hum,light,dist,motion:t<motionUntil};
}
const PLOTS={
  temp:{name:'Temperature',unit:'°C',color:'#2dd4bf',min:-10,max:50},
  hum:{name:'Humidity',unit:'%RH',color:'#60a5fa',min:0,max:100},
  light:{name:'Light (estimated)',unit:'lux',color:'#fbbf24',min:0,max:2200},
  dist:{name:'Distance',unit:'cm',color:'#60a5fa',min:0,max:320},
  motion:{name:'Motion',unit:'state',color:'#f87171',min:0,max:1}
};
const PLOTS_FOR={dht22:['temp','hum'],hcsr04:['dist'],ldr:['light'],pir:['motion']};
PLOTS_FOR.combo=['temp','light'];
