// Single-stroke pen paths. The cap line is y=0 and the baseline is y=32.
// The small overlaps and open loops are intentional, like a dry-erase pen.
const alphabet={
 Z:[24,'M2 1 Q13 0 22 1 L2 31 Q13 32 23 31'],
 Q:[27,'M13 1 C-4 0 -2 32 12 32 C29 33 29 1 13 1 M16 23 L28 37'],
 R:[23,'M3 32 L3 1 C28 -3 25 16 4 17 Q14 24 21 32'],
 M:[28,'M2 32 L3 0 L14 22 L25 0 L26 32'],
 H:[24,'M2 0 L3 32 M21 0 L21 32 M2 17 L21 16'],
 A:[24,'M1 32 L12 0 L22 32 M6 21 L19 21'],
 a:[20,'M15 17 C12 9 2 14 2 24 C2 35 12 33 15 18 M15 13 Q14 26 17 32'],
 b:[19,'M2 0 Q4 17 3 32 M3 24 C9 3 21 15 15 26 Q11 34 3 30'],
 c:[17,'M14 15 C10 9 1 16 2 25 Q3 36 15 29'],
 d:[20,'M15 16 C10 9 2 16 2 25 C2 35 13 34 15 18 M15 -1 Q14 20 17 32'],
 e:[18,'M2 23 C18 21 17 9 9 13 C4 14 1 22 3 28 Q6 36 16 28'],
 f:[14,'M5 33 Q4 11 7 4 Q10 -3 15 3 M0 16 Q7 14 13 15'],
 g:[20,'M15 15 C8 7 0 21 3 28 Q9 38 16 15 C16 31 19 43 11 44 Q5 45 2 40'],
 h:[20,'M2 0 Q4 22 3 32 C5 16 16 3 16 23 L17 32'],
 i:[8,'M3 13 Q3 23 5 32 M3 5 L3 6'],
 j:[10,'M6 13 Q10 52 -3 41 M6 5 L6 6'],
 k:[19,'M2 -1 Q4 18 3 32 M16 12 L4 23 Q10 27 17 32'],
 l:[9,'M3 0 Q2 12 5 32'],
 m:[29,'M2 14 L3 32 C4 18 13 1 13 30 C15 9 25 6 25 23 L26 32'],
 n:[20,'M2 13 Q3 25 3 32 C5 15 16 2 16 24 L17 32'],
 o:[20,'M10 13 C-2 12 0 33 10 32 C19 31 20 14 10 12'],
 p:[19,'M2 12 Q4 32 3 43 M3 23 C9 5 20 13 15 25 Q11 33 4 30'],
 q:[20,'M16 15 C9 8 0 19 3 29 C7 35 14 27 16 14 L17 43'],
 r:[14,'M2 14 Q4 22 3 32 C3 23 7 11 14 14'],
 s:[17,'M14 15 C10 8 -3 18 7 22 C25 28 9 36 2 30'],
 t:[14,'M6 4 Q5 27 8 31 Q10 33 14 30 M0 15 Q6 14 13 14'],
 u:[20,'M2 13 C1 37 10 38 15 17 L15 12 Q15 25 17 32'],
 v:[19,'M1 13 Q4 24 10 33 Q14 18 17 12'],
 w:[26,'M1 13 Q4 25 7 32 L13 15 L19 32 L24 12'],
 x:[18,'M2 14 L16 32 M16 12 Q10 19 2 32'],
 y:[19,'M1 13 Q4 25 10 31 M17 12 Q12 33 6 42 Q4 45 0 41'],
 z:[18,'M1 14 L16 13 L3 31 L17 31'],
 C:[25,'M21 5 C12 -8 0 6 2 22 Q4 40 23 28'],
 D:[25,'M3 0 Q3 19 5 33 M2 1 C26 -4 33 32 3 32'],
 F:[21,'M4 33 L3 1 Q13 1 21 0 M2 16 Q10 14 17 15'],
 I:[18,'M1 1 L13 0 M7 1 Q6 12 8 31 M2 32 L14 31'],
 J:[23,'M7 1 Q14 2 23 0 M18 1 C20 25 19 33 11 33 Q3 33 1 24'],
 L:[21,'M3 0 Q2 19 4 31 Q12 32 20 30'],
 P:[23,'M3 1 Q4 16 4 32 M2 2 C24 -6 30 18 4 18'],
 S:[23,'M20 5 C14 -6 -5 5 7 13 Q28 20 18 30 Q10 36 1 26'],
 T:[25,'M0 2 Q11 0 24 1 M12 2 Q12 17 14 32'],
 U:[25,'M3 1 C2 22 2 33 12 32 C22 31 22 20 21 0'],
 0:[22,'M11 0 C-4 0 0 33 12 32 C25 31 21 2 10 1'],
 1:[16,'M1 8 L10 1 Q10 15 11 32'],
 2:[22,'M1 8 C9 -5 25 0 15 15 L2 31 Q12 32 21 30'],
 3:[22,'M2 5 Q15 -6 18 5 Q20 10 9 16 C30 16 20 42 1 28'],
 4:[22,'M15 33 L16 0 Q10 9 1 22 L21 21'],
 5:[22,'M19 1 Q11 0 4 1 L3 14 C18 5 26 24 16 31 Q8 35 1 26'],
 6:[22,'M17 1 C7 -3 -5 27 8 32 C22 37 25 10 10 15 L3 21'],
 7:[22,'M1 1 L20 0 Q13 13 7 33 M6 16 L18 15'],
 8:[22,'M10 16 C-3 10 6 -4 15 1 C25 9 7 15 4 22 C0 32 17 37 20 27 Q20 20 10 16'],
 9:[22,'M18 10 C17 -5 0 -2 2 11 C4 20 12 19 18 9 Q20 21 12 33'],
 '.':[8,'M3 30 L4 31']
}
const cache=new Map()
export function handwritten(title,row,passed){
 if([...title].some(c=>c!==' '&&!alphabet[c]&&!alphabet[c.toLowerCase()])){
   return '<span class="plainInk">'+(row+1)+'. '+title+'</span>'
 }
 const key=title+row+passed
 if(cache.has(key))return cache.get(key)
 let seed=301+829*row
 const vary=amount=>((seed=seed*16807%2147483647)/2147483647-.5)*2*amount
 const dec=n=>n.toFixed(2)
 let path='',x=0
 function write(text){
   let baseline=0
   for(const c of text){
     if(c===' '){x+=14+vary(2);baseline=vary(1.3);continue}
     const [width,d]=alphabet[c]||alphabet[c.toLowerCase()]
     // Each occurrence has its own pen path, angle, spacing and pressure.
     const y=baseline+vary(1.05)
     const stroke=d.replace(/-?\d+/g,n=>dec(Number(n)+vary(.72)))
     const transform=`translate(${dec(x)} ${dec(y)}) rotate(${dec(vary(3.2))} 8 22) skewX(${dec(vary(3))}) scale(${dec(1+vary(.055))} ${dec(1+vary(.044))})`
     path+=`<path d="${stroke}" transform="${transform}" stroke-width="${dec(1.92+vary(.2))}" opacity="${dec(.91+vary(.08))}"/>`
     x+=width+1.55+vary(1.05)
   }
 }
 x=(row>=9?1:21)+vary(3)
 write(String(row+1)+'.')
 x=74+vary(4)
 write(title)
 const end=Math.round(x)
 const tick=passed?'<path class="tick" d="M-11 20 Q-7 24 -5 29 Q-2 17 4 5" stroke-width="2.7"/>':''
 const line=`<path class="underline" d="M72 40 Q${end*.52} ${dec(35+vary(4))} ${end} 39" stroke-width="2"/>`
 const html=`<svg class="writing" viewBox="0 0 650 57" aria-hidden="true"><g transform="translate(0 ${dec(10+vary(1.9))}) rotate(${dec(vary(.53))})">${path}${tick}${line}</g></svg>`
 cache.set(key,html)
 return html
}
