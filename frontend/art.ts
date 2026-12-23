function art(k:number,id:string){
 const [sky,day,ink]=[['#29205e','#e5a9de','#211c43'],['#412662','#ff927e','#231b40'],['#10325d','#70dcd8','#102544']][k]
 const city=repeat(28,i=>`<rect x="${i*15}" y="${92+i*47%78}" width="17" height="190"/>${repeat(6,j=>`<rect x="${i*15+4}" y="${98+i*47%78+j*9}" width="6" height="3" fill="#ffbe84" opacity="${(i+j)%3?.48:0}"/>`)}`)
 const pine=repeat(21,i=>`<path transform="translate(${i*20} 222) scale(${.25+Math.abs(10-i)*.07+i*7%5*.1})" d="M-22 0L-9 -30H-17L-7 -51H-12L0 -92L12 -51H7L17 -30H9L22 0Z"/>`)
 return `<svg viewBox="0 0 400 220" aria-hidden="true"><defs><linearGradient id="g${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".74" stop-color="${day}"/><stop offset="1" stop-color="${ink}"/></linearGradient></defs><rect width="400" height="220" fill="url(#g${id})"/>
 ${repeat(52,i=>`<circle cx="${i*83%400}" cy="${i*i%119}" r="${i%4===0?1.3:.6}" fill="white"/>`)}
 <g transform="translate(${[257,153,230][k]} 88)"><circle r="58" fill="#fff" opacity=".09"/><circle r="48" fill="#fff2d7"/>${k===2?'<ellipse rx="90" ry="12" transform="rotate(-22)" stroke="#fff" stroke-width="4" fill="none"/>':''}</g>
 <g fill="${ink}"><path opacity=".36" d="M0 130L67 84L135 137L187 109L261 157L351 88L400 110V220H0Z"/>
 ${k===1?city:k===0?`<path opacity=".68" d="M0 83L102 143L146 133L255 187L400 99V220H0Z"/>${pine}`:`<path d="M0 137L75 169H320L400 123V220H0Z"/>${repeat(16,i=>`<path stroke="#93e2ee" opacity=".6" d="M${(i*97)%350} ${172+i*3}h${15+i*3}"/>`)}<path d="M122 171L145 112V171ZM150 171V139L166 171Z" fill="#ffedd8"/>`}
 <path d="M0 198Q90 171 200 205T400 180V220H0Z"/></g></svg>`
}
