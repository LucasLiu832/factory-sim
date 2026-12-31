'use strict';
/* 巡視的光影：即時環境陰影、日光、粗糙地板倒影、光暈與調色。手機太慢時自動關掉 */
const Look = (() => {
  let gl, ok = 0, R = null, H = null, SH = null, CB = null, sc = [0, 0, 15], pr = {}, hd = 0; const SUN = [.36, .30, .883];
  const NOI = `float hsh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}float bx(vec2 p,vec2 h,float s){vec2 d=smoothstep(h+s,h-s,abs(p));return d.x*d.y;}`;
  /* 天窗的日光：往太陽方向走，碰到天窗才會亮，途中被機台擋住就沒有 */
  const SUNF = `uniform sampler2D uH;uniform highp sampler2DShadow uSh;uniform vec3 uD,uSc;uniform float uSn;const vec3 SU=vec3(${SUN.join(',')});
  float shd(vec3 p){vec2 q=(p.xy-SU.xy*(p.z/SU.z)-uSc.xy)/uSc.z;if(abs(q.x)>.98||abs(q.y)>.98)return 1.;return texture(uSh,vec3(q*.5+.5,1.-p.z/8.-.004));}
  float sky(vec3 p){float k=(uD.z-p.z)/SU.z;vec2 q=p.xy+SU.xy*k;if(q.x<0.||q.y<0.||q.x>uD.x||q.y>uD.y)return 0.;return bx(mod(q,6.)-3.,vec2(1.15,.5),.05+k*.012);}
  float sun(vec3 p){if(uSn<.5)return 0.;float l=sky(p);if(l<.01)return 0.;return l*(shd(p)+shd(p+vec3(.03,.01,0.))+shd(p+vec3(-.01,.03,0.))+shd(p+vec3(-.02,-.03,0.)))*.25;}`;
  const FOG = `vec3 fog(vec3 c,vec3 w){float d=length(w-uE);return mix(c,vec3(.60,.65,.67),clamp((d-9.)/110.,0.,.40));}`;
  const v3 = s => '#version 300 es\n' + s.replace(/attribute /g, 'in ').replace(/varying /g, 'out ').replace('void main(){', 'in vec3 aN;out vec3 vN;uniform float uNn;void main(){') ;
  const FS = `#version 300 es
  precision highp float;in vec2 vT;in vec3 vW,vN;uniform vec3 uE;uniform sampler2D uX,uK,uNt,uRt;uniform samplerCube uCb;uniform mat4 uM;uniform vec3 uC[3];uniform vec3 uR;uniform float uMk,uFl,uA,uG,uNn,uHm,uEv,uGr;out vec4 oC;${NOI}${SUNF}${FOG}
  vec3 env(vec3 p,vec3 r,float ro){vec3 a=(vec3(uD.xy,uD.z)-p)/r,b=(-p)/r,m=max(a,b);float t=min(min(m.x,m.y),m.z);vec3 h=p+r*t-vec3(uD.xy*.5,2.6);return textureLod(uCb,h,ro*6.).rgb;}
  void main(){if(uFl>.5&&vW.z>-.001)discard;vec4 x=texture(uX,vT);vec3 c=x.rgb;float cl=0.;if(uMk>.5){vec3 m=texture(uK,vT).rgb;cl=max(m.r,m.g);float l=dot(c,vec3(.3,.59,.11));for(int j=0;j<3;j++){float f=j==0?m.r:j==1?m.g:m.b;if(uC[j].r<0.||f<.09)continue;float e=l/(j==0?uR.r:j==1?uR.g:uR.b);vec3 o=e<=1.?uC[j]*e:uC[j]+(1.-uC[j])*min(1.,(e-1.)*.16);c=mix(c,o,f);}}
  vec3 w=vW;if(uFl>.5)w.z=-w.z;vec3 v=normalize(vW-uE),gn=normalize(cross(dFdx(vW),dFdy(vW))),n=uNn>.5?normalize(vN):gn;if(uFl>.5&&uNn>.5)n.z=-n.z;if(dot(n,v)>0.)n=-n;vec3 g0=n;float ro=.55,me=0.,co=0.,cv=0.;
  if(uHm>.5){vec3 r=texture(uRt,vT).rgb;ro=r.r;me=r.g;co=r.b;vec3 t=texture(uNt,vT).rgb*2.-1.;if(uHm<1.5){vec3 k=normalize(mat3(uM)*t);if(uFl>.5)k.z=-k.z;if(dot(k,g0)>.1)n=k;vec2 e=1.6/vec2(textureSize(uNt,0));cv=length(textureLod(uNt,vT+vec2(e.x,0.),0.).rgb-textureLod(uNt,vT-vec2(e.x,0.),0.).rgb)+length(textureLod(uNt,vT+vec2(0.,e.y),0.).rgb-textureLod(uNt,vT-vec2(0.,e.y),0.).rgb);}
  else{vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 d1=dFdx(vT),d2=dFdy(vT);vec3 p2=cross(dp2,n),p1=cross(n,dp1),T=p2*d1.x+p1*d2.x,B=p2*d1.y+p1*d2.y;float q=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));t.xy*=1.25;n=normalize(T*q*t.x+B*q*t.y+n*max(.25,t.z));if(dot(n,v)>.2)n=g0;}}
  float d=length(vW-uE),det=1.-smoothstep(3.,12.,d);vec2 q=abs(g0.z)>.6?w.xy:abs(g0.x)>.6?w.yz:w.xz;
  float hall=step(4.,uD.z),wl=hall*(1.-step(.02,min(min(abs(w.x),abs(uD.x-w.x)),min(abs(w.y),abs(uD.y-w.y)))))*(1.-uMk),up=clamp(g0.z,0.,1.),vt=1.-smoothstep(.3,.7,abs(g0.z)),lu=dot(c,vec3(.3,.59,.11));
  if(uMk<.5&&hall>.5&&g0.z>-.7){
    float pt=uHm>.5?(1.-smoothstep(.52,.66,ro))*(1.-me):0.,n1=ns(q*1.6+5.),n2=ns(q*9.),n3=ns(q*31.);
    /* 掉漆：稜邊和常碰到的低處先露出底材 */
    float n4=ns(q*83.);float cp=pt*smoothstep(.34,.80,cv)*smoothstep(.56,.66,n3*.5+n4*.35+n1*.2)+pt*smoothstep(.77,.80,n3*.45+n4*.25+n2*.32)*smoothstep(1.2,.15,w.z)*vt;cp=clamp(cp,0.,1.)*smoothstep(16.,6.,d)*uGr;c=mix(c,vec3(.27,.255,.24)*(.7+.6*n3),cp*.85);me=mix(me,.7,cp);ro=mix(ro,.45,cp);
    /* 刮痕 */
    float sc=pt*smoothstep(.80,.88,ns(vec2(dot(q,vec2(.8,.6))*3.,dot(q,vec2(-.6,.8))*120.)))*smoothstep(.45,.6,n1)*det;c=mix(c,c*1.25+.05,sc*.5*uGr);
    /* 流下來的污水痕與低處的髒 */
    float dr=vt*smoothstep(.52,.86,ns(vec2(q.x*7.,q.y*.45+3.))*.65+ns(vec2(q.x*23.,q.y*1.1))*.35);float hi=wl>.5?1.:.55;c=mix(c,c*vec3(.70,.60,.47),dr*hi*.8*uGr*step(lu,.80)*(wl>.5?.62:max(pt,me*.4)*smoothstep(.0,.6,n1)));
    float lo=vt*(1.-smoothstep(0.,wl>.5?1.6:.75,w.z+.5*(n1-.5)));c=mix(c,mix(vec3(lu),c,.6)*vec3(.62,.57,.50),lo*(.45+.35*n2)*mix(uGr<.01?.1:.4,1.,uGr));
    float gr=smoothstep(.40,.85,n1*.6+n2*.4);c=mix(c,mix(vec3(lu),c,.72)*.80,gr*.42*uGr*(1.-me*.6));ro=mix(ro,min(1.,ro+.25),gr);
    /* 灰塵積在朝上的面 */
    float du=smoothstep(.75,.98,up)*(.20+.45*smoothstep(.35,.75,n1*.5+n2*.35+n3*.15));c=mix(c,vec3(.55,.52,.47)*mix(.55,1.,clamp(lu*1.6,0.,1.)),du*.55*uGr);ro=mix(ro,.95,du);
    if(wl>.5){float ph=smoothstep(.66,.70,n1*.55+n2*.3+n3*.15)*smoothstep(3.2,.4,w.z);c=mix(c,vec3(.45,.40,.34)*(.75+.5*n3),ph*.5*step(lu,.86));float sm=smoothstep(.62,.8,ns(vec2(q.x*1.3,q.y*22.)))*smoothstep(.35,.0,abs(w.z-.55))*.6;c*=1.-.45*sm;if(lu>.86)c*=mix(vec3(.93,.92,.89),vec3(1.),smoothstep(.2,.8,n1*.6+n2*.4));}
  }
  if(uMk>.5&&cl<.1){float sk=smoothstep(.04,.12,c.r-c.b)*smoothstep(.0,.04,c.r-c.g);c=mix(c,pow(max(c,0.),vec3(1.08,1.09,1.11))*vec3(1.02,.99,.97),sk);}
  float g=ns(q*55.)*.6+ns(q*150.)*.4;c*=1.+(g-.5)*.10*det*(1.-cl);if(cl>.1){float wv=ns(vT*900.);c*=1.+(wv-.5)*.10*det*cl;}
  float ao=mix(.80,1.05,clamp(n.z*.5+.5,0.,1.));if(uHm>.5)ao*=clamp(1.+dot(n-g0,normalize(vec3(.25,.35,.9)))*.55,.55,1.35);if(uMk<.5&&uD.z<4.)c*=mix(.90,1.,smoothstep(0.,.5,w.z));c*=ao;
  /* 站在地上：越靠近地面越暗 */
  if(hall>.5&&wl<.5)c*=mix(uGr<.01?.9:uMk>.5?.62:.42,1.,smoothstep(0.,uMk>.5?.30:.16,w.z));
  float s=sun(w+g0*.04)*max(0.,dot(n,SU));{float h=dot(c,vec3(.333));if(uMk>.5)c*=1./(1.+max(0.,h-.62)*.9);c+=c*vec3(1.,.90,.72)*s*(1.05-.6*me)*(1.-.55*smoothstep(.4,.9,h));}
  vec3 r=reflect(v,n);float nv=max(0.,-dot(n,v)),fr=pow(1.-nv,5.);
  if(uHm>.5&&uEv>.5){vec3 al=min(vec3(1.),x.rgb*mix(1.5,2.3,me)+.08);vec3 e=env(w,r,ro);e+=e*smoothstep(.72,1.,dot(e,vec3(.33)))*1.2;vec3 f0=mix(vec3(uMk>.5?.028:.045),al,me);vec3 f=f0+(max(vec3(1.-ro),f0)-f0)*fr;float so=clamp(dot(x.rgb,vec3(.33))*3.2+.25*me,.12,1.);c=c*(1.-me*.05)+e*f*so*mix(1.,.95,me);if(co>.05)c+=env(w,r,.08)*(.04+.96*fr)*co*so;}
  else{float gl=uMk>.5?.10:.30;if(r.z>.05&&uD.z>4.){vec2 h=w.xy+r.xy*(uD.z-w.z)/r.z;float t=(uD.z-w.z)/r.z;float a=bx(mod(h,6.)-3.,vec2(1.3,.6),.35+t*.05)*smoothstep(40.,8.,t);c+=vec3(1.,.98,.95)*a*(.10+fr)*gl*(1.-wl);c+=vec3(.50,.56,.60)*fr*gl*.45;}else c+=vec3(.30,.34,.36)*fr*gl*.4;}
  oC=vec4(fog(c*uG*.98,vW),uA);}`;
  const FC = src => '#version 300 es\n' + src.replace(/varying /g, 'in ').replace(/texture2D/g, 'texture').replace(/gl_FragColor/g, 'oC').replace('float a=smoothstep(1.,.55,abs(q.x))*smoothstep(1.,.55,abs(q.y));', 'float a=1.-smoothstep(.25,1.,length(q));').replace('precision highp float;', 'precision highp float;out vec4 oC;in vec3 vN;uniform float uNn;');
  /* 地板：磨過的水泥。接縫、輪胎痕、油漬、刮痕，加上模糊的倒影與真實形狀的接地陰影 */
  const FF = `#version 300 es
  precision highp float;in vec2 vT;in vec3 vW,vN;uniform vec3 uE;uniform sampler2D uK,uRf;uniform vec2 uZ,uPx;out vec4 oC;${NOI}${SUNF}${FOG}
  float arc(vec2 p,float s){vec2 c=floor(p/s);float a=0.;for(int i=0;i<4;i++){vec2 k=c+vec2(float(i&1),float(i>>1))-vec2(.0);float h=hsh(k+3.1);if(h<.74)continue;vec2 o=(k+vec2(hsh(k+7.),hsh(k+11.)))*s;vec2 e=p-o;float r=1.7+1.5*hsh(k+5.),an=atan(e.y,e.x)+hsh(k)*6.28;float w=abs(length(e)-r);w=min(w,abs(w-.0));float l=smoothstep(.075,.03,w)+smoothstep(.075,.03,abs(length(e)-r-.92))*.8;a=max(a,l*smoothstep(.25,.75,sin(an))*(.5+.5*h));}return a;}
  void main(){vec2 p=vW.xy;float d=length(vW-uE),n1=ns(p*.35),n2=ns(p*1.7+3.),n3=ns(p*7.),n4=ns(p*38.),n5=ns(p*120.);float det=1.-smoothstep(4.,16.,d);
  vec3 c=mix(vec3(.455,.462,.445),vec3(.615,.615,.585),n1*.5+n2*.32+n3*.18);c*=1.+(n4-.5)*.12*(1.-smoothstep(8.,30.,d))+(n5-.5)*.18*det;
  /* 補過的水泥 */
  vec2 pc=floor(p/6.);if(hsh(pc+2.)>.72){vec2 o=p-(pc+.5)*6.-vec2(hsh(pc)-.5,hsh(pc+4.)-.5)*3.;float b=bx(o,vec2(.5+.7*hsh(pc+8.),.35+.5*hsh(pc+9.)),.02+.02*n3);c=mix(c,c*vec3(1.13,1.12,1.09),b*.7);}
  /* 裂縫 */
  float cr=smoothstep(.012,.0,abs(ns(p*.33+vec2(ns(p*2.6),ns(p*2.6+9.))*.22+vec2(n3,n4)*.02)-.5))*smoothstep(.56,.70,ns(p*.17+9.));c*=1.-.36*cr*clamp(9./d,0.,1.);
  vec2 j=abs(fract(p/6.+.5)-.5)*6.;float w=.010+d*.0007,jm=min(j.x,j.y);c*=1.-.72*smoothstep(w,0.,jm)*clamp(10./d,0.,1.);c*=1.-.22*smoothstep(.25,0.,jm+.1*(n3-.5));c*=1.-.35*smoothstep(.035,.012,jm+.03*(n4-.5))*smoothstep(.5,.7,n3)*det;
  vec4 k=texture(uK,p/uZ);vec2 cs=floor(p/2.),f=p-cs*2.;vec4 kc=texture(uK,(cs+.5)*2./uZ);float inA=step(.25,kc.a);c=mix(c,c*vec3(.80,.94,.87),inA*.6*(.55+.45*smoothstep(.3,.6,n2*.6+n3*.4)));
  /* 走道磨亮、輪胎印 */
  float tk=ns(vec2(p.x*24.,p.y*24.)),tx=smoothstep(.15,.04,abs(abs(f.x-1.+.10*(n1-.5))-.46)),ty=smoothstep(.15,.04,abs(abs(f.y-1.+.10*(n1-.5))-.46));float vx=max(kc.b,kc.a>.75?0.:1.);float lx=step(kc.r+kc.g,.5),ly=step(kc.b,.5)*step(.75,kc.a);float tr=(tx*ly*(1.-lx*.6)+ty*lx*(1.-ly*.6))*(.25+.75*smoothstep(.30,.65,ns(p*.9+2.)))*(.65+.35*tk);c*=1.-inA*tr*.46;
  float sk=arc(p,4.2)*(.45+.55*n3)*(.6+.4*tk);c*=1.-sk*.42;
  /* 污漬與油漬 */
  float st=smoothstep(.58,.92,ns(p*.8+20.)*.72+n3*.3+n4*.08);c*=mix(vec3(1.),vec3(.76,.72,.66),st);
  float oil=0.;{vec2 oc=floor(p/2.6);for(int i=0;i<4;i++){vec2 q=oc+vec2(float(i&1),float(i>>1));float h=hsh(q+31.);if(h<.80)continue;vec2 o=p-(q+vec2(hsh(q+1.),hsh(q+2.))*.8)*2.6+vec2(.65);float r=.07+.34*hsh(q+6.)*hsh(q+8.);oil=max(oil,smoothstep(r,r*.25,length(o*vec2(1.,.6+.8*h))+(n3-.5)*.13+(n4-.5)*.03)*(.5+.5*h));}}c*=mix(vec3(1.),vec3(.40,.36,.31),oil);
  float sp=smoothstep(.80,.90,ns(p*31.+40.)*.8+n5*.2)*smoothstep(.45,.8,ns(p*1.1+60.));c*=1.-.28*sp*det;float ss=smoothstep(.84,.92,ns(vec2(dot(p,vec2(.9,.43))*1.6,dot(p,vec2(-.43,.9))*70.)))*smoothstep(.4,.7,n2);c*=1.+.13*ss*det;
  float bd=min(min(p.x,uZ.x-p.x),min(p.y,uZ.y-p.y));c*=mix(vec3(.70,.66,.59),vec3(1.),smoothstep(.0,.8,bd+.35*(n2-.5)));
  float ed=0.,ew=.08;if(kc.r>.5&&f.x<ew+.05&&f.x>.05)ed=1.;if(kc.g>.5&&f.x>1.95-ew&&f.x<1.95)ed=1.;if(kc.b>.5&&f.y<ew+.05&&f.y>.05)ed=1.;if(kc.a<.75&&kc.a>.25&&f.y>1.95-ew&&f.y<1.95)ed=1.;float wr=smoothstep(.40,.56,n3*.5+n4*.35+n2*.2)*(1.-.75*sk)*(1.-.5*oil);float la=step(.33,kc.a)*step(kc.a,.42)+step(.83,kc.a)*step(kc.a,.93),za=step(.25,kc.a)*step(kc.a,.33)+step(.74,kc.a)*step(kc.a,.83),yr=max(step(kc.b,.5),step(.74,kc.a));float zs=yr>.5?step(.5,fract(f.x*1.25))*step(.12,f.y)*step(f.y,1.88):step(.5,fract(f.y*1.25))*step(.12,f.x)*step(f.x,1.88);float an_=inA*(1.-la)*(1.-za);vec3 yl=mix(vec3(.78,.55,.10),vec3(.80,.82,.80),an_)*(.70+.35*n2)*(.9+.2*n4);c=mix(c,vec3(.07,.27,.52)*(.70+.5*n2),an_*mix(.30,.62,wr));c=mix(c,vec3(.74,.52,.09)*(.70+.5*n2),(la+za)*mix(.22,.52,wr));c=mix(c,vec3(.82,.84,.82)*(.75+.3*n2),za*zs*mix(.3,.95,wr));c=mix(c,yl*(1.-.3*st),ed*mix(.18,.95,wr));
  /* 接地：貼著地的底部最黑，往外淡掉 */
  float a=0.,b=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5);a+=textureLod(uH,(p+o*.35)/uZ,1.5+float(i&1)).g;b+=textureLod(uH,(p+o*.10)/uZ,.6).b*.6+textureLod(uH,(p+o*.26)/uZ,2.2).b*.4;}a*=.25;b*=.25;float a2=textureLod(uH,p/uZ,4.5).g;float cn=1.-(1.-.55*smoothstep(0.,.8,a))*(1.-.20*a2)*(1.-.88*smoothstep(.02,.62,b));c*=1.-cn;
  float s=sun(vec3(p,.012));c+=c*vec3(1.,.87,.63)*s*1.15*(1.-.7*smoothstep(.1,.7,b));
  vec3 v=normalize(vW-uE);float fr=.035+.60*pow(1.-abs(v.z),4.5);float ro=clamp(.58+.40*n2-.20*n1+st*.25-oil*.55-inA*tr*.15,.10,1.);vec2 sc=gl_FragCoord.xy*uPx;vec3 rf=vec3(0.);float ws=0.;for(int i=0;i<7;i++){float t=float(i)-3.;vec2 o=vec2((hsh(p*91.+t)-.5)*.010,t*.011)*ro*(1.+n4*.6);float q=exp(-t*t*.18);rf+=textureLod(uRf,sc+o+(vec2(n4,n3)-.5)*.006,1.2+ro*1.6).rgb*q;ws+=q;}rf/=ws;float lm=dot(rf,vec3(.33));rf+=rf*smoothstep(.75,1.,lm)*.8;
  c=mix(c,rf*(1.-.7*cn),clamp(fr*(1.35-.65*ro)+.05+.12*oil,0.,.65)*(1.-ed*.5));oC=vec4(fog(c*.98,vW),1.);}`;
  const TOP = [`#version 300 es
  in vec3 aP,aQ;in vec2 aT;uniform mat4 uM;uniform vec3 uL,uS,uD;out float h;void main(){vec4 w=uM*vec4(uL+aP*uS,1.);h=w.z;gl_Position=vec4(w.x/uD.x*2.-1.,w.y/uD.y*2.-1.,-min(w.z,3.9)/4.,1.);}`, `#version 300 es
  precision highp float;in float h;out vec4 o;void main(){float k=clamp(h/4.,0.,1.);o=vec4(k,1.,0.,1.);}`];
  const UND = [TOP[0].replace('-min(w.z,3.9)/4.', 'clamp(w.z,0.,3.9)/4.'), `#version 300 es
  precision highp float;in float h;out vec4 o;void main(){o=vec4(0.,0.,1.-clamp((h-.015)/.22,0.,1.),1.);}`];
  const SHV = 'float qz=clamp(vW.z,0.,8.);gl_Position=vec4((vW.xy-vec2('+SUN[0]+','+SUN[1]+')*(vW.z/'+SUN[2]+')-uSc.xy)/uSc.z,1.-qz/4.,1.);}', SHF = `#version 300 es
  precision mediump float;out vec4 o;void main(){o=vec4(1.);}`, shv = x => v3(x).replace('uniform float uNn;', 'uniform float uNn;uniform vec3 uSc;').replace(/gl_Position=uV\*w;\}/, SHV);
  /* 空氣裡的光：沿著視線一段一段看有沒有被天窗照到 */
  const VOL = `#version 300 es
  precision highp float;in vec2 t;out vec4 o;uniform sampler2D uZt;uniform vec4 uP;uniform vec3 uE,uF,uRi,uUp;uniform float uTm;${NOI}${SUNF}
  void main(){float z=textureLod(uZt,t,0.).r*2.-1.;z=uP.w/(uP.z-z);vec2 q=(t*2.-1.)*uP.xy;vec3 r=uF+uRi*q.x+uUp*q.y;float L=min(z,30.),l=length(r);float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float s=0.,m=0.;const int N=30;float pr=0.;for(int i=0;i<N;i++){float k=(float(i)+j)/float(N);k=k*sqrt(k);float a=k*L,dt=(a-pr)*l;pr=a;vec3 p=uE+r*a;if(p.z>7.15||p.z<0.)continue;float du=.55+.9*ns(p.xy*.8+vec2(p.z*.9+uTm*.05,uTm*.03));float y=sky(p);if(y>.01)s+=y*shd(p)*dt*du*exp(-a*.055);vec2 g=mod(p.xy,6.)-3.;float h=5.35-p.z;if(h>0.)m+=smoothstep(1.,.15,length(g)/(.25+h*.5))/(1.+h*h*1.4)*dt*exp(-a*.05);}
  float mu=dot(normalize(r),SU),ph=.75+.55*mu*mu;o=vec4(vec3(1.,.93,.80)*s*ph*.22+vec3(1.,.95,.86)*m*.012,1.);}`;
  const DST = [`#version 300 es
  precision highp float;uniform mat4 uV;uniform vec3 uE;uniform float uTm,uPz;out float a;${NOI}${SUNF}
  void main(){float i=float(gl_VertexID);vec3 h=vec3(hsh(vec2(i,1.7)),hsh(vec2(i,5.3)),hsh(vec2(i,9.1)));vec3 B=vec3(9.,9.,5.);vec3 p=h*B+vec3(sin(uTm*.21+h.x*40.)*.35,cos(uTm*.17+h.y*40.)*.35,sin(uTm*.13+h.z*40.)*.25-uTm*.02);p=uE-B*.5+mod(p-uE,B);p.z=mod(p.z,5.6)+.1;vec4 q=uV*vec4(p,1.);float d=length(p-uE);float s=sky(p);a=(s>.02?s*shd(p):0.)*.85+.05;a*=smoothstep(.35,.9,d)*smoothstep(5.,2.5,d)*(.4+.6*h.x);gl_Position=a<.01?vec4(2.,2.,2.,1.):q;gl_PointSize=clamp((.7+1.3*h.z*h.z)*uPz*.0052/d,1.3,8.);}`, `#version 300 es
  precision highp float;in float a;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(vec3(1.,.95,.85)*a*(1.-r),1.);}`];
  const SCR = `#version 300 es
  out vec2 t;void main(){t=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(t*2.-1.,0.,1.);}`;
  const AO = `#version 300 es
  precision highp float;in vec2 t;out vec4 o;uniform sampler2D uZt;uniform vec4 uP;uniform vec2 uS;
  float lz(vec2 c){float z=textureLod(uZt,c,0.).r*2.-1.;return uP.w/(uP.z-z);}vec3 vp(vec2 c){float z=lz(c);return vec3((c*2.-1.)*uP.xy*z,z);}
  void main(){vec3 p=vp(t);if(p.z>60.){o=vec4(1.);return;}vec3 px=vp(t+vec2(uS.x,0.))-p,mx=p-vp(t-vec2(uS.x,0.)),py=vp(t+vec2(0.,uS.y))-p,my=p-vp(t-vec2(0.,uS.y));vec3 n=normalize(cross(abs(px.z)<abs(mx.z)?px:mx,abs(py.z)<abs(my.z)?py:my));if(n.z>0.)n=-n;
  float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,s=0.;float r=.55/p.z/uP.y*.5;r=min(r,.18);for(int i=0;i<12;i++){float k=(float(i)+.5)/12.;float q=a+float(i)*2.4;vec2 c=t+vec2(cos(q)*uS.x/uS.y,sin(q))*r*sqrt(k)*1.;vec3 e=vp(c)-p;float l=length(e);s+=max(0.,dot(n,e)/(l+.01)-.10)*smoothstep(1.1,.25,l);}o=vec4(clamp(1.-s/12.*2.1,0.,1.));}`;
  const BR = `#version 300 es
  precision highp float;in vec2 t;out vec4 o;uniform sampler2D uX;void main(){vec3 c=textureLod(uX,t,1.).rgb;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.86,1.02,l),1.);}`;
  const FIN = `#version 300 es
  precision highp float;in vec2 t;out vec4 o;uniform sampler2D uX,uAo,uBl,uZt,uVo;uniform float uVn;uniform vec2 uS;uniform float uTm;uniform vec4 uP;
  float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float lz(vec2 c){float z=textureLod(uZt,c,0.).r*2.-1.;return uP.w/(uP.z-z);}
  void main(){vec3 c=textureLod(uX,t,0.).rgb;float z=lz(t),a=0.,w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 q=t+vec2(i,j)*uS*2.;float k=exp(-abs(lz(q)-z)*6./max(1.,z*.3));a+=textureLod(uAo,q,0.).r*k;w+=k;}a/=w;float l0=dot(c,vec3(.3,.59,.11));c*=mix(a,1.,smoothstep(.85,1.05,l0)*.7);
  vec3 b=textureLod(uBl,t,1.).rgb*.45+textureLod(uBl,t,2.5).rgb*.35+textureLod(uBl,t,4.).rgb*.35;c+=b*vec3(1.,.97,.92)*.42;
  if(uVn>.5){vec3 vo=vec3(0.);float vw=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 q=t+vec2(i,j)*uS*2.6;float k=exp(-abs(lz(q)-z)*2./max(1.,z*.3));vo+=textureLod(uVo,q,0.).rgb*k;vw+=k;}vo/=max(vw,.001);c=c*(1.-min(.30,vo.r*.35))+vo;}c=max(c,0.);vec3 k=c*1.12;k=(k*(1.+k*.10))/(1.+max(vec3(0.),k-.66)*.80);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,.93);k=mix(k,k*k*(3.-2.*k),.30);k*=mix(vec3(.965,.99,1.02),vec3(1.02,1.0,.968),smoothstep(.15,.8,l));
  vec2 u=t-.5;k*=1.-dot(u,u)*.42;k+=(hs(t*900.+uTm)-.5)*.018;o=vec4(k,1.);}`;
  function prog(v, f, at) { const s = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, s(gl.VERTEX_SHADER, v)); gl.attachShader(p, s(gl.FRAGMENT_SHADER, f)); ['aP', 'aQ', 'aT', 'aI', 'aW', 'aN', 'aG'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p, u }; }
  function init(g, S) {
    gl = g; if (!(typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext)) return null; hd = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? 1 : 0; gl.getExtension('OES_texture_float_linear');
    try { const nrm = 'vN=uNn>.5?mat3(uM)*mat3(qm)*aN:vec3(0.);', vb = v3(S.VB).replace('vW=w.xyz;', 'vW=w.xyz;vec3 m=vec3(0.);{int k=int(aI.x+.5)*3;m=vec3(dot(uB[k].xyz,aN),dot(uB[k+1].xyz,aN),dot(uB[k+2].xyz,aN));}vN=mat3(uM)*vec3(m.z,m.x,m.y);');
      pr = { t: prog(v3(S.VS).replace('vW=w.xyz;', 'vW=w.xyz;' + nrm), FS), b: prog(vb, FS), c: prog(v3(S.VS).replace('vW=w.xyz;', 'vW=w.xyz;' + nrm), FC(S.FC)), f: prog(v3(S.VS).replace('vW=w.xyz;', 'vW=w.xyz;' + nrm), FF), top: prog(...TOP), und: prog(...UND), sht: prog(shv(S.VS).replace('vW=w.xyz;', 'vW=w.xyz;' + nrm), SHF), shb: prog(shv(S.VB), SHF), shc: prog(shv(S.VS), SHF), vol: prog(SCR, VOL), dst: prog(...DST), ao: prog(SCR, AO), br: prog(SCR, BR), fin: prog(SCR, FIN) }; } catch (e) { console.log('look error', e.message); return null; }
    ok = 1; return pr;
  }
  const texn = (w, h, i, f, t, lin, mip) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
  const fbo = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); return f; };
  function size(w, h) {
    if (R && R.w === w && R.h === h) return; if (R) { for (const x of R.tx) gl.deleteTexture(x); for (const x of R.fb) gl.deleteFramebuffer(x); for (const x of R.rb) gl.deleteRenderbuffer(x); }
    const I = hd ? gl.RGBA16F : gl.RGBA8, T = hd ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, col = texn(w, h, I, gl.RGBA, T, 1, 1), dep = texn(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, 0), rw = Math.max(2, w >> 1), rh = Math.max(2, h >> 1), rc = texn(rw, rh, I, gl.RGBA, T, 1, 1), rd = texn(rw, rh, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, 0), ao = texn(rw, rh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1), vo = texn(rw, rh, I, gl.RGBA, T, 1), bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2), bl = texn(bw, bh, I, gl.RGBA, T, 1, 1);
    const ms = Math.min(Power.m.fx > 1 ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES)), r1 = gl.createRenderbuffer(), r2 = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r1); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, I, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, r2); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, w, h);
    const m = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, m); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r1); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r2);
    R = { w, h, rw, rh, bw, bh, col, dep, rc, ao, bl, vo, m, vf: fbo(vo), f: fbo(col, dep), rf: fbo(rc, rd), af: fbo(ao), bf: fbo(bl), tx: [col, dep, rc, rd, ao, bl, vo], rb: [r1, r2] }; R.fb = [R.vf, R.m, R.f, R.rf, R.af, R.bf];
  }
  /* 從正上方量每個位置的高度，陰影和日光都用它 */
  function heights(w, h, draw) { if (!H) { const c = texn(1024, 1024, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1, 1), d = texn(1024, 1024, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, 0); H = { c, f: fbo(c, d) }; } gl.bindFramebuffer(gl.FRAMEBUFFER, H.f); gl.viewport(0, 0, 1024, 1024); gl.clearColor(0, 0, 0, 1); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(pr.top.p); gl.uniform3f(pr.top.u.uD, w, h, 4); draw(pr.top); gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, true, false); gl.useProgram(pr.und.p); gl.uniform3f(pr.und.u.uD, w, h, 4); draw(pr.und); gl.colorMask(true, true, true, true); gl.bindTexture(gl.TEXTURE_2D, H.c); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  const mirror = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, R.rf); gl.viewport(0, 0, R.rw, R.rh); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }, main = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.rc); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, R.m); gl.viewport(0, 0, R.w, R.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
  const tex = (i, x) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); };
  /* 太陽看到的深度：機台、人、堆高機都會擋光 */
  const SZ = 1536; function shadow(x, y, draw, SR = 15) { if (!SH) { const d = texn(SZ, SZ, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, 0); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); SH = { d, f: fbo(null, d) }; gl.drawBuffers([gl.NONE]); } const k = SR * 2 / SZ; sc = [Math.round(x / k) * k, Math.round(y / k) * k, SR]; gl.bindFramebuffer(gl.FRAMEBUFFER, SH.f); gl.viewport(0, 0, SZ, SZ); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); draw(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  /* 站在廠房中間往六個方向拍一圈，金屬和烤漆反射的就是真的廠房 */
  const CZ = 128, DIR = [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]];
  function cube(i, draw) { if (!CB) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, x); for (let k = 0; k < 6; k++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + k, 0, gl.RGBA8, CZ, CZ, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, w, gl.CLAMP_TO_EDGE); const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, CZ, CZ); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); CB = { x, f, n: 0 }; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, CB.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, CB.x, 0); gl.viewport(0, 0, CZ, CZ); gl.clearColor(.5, .55, .57, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); draw(DIR[i]); CB.n++; if (i === 5) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, CB.x); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  let one = null; const sunU = u => { if (u.uSh) { gl.uniform1i(u.uSh, 6); tex(6, SH.d); gl.uniform3f(u.uSc, ...sc); } };
  const common = u => { if (u.uH) { gl.uniform1i(u.uH, 2); tex(2, H && H.c); } if (SH) sunU(u); else if (u.uSh) gl.uniform1i(u.uSh, 6); if (u.uCb) { gl.uniform1i(u.uCb, 7); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_CUBE_MAP, CB && CB.x); gl.uniform1f(u.uEv, CB && CB.n > 5 ? 1 : 0); gl.uniform1i(u.uNt, 4); gl.uniform1i(u.uRt, 5); gl.uniform1f(u.uHm, 0); } if (u.uRf) { gl.uniform1i(u.uRf, 3); tex(3, R.rc); gl.uniform2f(u.uPx, 1 / R.w, 1 / R.h); } };
  const shp = () => ({ t: pr.sht, b: pr.shb, c: pr.shc, sc });
  function dust(V, C, D, tm) { const u = pr.dst.u; gl.useProgram(pr.dst.p); for (let i = 0; i < 6; i++) gl.disableVertexAttribArray(i); gl.uniformMatrix4fv(u.uV, false, V); gl.uniform3f(u.uE, ...C); gl.uniform3f(u.uD, ...D); gl.uniform1f(u.uSn, 1); gl.uniform1f(u.uTm, tm); gl.uniform1f(u.uPz, R.h); if (u.uH) gl.uniform1i(u.uH, 2); sunU(u); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, 900); gl.depthMask(true); gl.disable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
  function finish(P, tm, vw) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.m); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.f); gl.blitFramebuffer(0, 0, R.w, R.h, 0, 0, R.w, R.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, R.w, R.h, 0, 0, R.w, R.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(false); for (let i = 0; i < 6; i++) gl.disableVertexAttribArray(i); tex(0, R.col); gl.generateMipmap(gl.TEXTURE_2D);
    const Pv = [1 / P[0], 1 / P[5], P[10], P[14]], pass = (p, f, w, h, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.useProgram(p.p); set(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass(pr.ao, R.af, R.rw, R.rh, u => { tex(0, R.dep); gl.uniform1i(u.uZt, 0); gl.uniform4f(u.uP, Pv[0], Pv[1], -Pv[2], -Pv[3]); gl.uniform2f(u.uS, 1 / R.rw, 1 / R.rh); });
    pass(pr.br, R.bf, R.bw, R.bh, u => { tex(0, R.col); gl.uniform1i(u.uX, 0); }); tex(0, R.bl); gl.generateMipmap(gl.TEXTURE_2D);
    if (Power.m.fx > 1) vw = null; if (vw && SH) pass(pr.vol, R.vf, R.rw, R.rh, u => { tex(0, R.dep); gl.uniform1i(u.uZt, 0); gl.uniform4f(u.uP, Pv[0], Pv[1], -Pv[2], -Pv[3]); gl.uniform3f(u.uE, ...vw.e); gl.uniform3f(u.uF, ...vw.f); gl.uniform3f(u.uRi, ...vw.r); gl.uniform3f(u.uUp, ...vw.u); gl.uniform3f(u.uD, ...vw.d); if (u.uSn) gl.uniform1f(u.uSn, 1); gl.uniform1f(u.uTm, tm); if (u.uH) gl.uniform1i(u.uH, 2); sunU(u); });
    pass(pr.fin, null, R.w, R.h, u => { tex(0, R.col); tex(1, R.ao); tex(2, R.bl); tex(3, R.dep); gl.uniform1i(u.uX, 0); gl.uniform1i(u.uAo, 1); gl.uniform1i(u.uBl, 2); gl.uniform1i(u.uZt, 3); tex(4, R.vo); gl.uniform1i(u.uVo, 4); gl.uniform1f(u.uVn, vw && SH ? 1 : 0); gl.uniform4f(u.uP, Pv[0], Pv[1], -Pv[2], -Pv[3]); gl.uniform2f(u.uS, 1 / R.w, 1 / R.h); gl.uniform1f(u.uTm, tm % 7); }); gl.activeTexture(gl.TEXTURE0); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
  }
  /* 平滑法線：同一個位置、夾角小的面合在一起 */
  function normals(q, st, nv, L, S, ix, ni) {
    const fn = new Float32Array(ni), out = new Int8Array(nv * 4), key = new Map(), id = new Uint32Array(nv), P = (i, k) => q[i * st + k] / 65535 * S[k]; let m = 0; for (let i = 0; i < nv; i++) { const k = q[i * st] * 4294967296 + (q[i * st + 1] * 65536 + q[i * st + 2]); let j = key.get(k); if (j === undefined) key.set(k, j = m++); id[i] = j; }
    const head = new Int32Array(m).fill(-1), nx = new Int32Array(ni); for (let f = 0; f < ni; f += 3) { const a = ix[f], b = ix[f + 1], c = ix[f + 2], x1 = P(b, 0) - P(a, 0), y1 = P(b, 1) - P(a, 1), z1 = P(b, 2) - P(a, 2), x2 = P(c, 0) - P(a, 0), y2 = P(c, 1) - P(a, 1), z2 = P(c, 2) - P(a, 2); fn[f] = y1 * z2 - z1 * y2; fn[f + 1] = z1 * x2 - x1 * z2; fn[f + 2] = x1 * y2 - y1 * x2; for (let e = 0; e < 3; e++) { const j = id[ix[f + e]]; nx[f + e] = head[j]; head[j] = f + e; } }
    const own = new Float32Array(nv * 3); for (let f = 0; f < ni; f += 3) for (let e = 0; e < 3; e++) { const v = ix[f + e] * 3; own[v] += fn[f]; own[v + 1] += fn[f + 1]; own[v + 2] += fn[f + 2]; }
    for (let i = 0; i < nv; i++) { let ax = own[i * 3], ay = own[i * 3 + 1], az = own[i * 3 + 2], l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; let x = 0, y = 0, z = 0; for (let e = head[id[i]]; e >= 0; e = nx[e]) { const f = e - e % 3, u = fn[f], v = fn[f + 1], w = fn[f + 2], k = Math.hypot(u, v, w); if (k && (u * ax + v * ay + w * az) / k > .72) { x += u; y += v; z += w; } } l = Math.hypot(x, y, z) || 1; out[i * 4] = Math.round(x / l * 127); out[i * 4 + 1] = Math.round(y / l * 127); out[i * 4 + 2] = Math.round(z / l * 127); } return out;
  }
  return { init, size, heights, shadow, cube, shp, dust, get cubes() { return CB ? CB.n : 0; }, recube() { if (CB) CB.n = 0; },  mirror, main, finish, common, normals, get ok() { return ok; }, lost() { R = H = SH = CB = null; ok = 0; } };
})();
