export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const out=t=>1-Math.pow(1-t,3);            // calm ease-out
export const out5=t=>1-Math.pow(1-t,5);
export const inn=t=>t*t*t;
export const io=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
export const sine=t=>.5-.5*Math.cos(Math.PI*t);
export const lin=t=>t;
// progress of t inside [a,b], eased
export const pr=(t,a,b,e=out)=>e(clamp((t-a)/(b-a)));
// in and out window
export const win=(t,a,b,c,d,e1=out,e2=inn)=>pr(t,a,b,e1)*(1-pr(t,c,d,e2));
// keyframes: [time,value,ease-to-here]
export function kf(t,ks){ if(t<=ks[0][0])return ks[0][1];
  for(let i=1;i<ks.length;i++) if(t<ks[i][0]){const a=ks[i-1],b=ks[i];const k=(b[2]||io)((t-a[0])/(b[0]-a[0]));
    return Array.isArray(a[1])?a[1].map((v,j)=>lerp(v,b[1][j],k)):lerp(a[1],b[1],k);}
  return ks[ks.length-1][1]; }
export function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
