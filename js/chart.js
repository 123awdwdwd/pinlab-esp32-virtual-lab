function drawChart(){
  const c=$('chart'),ctx=c.getContext('2d');
  if(!ctx)return;
  const rect=c.getBoundingClientRect(), W=rect.width || 600, H=rect.height || 320;
  const ratio=Math.min(window.devicePixelRatio||1,2), bw=Math.round(W*ratio),bh=Math.round(H*ratio);
  if(c.width!==bw||c.height!==bh){c.width=bw;c.height=bh;}
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.clearRect(0,0,W,H);
  ctx.font='12px system-ui';
  const keys=PLOTS_FOR[active], key=$('alarmMetric').value, raw=$('alarmThreshold').valueAsNumber;
  const blocked=wireBlocked()||!wired(), noEcho=echoTimeout();
  const activeThreshold=keys.includes(key)&&validRule()&&!blocked&&!noEcho;
  const operator=$('alarmOp').value==='gt'?'>':'<';
  const labels=keys.map(k=>PLOTS[k].name+' ('+PLOTS[k].unit+')');
  const outside=activeThreshold&&(raw<PLOTS[key].min||raw>PLOTS[key].max);
  let status=blocked?'Awaiting valid wiring':noEcho?'No echo: gap in distance data':active==='pir'?'Alarm when motion is detected':!activeThreshold?'No valid alarm threshold':('Alarm '+PLOTS[key].name+' '+operator+' '+raw+' '+PLOTS[key].unit+(outside?' (outside chart range)':''));
  let summary=labels.join(' · ')+' | '+status+(active==='combo'?' AND lux < '+$('bright').value:'');
  if(chinese)summary=summary.replaceAll('Temperature','温度').replaceAll('Humidity','湿度').replaceAll('Light (estimated)','光照估值').replaceAll('Distance','距离').replaceAll('Alarm when motion is detected','运动时报警').replaceAll('Motion','运动').replace('Awaiting valid wiring','等待正确接线').replace('No echo: gap in distance data','无回波，距离数据缺失').replace('No valid alarm threshold','阈值无效').replace('Alarm','报警').replace('AND','且');
  if(activeThreshold&&band())summary+=tr(' · Hysteresis ',' · 回差 ')+band()+' '+PLOTS[key].unit;
  const legend=$('chartLegend');
  if(legend.textContent!==summary){legend.textContent=summary;c.setAttribute('aria-label',summary);}
  const x0=58,x1=Math.max(x0+5,W-17),bottom=H-23,pitch=(bottom-9)/keys.length;
  function line(x,y,x2,y2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();}
  function xf(i,n){return x1-(n-1-i)/(windowSize()*2-1)*(x1-x0);}
  keys.forEach((k,ix)=>{
    const spec=PLOTS[k], up=9+ix*pitch+22, down=9+(ix+1)*pitch-8;
    const y=v=>down-(v-spec.min)/(spec.max-spec.min)*(down-up);
    ctx.textAlign='left';ctx.fillStyle=spec.color;ctx.fillText(chinese?({temp:'温度',hum:'湿度',light:'光照',motion:'运动',dist:'距离'})[k]+' ('+spec.unit+')':labels[ix],x0,up-9);
    const ticks=k==='motion'?[0,1]:[spec.min,(spec.min+spec.max)/2,spec.max];
    ctx.textAlign='right';ctx.lineWidth=1;
    ticks.forEach(v=>{ctx.strokeStyle='#263347';line(x0,y(v),x1,y(v));ctx.fillStyle='#a8b7c4';ctx.fillText(k==='motion'?(v?'Motion':'Idle'):String(v),x0-7,y(v)+4);});
    const jointLight=active==='combo'&&k==='light';
    if(activeThreshold&&(key===k||jointLight)&&!outside){
      const level=jointLight?$('bright').valueAsNumber:raw;
      ctx.strokeStyle='#fbbf24';ctx.setLineDash([5,4]);line(x0,y(level),x1,y(level));ctx.setLineDash([]);
      ctx.fillStyle='#fcd86c';ctx.fillText((jointLight?'<':operator)+' '+level+' '+spec.unit,x1-3,Math.min(down-3,Math.max(up+13,y(level)-4)));
    }
    const data=history[k].slice(-windowSize()*2);ctx.save();ctx.beginPath();ctx.rect(x0-1,up-1,x1-x0+2,down-up+2);ctx.clip();
    ctx.strokeStyle=spec.color;ctx.lineWidth=2;ctx.beginPath();let prev=null;
    data.forEach((v,i)=>{
      if(v===null){prev=null;return;}
      const x=xf(i,data.length),yy=y(v);
      if(prev===null)ctx.moveTo(x,yy);
      else {if(k==='motion')ctx.lineTo(x,y(prev));ctx.lineTo(x,yy);}
      prev=v;
    });ctx.stroke();ctx.restore();
  });
  showProbe(ctx,xf(windowSize()*2-1-cursor,windowSize()*2),bottom);
  ctx.textAlign='left';ctx.fillStyle='#a8b7c4';ctx.fillText('−'+windowSize()+' s',x0,H-7);
  ctx.textAlign='center';ctx.fillText('−'+windowSize()/2+' s',(x0+x1)/2,H-7);
  ctx.textAlign='right';ctx.fillText(tr('Now','现在'),x1,H-7);
}
