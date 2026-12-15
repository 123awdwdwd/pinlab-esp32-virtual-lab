let chinese=false;
try{chinese=localStorage.getItem('pinlab:lang')==='zh';}catch{}
if(location.hash==='#zh'||location.hash==='#en'){
  chinese=location.hash==='#zh';
  try{localStorage.setItem('pinlab:lang',chinese?'zh':'en');}catch{}
}
const tr=(en,zh)=>chinese?zh:en;
document.documentElement.lang=tr('en','zh-CN');
document.getElementById('language').textContent=tr('中文','English');
document.getElementById('language').onclick=()=>{
  try{localStorage.setItem('pinlab:lang',tr('zh','en'));}catch{}
  historyReplaceLanguage();
  location.reload();
};
const translations=new Map(Object.entries(dictionary()));
function translate(){
  if(!chinese)return;
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node=walker.currentNode;
    if(node.parentElement.closest('script,pre,svg,#catalog'))continue;
    const key=node.data.trim(),value=translations.get(key);
    if(value)node.data=node.data.replace(key,value);
  }
}
function dictionary(){return {
'Virtual ESP32 Sensor Lab — wire it, simulate it, ship the code.':'ESP32 虚拟实验室 · 接线、仿真与代码导出',
'No hardware needed · Runs 100% in your browser':'无需硬件 · 浏览器本地运行',
'30-second demo':'30 秒演示',
'Try a wiring mistake, fix it, and see how PinLab handles a missing echo.':'体验错误接线、修复接线和回波丢失三种情况。',
'Start guided demo':'开始演示','Exit demo':'退出演示','Replay demo':'重新演示','See live signal':'查看实时信号',
'Step 1 of 3':'第 1 步，共 3 步','Step 2 of 3':'第 2 步，共 3 步','Step 3 of 3':'第 3 步，共 3 步','3 / 3 complete':'已完成全部 3 步',
'Try a direct connection':'尝试直接连接','Try direct ECHO':'模拟直连 ECHO',
'The HC-SR04 ECHO pin outputs 5 V. What happens if we wire it straight to an ESP32 input?':'HC-SR04 的 ECHO 输出为 5 V，直接连到 ESP32 输入端会怎样？',
'Fix the wiring and move the obstacle':'修复接线并移动障碍物','Fix wiring · test at 25 cm':'修复接线并测试 25 cm',
'Add a level shifter, then test a 25 cm obstacle against a 50 cm threshold.':'加入电平转换器，设置阈值 50 cm，测试 25 cm 处的障碍物。',
'Simulate a missing echo':'模拟回波丢失','Simulate no echo':'模拟无回波','Restore echo':'恢复回波',
'The wiring stays correct, but the sensor receives no echo. Compare this with the distance alarm from step 2.':'接线正确，但没有收到回波。请与上一步的距离报警对比。',
'Distance alarm and timeout are different':'区分距离报警和测量超时',
'A valid close reading triggers an alarm. A missing reading triggers a timeout instead.':'距离过近触发报警，回波丢失提示超时。',
'Direct ECHO blocked: 5 V exceeds the ESP32 GPIO rating. Distance and export are paused.':'5 V 超过 GPIO 输入范围，已暂停测距与导出。',
'A valid reading near 25 cm is below 50 cm, so the distance alarm is now active.':'测得约 25 cm，低于 50 cm，已触发距离报警。',
'No echo: the reading is missing, not 0 cm. PinLab shows a timeout instead of a distance alarm.':'没有回波时距离未知，显示超时，不触发距离报警。',
'1 · Pick a sensor':'1 · 选择传感器','Temperature + humidity · GPIO 4':'温湿度 · GPIO 4','Ultrasonic distance · GPIO 5 / 18':'超声波测距 · GPIO 5 / 18','Ambient light · GPIO 34 (ADC)':'光照 · GPIO 34 (ADC)','Motion detection · GPIO 27':'人体感应 · GPIO 27','Temperature AND light · GPIO 4 / 34':'温度与光照联合 · GPIO 4 / 34',
'2 · Environment':'2 · 环境参数','Room temperature':'室温','Humidity':'湿度','Ambient light':'环境光照','Obstacle distance':'障碍物距离','▶ Run heat-wave scenario':'▶ 模拟热浪','Trigger motion · 3 s':'模拟运动 · 3 秒','Lab tasks':'实验任务',
'HC-SR04 wiring challenge':'HC-SR04 接线挑战','The module runs at 5 V, the ESP32 input at 3.3 V. How should ECHO reach GPIO 18?':'模块使用 5 V，ESP32 输入为 3.3 V。ECHO 如何连接 GPIO 18？',
'Connect ECHO directly':'直接连接 ECHO','Add a 5 V-to-3.3 V level shifter':'加入 5 V 转 3.3 V 电平转换器',
'Choose a connection to unlock distance readings and sketch export.':'选择正确接法后可测距并导出程序。',
'Blocked: the 5 V ECHO output exceeds the ESP32 GPIO rating. Use a level shifter before GPIO 18 and share ground.':'接线错误。ECHO 的 5 V 输出过高，接入 GPIO 18 前应转换电平并共地。',
'Connection accepted. Change Obstacle distance to see the reading and alarm react, then download the sketch.':'接线正确。调节障碍物距离，观察读数和报警，再下载程序。',
'A missing echo is a timeout, not an object at 0 cm.':'没有回波表示测量超时，不能当成距离为零。',
'Temperature':'温度','Light':'光照','Distance':'距离','timeout':'超时','Live signal':'实时信号',
'✓ Selected sensor is within the configured range':'✓ 未触发报警','Distance and alarm paused until the ECHO connection is valid.':'ECHO 接线未通过，测距和报警已暂停。',
'⚠ Measurement timeout: no echo received. There is no distance reading; the distance alarm was not evaluated.':'⚠ 测量超时，未收到回波，无有效距离，暂停报警判断。',
'⚠ Motion detected · GPIO 26 alarm active':'⚠ 检测到运动 · GPIO 26 报警','✓ No motion · PIR alarm off':'✓ 未检测到运动',
'Enter a valid alarm threshold to enable the alarm and export code.':'请输入范围内的阈值以启用报警与代码导出。',
'Serial monitor · 2 Hz':'模拟串口 · 2 Hz','Pause display':'暂停显示','Resume display':'继续显示','Export CSV':'导出 CSV',
'Wiring — ESP32 DevKit':'接线图 · ESP32 DevKit','Check a signal connection':'检查信号线接法',
'3 · Alarm rule':'3 · 报警规则','Temperature °C':'温度 °C','Humidity %RH':'湿度 %RH','Light lux':'光照 lux','Distance cm':'距离 cm','Trigger when value is':'触发条件','above threshold':'高于阈值','below threshold':'低于阈值','AND light below (0–2000 lux)':'且光照低于（0–2000 lux）',
'4 · Generated Arduino code':'4 · Arduino 程序','Copy code':'复制代码','Download .ino sketch':'下载 .ino 程序','Code copied.':'已复制代码。','Clipboard unavailable. Download the sketch or select and copy the text.':'剪贴板不可用，请下载程序或手动复制。',
'Built for Syntax Hacks 2026 · Simulate first, solder later.':'为 Syntax Hacks 2026 制作 · 先仿真，再焊接。'
};}
function historyReplaceLanguage(){
  window.history.replaceState(null,'',tr('#zh','#en'));
}
