/* Roux FB geometry coach. No libraries; analyses actual cubies, not move-name guesses. */
(function(root){'use strict';
const geometry=[[[0,1,0],[1,0,0],[0,0,1]],[[1,0,0],[0,0,-1],[0,-1,0]],[[0,0,1],[1,0,0],[0,-1,0]],[[0,-1,0],[1,0,0],[0,0,-1]],[[-1,0,0],[0,0,1],[0,-1,0]],[[0,0,-1],[-1,0,0],[0,-1,0]]];
const names=['L','DL','FL','DLF','BL','DBL'];
const jp=['左センター','DLエッジ','手前エッジ','手前コーナー','奥エッジ','奥コーナー'];
const home=[[-1,0,0],[-1,-1,0],[-1,0,1],[-1,-1,1],[-1,0,-1],[-1,-1,-1]];
const labels=['DLから組む','既存ペア・DL後入れ','F/Bで直接挿入','F2/B2で直接挿入','M列で運ぶ・ペア作成','Line + Line','残りのペアを先読み'];
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),eq=(a,b)=>a.every((x,i)=>x===b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dirs=geometry.map(g=>g[0]);const rotations=dirs.flatMap(x=>dirs.filter(y=>dot(x,y)===0).map(y=>[x,y,cross(x,y)]));
const rot=(r,v)=>[0,1,2].map(i=>r[0][i]*v[0]+r[1][i]*v[1]+r[2][i]*v[2]);
function where(p){return (p[1]===1?'U':p[1]===-1?'D':'')+(p[0]===1?'R':p[0]===-1?'L':'')+(p[2]===1?'F':p[2]===-1?'B':'')||'中心';}
function facelets(frame){const map=new Map();geometry.forEach(([n,r,d],f)=>{for(let i=0;i<9;i++){const u=i%3-1,v=(i/3|0)-1,p=n.map((x,k)=>x+u*r[k]+v*d[k]);const k=p.join(',');if(!map.has(k))map.set(k,{p,st:[]});map.get(k).st.push({n,c:frame[f*9+i]});}});return [...map.values()];}
const signature=q=>q.st.map(s=>s.c).sort().join('|');
function identify(frames){const target=facelets(frames.at(-1));const reference=home.map(p=>target.find(q=>eq(q.p,p)));return {reference,states:frames.map(frame=>{const map=new Map(facelets(frame).map(q=>[signature(q),q]));return reference.map(q=>map.get(signature(q)));})};}
function rigid(p,ref,ids){return rotations.some(r=>{const a=ids[0];return ids.every(i=>eq(sub(p[i].p,p[a].p),rot(r,sub(ref[i].p,ref[a].p)))&&ref[i].st.every(s=>p[i].st.some(t=>t.c===s.c&&eq(t.n,rot(r,s.n)))));});}
function inspect(p,ref){const match=ids=>rigid(p,ref,ids);const pair=[match([2,3]),match([4,5])],attach=[match([0,2,3]),match([0,4,5])],square=[match([0,1,2,3]),match([0,1,4,5])];const dl=match([0,1]),mid=match([2,0,4]),bottom=match([3,1,5]);const full=match([0,1,2,3,4,5]);const exact=p.map((q,i)=>eq(q.p,ref[i].p)&&q.st.every(s=>ref[i].st.some(t=>s.c===t.c&&eq(s.n,t.n))));return {p,pair,attach,square,dl,mid,bottom,full,exact};}
const side=['手前','奥'];
function explain(a,b,m){const tags=new Set(),lines=[];const newly=(x,y)=>!x&&y;const face=m[0],direct=/^[FB]/.test(m),half=m.includes('2');
if(/^[xyz]/.test(m))return {tags:[],text:`${m}：キューブ全体を持ち替え、基準の向きに戻す。ブロック内のつながりはそのまま。`};
if(newly(a.dl,b.dl)){if(a.pair.some(Boolean)&&!a.dl){tags.add(2);lines.push('既存ペアを活かし、DLを左センターにつなげる。');}else{tags.add(1);lines.push('DLエッジを左センターにつなげる。');}}
for(let i=0;i<2;i++){
 if(newly(a.pair[i],b.pair[i])){lines.push(`${side[i]}のエッジとコーナーを正しい向きでペアにする。`);if(face==='M'||face==='r'||face==='l')tags.add(5);else tags.add(2);}
 if(a.pair[i]&&newly(a.attach[i],b.attach[i])){if(direct){tags.add(half?4:3);lines.push(`${side[i]}の既存ペアを${m}でまとめて左センター側に入れる。`);}else{tags.add(2);lines.push(`${side[i]}の既存ペアをまとめて左センター側につなげる。`);}}
 if(newly(a.square[i],b.square[i]))lines.push(`${side[i]}の2×2スクエア完成。`);
 if(a.square[i]&&!b.square[i])lines.push(`${side[i]}のスクエアを一時的に崩す。`);
 else if(a.pair[i]&&!b.pair[i])lines.push(`${side[i]}のペアを一時的に離す。`);
}
if(newly(a.mid,b.mid)&&!b.full){tags.add(6);lines.push('中段のエッジ・センター・エッジが一直線につながる。');}
if(newly(a.bottom,b.bottom)&&!b.full){tags.add(6);lines.push('下段用のコーナー・DL・コーナーが正しい向きで一直線になる。');}
if(a.mid&&a.bottom&&!a.full&&b.full){tags.add(6);lines.push('2本の1×3の列を合体。');}
if(face==='M'||face==='r'||face==='l'){const moved=[1,2,4].filter(i=>!eq(a.p[i].p,b.p[i].p));if(moved.length){if(face==='M')tags.add(5);lines.push(`${face==='M'?'M列':'ワイド回転'}で${moved.map(i=>jp[i]+' '+where(a.p[i].p)+'→'+where(b.p[i].p)).join('、')}。`);}}
if(!lines.length){const moved=[1,2,3,4,5].filter(i=>!eq(a.p[i].p,b.p[i].p)||a.p[i].st.some(s=>!b.p[i].st.some(t=>s.c===t.c&&eq(s.n,t.n))));lines.push(moved.length?'位置・向きの調整：'+moved.map(i=>jp[i]+' '+where(a.p[i].p)+'→'+where(b.p[i].p)).join('、')+'。':'FB対象パーツはそのまま。');}
if(!a.full&&b.full)lines.push('6個のパーツがつながり、FB完成。');return {tags:[...tags],text:m+'：'+lines.join(' ')};}
function trial(p,m){const spec={U:[1,1,-1],D:[1,-1,1],R:[0,1,-1],L:[0,-1,1],F:[2,1,-1],B:[2,-1,1],M:[0,0,1],r:[0,2,-1]}[m[0]];if(!spec)return null;const [a,l,d]=spec,t=((d*(m.includes('2')?2:m.includes("'")?-1:1))%4+4)%4;function turn(v){let q=v.slice(),i=(a+1)%3,j=(a+2)%3;for(let k=0;k<t;k++)[q[i],q[j]]=[-q[j],q[i]];return q;}return p.map(q=>(l===2?q.p[a]>=0:q.p[a]===l)?{...q,p:turn(q.p),st:q.st.map(v=>({...v,n:turn(v.n)}))}:q);}
function analyze(states,ref,moves){const s=states.map(p=>inspect(p,ref));const notes=moves.map((m,i)=>explain(s[i],s[i+1],m));
// Detect observable look-ahead pattern, not a claim about solver intent: move intact opposite pair before first square, then insert it intact.
for(let i=0;i+2<s.length;i++){for(let j=0;j<2;j++){let k=1-j;if(!s[i].pair[k]||!s[i+1].pair[k]||eq(s[i].p[k===0?2:4].p,s[i+1].p[k===0?2:4].p)||s[i].square[j]||s[i+1].square[j])continue;if(s[i+2].square[j]&&s[i+2].pair[k]&&!s[i+2].attach[k]&&s[i+3]?.attach[k]&&s[i+3].square[j]){const hypothetical=trial(s[i].p,moves[i+1]);if(!hypothetical)continue;const h=inspect(hypothetical,ref);if(h.square[j]&&!h.pair[k]){notes[i].tags.push(7);notes[i].text+=' 先に'+moves[i+1]+'を回すと'+side[k]+'ペアが離れる。先にこの手で逃がせば、スクエアの次にそのペアを入れられる。';}}}}
return {states:s,notes};}
function fromFrames(frames,moves){const {reference,states}=identify(frames);return analyze(states,reference,moves);}
function fromCubies(frames,ref,moves){return analyze(frames.map(q=>q.filter(p=>p.id>=0).sort((a,b)=>a.id-b.id)),ref.filter(p=>p.id>=0).sort((a,b)=>a.id-b.id),moves);}
function overview(s){let a=[];if(s.dl)a.push('DL接続済み');for(let i=0;i<2;i++){if(s.square[i])a.push(side[i]+'スクエア完成');else if(s.attach[i])a.push(side[i]+'ペア接続済み');else if(s.pair[i])a.push(side[i]+'ペアあり');}if(s.mid&&s.bottom&&!s.full)a.push('2本の列が完成');else if(s.mid&&!s.full)a.push('中段の列あり');else if(s.bottom&&!s.full)a.push('下段用の列あり');return a.length?a.join(' ／ '):'まだ完成した接続・ペアはありません。';}
const api={fromFrames,fromCubies,overview,labels,jp,names,where};if(typeof module!=='undefined')module.exports=api;else root.FBCoach=api;
})(typeof globalThis!=='undefined'?globalThis:this);
