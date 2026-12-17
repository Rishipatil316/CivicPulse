import { useState } from 'react'
import { Lightbulb, Trash2, Construction, ChevronRight } from 'lucide-react'

const range = n => Array.from({length:n}, (_,i)=>i)
const ground = 'matrix(1 .5 -1 .5 300 116)'
const project = (x,y) => `translate(${300+x-y} ${116+(x+y)/2})`

function Building({x,y,w,h,color}) {
  const cols = Math.floor(w/16)
  return <g transform={project(x,y)}>
    <path fill="#145957" opacity=".17" d={`M0 0l${w} ${-w/2} 36 13 -${w} ${w/2}z`}/>
    {[1,-1].map(side=><g key={side} transform={`matrix(${side} -.5 0 1 0 0)`}>
      <rect y={-h} width={w} height={h} fill={side===1?color:'#fffdf3'}/>
      {range(Math.floor(h/21)).map(i=><g key={i} transform={`translate(0 ${-h+9+i*21})`}>
        {range(cols).map(j=><rect key={j} x={5+j*w/cols} width={w/cols-8} height="11" rx="1" fill={side===1?'#27657c':'#77b5bb'}/>)}
        <rect y="11" width={w} height="3" fill="#174e67" opacity=".13"/>
      </g>)}
      <rect y={-h} width={w} height="5" fill={color}/>
    </g>)}
    <g transform={`translate(0 ${-h}) matrix(1 -.5 -1 -.5 0 0)`}>
      <rect width={w} height={w} fill="#fffef8"/>
      <rect x="5" y="5" width={w-10} height={w-10} fill={color} opacity=".64"/>
      <rect x="12" y="12" width="23" height="15" fill="white"/>
    </g>
  </g>
}

const examples = [
  [Construction,'Pothole on Market Road','In progress','#ea622c',48,56],
  [Lightbulb,'Broken streetlight','Resolved','#008675',27,31],
  [Trash2,'Overflowing bins','Reported','#416ade',76,37]
]

export default function Neighborhood(){
  const [selected,select] = useState(0)
  const [Icon,title,status,color] = examples[selected]
  return <div className="district">
    <svg viewBox="0 0 600 490" aria-hidden="true">
      <defs>
        <linearGradient id="leaf"><stop stopColor="#96d75d"/><stop offset="1" stopColor="#009775"/></linearGradient>
        <g id="tree"><ellipse rx="15" ry="6" cx="6" fill="#196963" opacity=".25"/><path stroke="#82593f" strokeWidth="4" d="M0 0v-24"/><ellipse cy="-26" rx="13" ry="20" fill="url(#leaf)"/></g>
      </defs>
      <g transform="translate(0 14)"><rect transform={ground} width="278" height="278" rx="19" fill="#60bba7"/></g>
      <g transform={ground}>
        <rect width="278" height="278" rx="19" fill="#b6e892"/>
        {[0,90].map(angle=><g key={angle} transform={`rotate(${angle} 139 139)`}>
          <rect x="105" width="68" height="278" fill="#f9f5e5"/>
          <rect x="114" width="50" height="278" fill="#526983"/>
        </g>)}
        {[0,90,180,270].map(angle=><g key={angle} transform={`rotate(${angle} 139 139)`}>
          <path d="M139 1V90" stroke="#fff" strokeWidth="2" strokeDasharray="12 8"/>
          {range(7).map(i=><rect key={i} x={117+i*6} y="98" width="4" height="12" fill="white"/>)}
          <rect x="10" y="10" width="87" height="87" rx="10" fill="#e9efe0"/>
        </g>)}
        <path d="M180 180h90v90h-90z" fill="#9fdb75"/>
        <ellipse cx="222" cy="221" rx="32" ry="23" fill="#55cde1" stroke="#fff7d5" strokeWidth="6"/>
      </g>
      <Building x={85} y={84} w={67} h={134} color="#72c6c7"/>
      <Building x={69} y={244} w={54} h={88} color="#ffae68"/>
      <Building x={246} y={74} w={57} h={110} color="#89b6ec"/>
      <Building x={101} y={201} w={43} h={53} color="#55bca4"/>
      <Building x={209} y={102} w={41} h={48} color="#f99463"/>
      {[[9,173],[88,255],[47,262],[102,230],[96,87],[180,84],[257,37],[260,85],[188,210],[200,248],[215,259],[255,210],[255,235],[241,254],[181,185]].map(([x,y])=><use key={x} href="#tree" transform={project(x,y)}/>)}
      {[[151,222,1],[197,151,-1],[126,62,1]].map(([x,y,d])=><g key={x} transform={project(x,y)+' scale('+d+' 1) skewY(-26)'}>
        <rect x="-17" y="-11" width="34" height="14" rx="4" fill="#112f49"/>
        <rect x="-18" y="-16" width="36" height="14" rx="4" fill={x===151?'#ffc233':'white'}/>
        <rect x="-10" y="-20" width="20" height="10" rx="3" fill="#285675"/>
      </g>)}
    </svg>
    {examples.map(([Marker,label,,tone,x,y],i)=><button key={label} className="marker" style={{left:x+'%',top:y+'%',background:tone}} aria-label={label} aria-pressed={selected===i} onClick={()=>select(i)}><Marker/></button>)}
    <button className="report-preview" onClick={()=>select((selected+1)%examples.length)} aria-label="Next example report">
      <Icon color={color}/><span aria-live="polite"><small>Example report &middot; {status}</small>{title}</span><ChevronRight size={18}/>
    </button>
  </div>
}
