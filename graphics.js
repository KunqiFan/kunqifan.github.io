// Line drawings are computed locally so the grid stays crisp at any screen size.
const art = (() => {
  const {PI, sin, cos, exp} = Math, tau = 2 * PI;
  const series = (length, f) => Array.from({length}, (_, i) => f(i)).join('');
  const xy = (x,y) => x.toFixed(1)+','+y.toFixed(1);
  const path = (d, attributes='') => '<path '+attributes+' d="'+d+'"/>';
  const curve = (n, f, attr='') => path('M'+series(n+1,i=>(i?'L':'')+xy(...f(i/n))),attr);
  const line = (x,y,X,Y) => path('M'+xy(x,y)+'L'+xy(X,Y));
  const point = (x,y,r=2) => '<circle fill="currentColor" stroke="none" r="'+r+'" cx="'+x+'" cy="'+y+'"/>';
  const ellipse = (x,y,rx,ry,a=0) => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" transform="rotate('+a+' '+x+' '+y+')"/>';
  const text = (x,y,t,size=14) => '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-family="Georgia,Times New Roman,serif" font-style="italic" fill="currentColor" stroke="none">'+t+'</text>';
  function hero(){
    // A two-dimensional wave drawn as an isometric mesh.
    function project(u,v) {
      const x = 2*u - 1, y = 2*v - 1;
      const z = 76*exp(-3.8*(x*x+y*y)) - 32*exp(-5*((x+.61)**2+(y-.46)**2)) + 14*cos(3*x+3.4*y);
      return [259+x*123-y*76,131+x*29+y*33-z];
    }
    const mesh = series(31,i=>curve(55,t=>project(i/30,t)))+series(25,i=>curve(55,t=>project(t,i/24)));
    return '<svg class="hero-art" viewBox="0 0 530 224" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".95">'+
       '<g stroke-dasharray="4 5" opacity=".55">'+path('M40 82l422 99M402 62L107 190M258 10v178')+'</g>'+
       '<g stroke-linejoin="round" opacity=".82">'+mesh+'</g>'+
       path('M258 5l-3 7m3-7 3 7M480 185l-8-5m8 5-9 1M97 195l7-7m-7 7 10-1')+
       text(268,14,'z',16)+text(482,193,'x',16)+text(83,201,'y',16)+
       '<g transform="rotate(-7 70 56)">'+text(51,58,'f (x, y)',22)+'</g>'+
       '<g transform="rotate(9 400 40)">'+text(398,42,'∇f',20)+'</g>'+
       point(259,41,3.5)+point(458,127,3)+point(60,127,3)+
       '<g stroke-width="1.3">'+path('M135 23h10m-5-5v10M369 193h9m-4.5-4.5v9M483 82h12m-6-6v12')+'</g></svg>';
  }
  function wave(kind) {
    const f = (u,v) => {
      const x=2*u-1,y=2*v-1;
      const z=kind==='analysis'? 23*(x*x-y*y) : 31*exp(-(x*x+y*y)*3.5);
      return [77+45*x-29*y,54+13*x+14*y-z];
    };
    return series(15,i=>curve(24,t=>f(i/14,t)))+series(15,i=>curve(24,t=>f(t,i/14)));
  }
  function boxes(){
    const c = (x,y,z)=>[78+8*x-13*y,50+4*x+5*y-14*z];
    const seg = (p,q)=>line(...c(...p),...c(...q));
    return series(5,i=>{
      const k=i-2;
      return seg([-2,2,k],[2,2,k])+seg([2,-2,k],[2,2,k])+
        seg([-2,k,2],[2,k,2])+seg([k,-2,2],[k,2,2])+
        seg([2,k,-2],[2,k,2])+seg([k,2,-2],[k,2,2]);
    }) + '<g opacity=".55" stroke-dasharray="3 3">'+seg([-2,-2,-2],[2,-2,-2])+seg([-2,-2,-2],[-2,2,-2])+seg([-2,-2,-2],[-2,-2,2])+'</g>';
  }
  function orbit(){
    return series(4,i=>ellipse(76,50,51,15,22+i*45))+point(76,50,5)+point(123,69,3)+point(57,3,2.7)+point(42,78,3);
  }
  function chip(){
    return '<g transform="rotate(-12 75 52)"><rect x="45" y="21" width="62" height="62" rx="6"/><rect x="51" y="27" width="50" height="50" rx="3"/>'+
      series(4,j=>'<g transform="rotate('+(90*j)+' 76 52)">'+series(7,i=>{
        const x=55+i*7, end=10-(i%3)*4;
        return line(x,21,x,end)+point(x,end,1.4);
      })+'</g>')+text(57,57,'CPU',19)+'</g>';
  }
  function network(circular) {
    const layers=circular?[8]:[4,5,3,2];
    const pt=(k,i)=>circular?[75+48*cos(i*PI/4+.18),50+45*sin(i*PI/4+.18)]:[17+39*k,51+19*(i-(layers[k]-1)/2)];
    return series(layers.length,k=>series(layers[k],i=>{
      const [x,y]=pt(k,i);
      return point(x,y,3.5)+series(circular?i:layers[k+1]||0,j=>line(x,y,...pt(circular?k:k+1,j)));
    }));
  }
  function tree(){
    const pt=(level,i)=>[75+124*((i+.5)/(2**level)-.5),10+level*26];
    return series(4,k=>series(2**k,i=>{
      const [x,y] = pt(k,i);
      return ellipse(x,y,5,5)+(k?line(x,y-5,...[pt(k-1,i>>1)[0],y-21]):'');
    }));
  }
  function columns() {
    return path('M19 32L75 6L131 32ZH19v5h112v-5M35 28l40-17 40 17ZM21 84h108v5H21zM15 89h120v4H15z')+
      series(6,i=>'<g transform="translate('+(26+18*i)+' 37)">'+path('M0 0v5h10V0M1 5v36h8V5M0 47v-6h10v6M4 7v32m2 0V7')+'</g>');
  }
  const drawings = {
    analysis:()=>wave('analysis'), algebra:boxes, physics:orbit, systems:chip,
    stats:()=>line(3,83,146,83)+line(74,8,74,90)+series(5,i=>curve(70,t=>[6+136*t,83-(75-i*12)*exp(-(((t-.5)/(.11+i*.052))**2))])),
    discrete:()=>network(true), ads:tree, ml:()=>network(false), history:columns,
    sys2:()=>series(4,i=>path('M19 '+(29+i*14)+'l56-24 56 24-56 24z')),
    physics2:()=>series(9,i=>curve(50,t=>[7+139*t,52+(38-5*i)*sin(t*tau*1.5)])),
    programming:()=>path('M44 24L14 50l30 26M104 24l30 26-30 26M87 10L61 90','stroke-width="2.6"'),
    ds:()=>series(4,i=>'<rect x="'+(21+i*14)+'" y="'+(55-i*13)+'" width="65" height="29" rx="4"/>'+line(38+i*14,55-i*13,38+i*14,84-i*13)),
    military:()=>ellipse(76,50,42,42)+ellipse(76,50,35,35)+series(8,i=>'<g transform="rotate('+45*i+' 76 50)">'+path('M76 0L68 30L76 50L84 30Z M76 0V30')+'</g>'),
    quick:()=>series(5,i=>line(15+i*6,27+i*12,105+i*6,27+i*12))+text(14,20,'∑',18)
  };
  function cover(key) {
    return '<svg class="illustration" viewBox="0 0 150 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round">'+(drawings[key]||drawings.quick)()+'</svg>';
  }
  return {hero, cover};
})();
