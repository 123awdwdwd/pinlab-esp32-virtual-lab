function codeFor(){
  if(wireBlocked()||!wired())return null;
  const allowed=metrics[active];
  const m=allowed.includes($('alarmMetric').value)?$('alarmMetric').value:(allowed[0]||'motion');
  const th=$('alarmThreshold').valueAsNumber,op=$('alarmOp').value==='gt'?'>':'<';
  if(m!=='motion'&&!validRule())return null;
  const alarmLine=m==='motion'?'// Alarm: motion detected  ->  buzzer on GPIO 26'
                              :`// Alarm: ${m} ${op} ${th}  ->  buzzer on GPIO 26`;
  const head=`// PinLab generated sketch — ${SENSORS.find(s=>s.id===active).name} on ESP32
${alarmLine}${active==='combo'?' (AND lux < '+$('bright').valueAsNumber+')':''}
// GPIO 26 is a logic signal; use a suitable buzzer driver/module.
const int BUZZER = 26;
${band()?'bool alarmOn = false;':''}
`;
  const joint=active==='combo';
  const luxLimit=$('bright').valueAsNumber;
  const variable={light:'lux',dist:'dist',temp:'temp',hum:'hum'}[m];
  const limit=band()?'(alarmOn ? '+(op==='>'?th-band():th+band())+' : '+th+')':th;
  const condition=variable+' '+op+' '+limit+(joint?' && lux < '+luxLimit:'');
  const output=band()?'alarmOn = '+condition+';\n  digitalWrite(BUZZER, alarmOn ? HIGH : LOW);':'digitalWrite(BUZZER, ('+condition+') ? HIGH : LOW);';
  const bodies={
dht22:`#include <DHT.h>
#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);
void setup(){ Serial.begin(115200); dht.begin(); ${joint?"analogReadResolution(12); ":""}pinMode(BUZZER, OUTPUT); }
void loop(){
  float temp = dht.readTemperature();
  float hum  = dht.readHumidity();
  if (isnan(temp) || isnan(hum)) { Serial.println("DHT read failed"); ${band()?"alarmOn = false; ":""}digitalWrite(BUZZER, LOW); delay(2000); return; }
${joint?`  // Uncalibrated light estimate on ADC1
  float lux = analogRead(34) * (2000.0 / 4095.0);
  Serial.println(lux);
`:''}  Serial.printf("Temp %.1f C  Hum %.0f %%\\n", temp, hum);
  ${output}
  delay(2000);
}`,
hcsr04:`#define TRIG 5
#define ECHO 18  // HC-SR04 ECHO is 5 V: level-shift to 3.3 V first.
void setup(){ Serial.begin(115200); pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); pinMode(BUZZER, OUTPUT); }
void loop(){
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long us = pulseIn(ECHO, HIGH, 30000);
  if (us == 0) { Serial.println("No echo (measurement timeout)"); ${band()?"alarmOn = false; ":""}digitalWrite(BUZZER, LOW); delay(200); return; }
  float dist = us * 0.0343 / 2.0;  // cm
  Serial.printf("Distance %.0f cm\\n", dist);
  ${output}
  delay(200);
}`,
ldr:`#define LDR_PIN 34  // ADC1
void setup(){ Serial.begin(115200); analogReadResolution(12); pinMode(BUZZER, OUTPUT); }
void loop(){
  int raw = analogRead(LDR_PIN);            // 0..4095
  float lux = raw / 4095.0 * 2000.0;        // rough estimate, calibrate for your module
  Serial.printf("Light %.0f lux (raw %d)\\n", lux, raw);
  ${output}
  delay(500);
}`,
pir:`#define PIR_PIN 27
void setup(){ Serial.begin(115200); pinMode(PIR_PIN, INPUT); pinMode(BUZZER, OUTPUT); }
void loop(){
  bool motion = digitalRead(PIR_PIN) == HIGH;
  Serial.println(motion ? "Motion detected!" : "No motion");
  digitalWrite(BUZZER, motion ? HIGH : LOW);
  delay(200);
}`};
  return head+bodies[joint?'dht22':active];
}
function renderCode(){
  const code=codeFor(),valid=code!==null;
  $('code').textContent=valid?code:!wired()?tr('Correct the wiring first.','请先修复接线。'):(wireBlocked()?tr('Choose a valid ECHO connection to generate the sketch.','选择正确的 ECHO 接线后生成程序。'):tr('Enter a valid threshold to generate the sketch.','请输入有效阈值后生成程序。'));
  $('copy').disabled=!valid;$('download').disabled=!valid;$('copyStatus').textContent='';
}
$('copy').onclick=async()=>{
  const code=codeFor();if(code===null)return;
  try{await navigator.clipboard.writeText(code);$('copyStatus').textContent='Code copied.';}
  catch{$('copyStatus').textContent='Clipboard unavailable. Download the sketch or select and copy the text.';}
};
$('download').onclick=()=>{
  const code=codeFor();if(code===null)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([code],{type:'text/plain'}));
  a.download='pinlab_'+active+'.ino';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
