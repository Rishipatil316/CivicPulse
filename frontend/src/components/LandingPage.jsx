import { useEffect, useState } from 'react'
import { ArrowRight, Map, Camera, Users, CircleCheck, Construction, Trash2, Lightbulb, Droplets, ChevronDown, Radio } from 'lucide-react'
import Neighborhood from './Neighborhood'
import { getPublicStats } from '../api/issueApi'
import './landing.css'

const steps = [
  [Camera,'Pin the problem','Add a photo, describe the issue and mark the exact spot on the map.'],
  [Users,'Gather support','Neighbors can support an existing report so local teams see who is affected.'],
  [CircleCheck,'Follow the fix','Check the status as your report moves from pending to in progress to resolved.']
]
const topics = [
  [Construction,'Roads','Describe the damage and include the nearest junction.'],
  [Trash2,'Waste','Mention how long the waste has been there and whether it blocks a path.'],
  [Lightbulb,'Lighting','Include the pole number or the nearest landmark.'],
  [Droplets,'Water','Describe where the leak starts and whether water is pooling.']
]
const questions = [
  ['Can I explore reports without signing in?', 'Yes. Open the issue map to browse public reports. Create an account to submit your own.'],
  ['What if someone already reported the problem?', 'Sign in and support their report. This keeps updates for the same issue in one place.'],
  ['Who updates the status?', 'Ward administrators update the report as work progresses. You can follow its status in Community Reports.']
]

export default function LandingPage({onOpenAuth,onViewLiveMap}){
  const [stats,setStats] = useState(null)
  const [topic,setTopic] = useState(0)
  useEffect(()=>{
    let active = true
    getPublicStats().then(({data})=>{
      if(active) setStats(Array.isArray(data?.recentlyResolved) ? data : false)
    }).catch(()=>{if(active) setStats(false)})
    return ()=>{active=false}
  },[])
  return <div className="welcome">
    <section className="intro">
      <div>
        <div className="eyebrow"><Radio size={18}/> Community issue tracker</div>
        <h1>Your street.<br/><em>Your voice.</em></h1>
        <p>Report local problems, rally your neighbors and track repairs from the first photo to the final fix.</p>
        <div className="actions">
          <button onClick={()=>onOpenAuth('register')}>Report an issue <ArrowRight size={19}/></button>
          <button onClick={onViewLiveMap}><Map size={19}/> View issue map</button>
        </div>
      </div>
      <Neighborhood/>
    </section>
    <section id="how-it-works">
      <h2>How it works</h2>
      <div className="process">{steps.map(([Icon,title,body],i)=><article key={title}>
        <div><Icon/> <span>0{i+1}</span></div><h3>{title}</h3><p>{body}</p>
      </article>)}</div>
    </section>
    <section id="categories">
      <h2>What can you report?</h2>
      <div className="topics">{topics.map(([Icon,name],i)=><button key={name} onClick={()=>setTopic(i)} aria-pressed={topic===i}><Icon/>{name}</button>)}</div>
      <p aria-live="polite"><strong>Reporting tip</strong> &mdash; {topics[topic][2]}</p>
    </section>
    <section id="resolved">
      <h2>Recently resolved</h2>
      {!stats ? <p>{stats===null?'Loading reports...':'Community reports are temporarily unavailable.'}</p> :
        <><p>{stats.totalResolved} of {stats.totalReported} reports resolved across the community.</p>
        {stats.recentlyResolved.slice(0,4).map(issue=><div key={issue._id} className="fixed-report"><CircleCheck/>{issue.title}<small>{issue.location?.address}</small></div>)}</>}
    </section>
    <section id="faq"><h2>Frequently asked questions</h2>
      {questions.map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={20}/></summary><p>{a}</p></details>)}
    </section>
  </div>
}
