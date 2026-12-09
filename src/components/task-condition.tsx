import type { Task } from "@/lib/tasks";
import { MathFormula } from "./math-formula";
import { TriangleDiagram } from "./illustrations";

function NumberLineDiagram({diagram}:{diagram:Extract<NonNullable<Task["diagram"]>,{type:"number-line"}>}){
  const left=48,right=752,axisY=82,range=diagram.max-diagram.min;
  const x=(value:number)=>left+(value-diagram.min)/range*(right-left);
  const tickCount=Math.round(range/diagram.step);
  const ticks=Array.from({length:tickCount+1},(_,i)=>diagram.min+i*diagram.step);
  const description=[...(diagram.points??[]).map(point=>`${point.label}: ${point.value}`),...(diagram.interval?[`${diagram.interval.label}: ${diagram.interval.from}…${diagram.interval.to}`]:[])].join(", ");
  return <div className="task-number-line-wrap">
    <svg className="task-number-line" viewBox="0 0 800 132" role="img" aria-label={`Числовая прямая. ${description}`}>
      <line x1={left} y1={axisY} x2={right} y2={axisY} stroke="currentColor" strokeWidth="2"/>
      <path d={`M ${left} ${axisY} l 9 -5 v 10 z M ${right} ${axisY} l -9 -5 v 10 z`} fill="currentColor"/>
      {ticks.map((value,i)=>{
        const px=x(value),major=Math.abs(value-Math.round(value))<1e-8;
        return <g key={i}><line x1={px} y1={axisY-(major?9:5)} x2={px} y2={axisY+(major?9:5)} stroke="currentColor" strokeWidth="1.5"/>{major&&<text x={px} y={axisY+27} textAnchor="middle">{Math.round(value)}</text>}</g>;
      })}
      {diagram.interval&&(()=>{const item=diagram.interval,from=x(item.from),to=x(item.to),mid=(from+to)/2;return <g>
        <line x1={from} y1="45" x2={to} y2="45" stroke="var(--accent-strong, #557d63)" strokeWidth="7" strokeLinecap="round"/>
        <circle cx={from} cy="45" r="6" fill={item.fromClosed?"var(--accent-strong, #557d63)":"var(--surface, #fff)"} stroke="var(--accent-strong, #557d63)" strokeWidth="2"/>
        <circle cx={to} cy="45" r="6" fill={item.toClosed?"var(--accent-strong, #557d63)":"var(--surface, #fff)"} stroke="var(--accent-strong, #557d63)" strokeWidth="2"/>
        <text x={mid} y="29" textAnchor="middle">{item.label}</text>
      </g>;})()}
      {diagram.points?.map((point,i)=>{const px=x(point.value),row=i%2;return <g key={`${point.label}-${i}`}>
        <line x1={px} y1={axisY-1} x2={px} y2={row?58:40} stroke="var(--accent-strong, #557d63)" strokeWidth="2"/>
        <circle cx={px} cy={axisY} r="5" fill="var(--accent-strong, #557d63)"/>
        <text x={px} y={row?53:35} textAnchor="middle">{point.label}</text>
      </g>;})}
    </svg>
  </div>;
}

/** The same complete condition in the reader and answer card; no answers or hints. */
export function TaskCondition({task,prompt=task.prompt}:{task:Task;prompt?:string}){
  return <>
    <p className="task-prompt">{prompt}</p>
    {task.resources && <section aria-label="Материалы задания"><h2>Материалы задания</h2><ul>
      {task.resources.map(resource=><li key={resource.name}><a download={resource.name} href={`data:text/plain;charset=utf-8,${encodeURIComponent(resource.content)}`}>{resource.name} · скачать</a></li>)}
    </ul></section>}
    {task.diagram?.type==="right-triangle"&&<div className="task-diagram-wrap">
      <TriangleDiagram adjacent={task.diagram.adjacent} opposite={task.diagram.opposite}/><span className="task-diagram-caption">Рисунок к условию</span>
    </div>}
    {task.diagram?.type==="number-line"&&<NumberLineDiagram diagram={task.diagram}/>}
    {task.conditionLatex&&<div className="task-condition-expression"><MathFormula latex={task.conditionLatex} block/></div>}
  </>;
}
