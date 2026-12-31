// Local illustration. The enamel badge uses the same arrow as the site header.
export function draw(canvas){
  const g=canvas.getContext('2d');
  if(!g)return;
  const logo=new Image();
  const shell=new Path2D('M0 -153 C34 -132 81 -115 120 -109 Q133 -107 133 -93 L133 -21 C133 61 83 127 6 164 Q0 167 -6 164 C-83 127 -133 61 -133 -21 L-133 -93 Q-133 -107 -120 -109 C-81 -115 -34 -132 0 -153Z');
  const grad=(x1,y1,x2,y2,stops)=>{
    const t=g.createLinearGradient(x1,y1,x2,y2);
    stops.forEach(([a,b])=>t.addColorStop(a,b));
    return t;
  };
  function bloom(x,y,r,hue){
    const t=g.createRadialGradient(x,y,0,x,y,r);
    t.addColorStop(0,hue);t.addColorStop(1,hue.slice(0,7)+'00');
    g.fillStyle=t;g.fillRect(x-r,y-r,2*r,2*r);
  }
  function paint(){
    const isLight=document.documentElement.dataset.mode==='light';
    g.setTransform(2,0,0,2,0,0);
    g.clearRect(0,0,660,432);
    g.save();g.translate(390,218);
    g.scale(1.5,.85);bloom(0,0,280,isLight?'#ffffffa0':'#c7d9ff36');g.restore();
    let seed=482;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    // Silvery light trails echo the curves from the launchpad artwork.
    for(let i=0;i<92;i++){
      const t=random(),offset=74*t+Math.sin(15*t)*5;
      g.beginPath();g.moveTo(-20,305+offset*.4);
      g.bezierCurveTo(240,287+offset*.27,455,239+offset,680,7+offset*2);
      const intensity=i%17===0?.55:i%5===0?.31:.12;
      g.lineWidth=random()**4*1.65+.33;
      g.globalAlpha=intensity;
      const c=isLight?'#515967':'#e9efff';
      g.strokeStyle=grad(0,0,650,0,[[0,c+'00'],[.32,c+'ce'],[.72,c+'6c'],[1,c]]);
      if(i%17===0){g.shadowColor=c;g.shadowBlur=11;}
      g.stroke();g.shadowBlur=0;
    }
    g.globalAlpha=1;
    g.save();g.translate(369,384);g.scale(1,.067);bloom(0,0,156,isLight?'#14161c70':'#000000bd');g.restore();
    g.save();g.translate(374,199);g.rotate(.129);g.transform(.91,-.126,-.024,.99,0,0);
    const edge=grad(-94,-123,90,141,[[0,'#383942'],[.15,'#f9fcff'],[.23,'#494d57'],[.48,'#121316'],[.6,'#494e56'],[.67,'#e4e7ed'],[.71,'#5c6069'],[.95,'#08090a'],[1,'#848993']]);
    const plating=grad(-112,-101,106,95,[[0,'#fbfdff'],[.13,'#b7bac3'],[.19,'#f9fafc'],[.32,'#737782'],[.47,'#e1e4e9'],[.57,'#2f323a'],[.64,'#969ca5'],[.82,'#f6f7f8'],[.91,'#9c9da4'],[1,'#f7fafb']]);
    const face=grad(-104,-136,71,149,[[0,'#72767d'],[.15,'#454850'],[.36,'#25282e'],[.55,'#16171a'],[.87,'#09090b'],[1,'#30333b']]);
    const layer=(offset,size,fill,stroke,lw=1)=>{
      g.save();g.translate(offset,offset*.13);g.scale(size,size);g.fillStyle=fill;g.fill(shell);
      if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke(shell);}
      g.restore();
    };
    g.shadowColor='#0007';g.shadowBlur=38;g.shadowOffsetY=26;
    layer(19,1,edge);g.shadowBlur=g.shadowOffsetY=0;
    for(let x=20;x>=0;x--)layer(x,1,edge,[20,17,5].includes(x)?plating:null,.9);
    layer(0,1,plating,'#f7faff',1.3);
    layer(-2,.984,edge,'#0005',1);
    layer(-3,.964,plating,'#fffffff2',.85);
    layer(-4,.908,'#11141a',edge,2);
    layer(-4,.882,face,plating,1.25);
    g.save();g.translate(-4,0);g.scale(.879,.879);g.clip(shell);
    const glaze=grad(-80,-117,64,71,[[0,'#ffffff47'],[.53,'#ffffff08'],[.54,'#ffffff01'],[1,'#b4c4f114']]);
    g.fillStyle=glaze;g.fillRect(-145,-171,290,340);
    g.fillStyle=grad(-6,0,129,0,[[0,'#ffffff00'],[.85,'#e1ecff08'],[1,'#ecf2ff46']]);
    g.fillRect(-4,-175,150,360);
    for(let i=0;i<9500;i++){
      g.fillStyle=random()>.5?'#fff1':'#0002';
      g.fillRect(random()*290-145,random()*345-165,random()*.85,.62);
    }
    bloom(-60,-100,125,'#ecf3ff20');g.restore();
    if(logo.naturalWidth){
      g.save();g.translate(-6,-4);g.rotate(-.075);
      g.shadowColor='#000c';g.shadowBlur=15;g.shadowOffsetY=13;
      g.drawImage(logo,-53,-54,108,105);
      g.shadowBlur=g.shadowOffsetY=0;
      g.drawImage(logo,-54,-56,108,105);
      g.restore();
    }
    g.restore();
    bloom(278,105,32,'#ffffff65');bloom(463,301,21,'#ffffff32');
  }
  logo.onload=paint;logo.src='/mark.svg';paint();
  new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['data-mode']});
}
