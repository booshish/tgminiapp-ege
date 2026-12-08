"use client";
import {useState} from "react";
import type {LearningState} from "@/lib/learning-events";
import type {Exam} from "@/lib/navigation";
import {answeredGroups} from "@/lib/answered-tasks";
import {subjectTitle,isActiveSubject,type SubjectId} from "@/lib/subjects";
import {ExamPicker,PageIntro} from "@/components/ui";
import "@/components/study-tools.css";
export function AnsweredScreen({state,exam,subject,onSelection,onOpen,onBack}:{state:LearningState;exam:Exam;subject:SubjectId;onSelection:(exam:Exam,subject:SubjectId)=>void;onOpen:(id:string)=>Promise<void>;onBack:()=>void}){
 const [error,setError]=useState("");const [opening,setOpening]=useState(false);
 const groups=answeredGroups(state,exam,subject);
 return <section className="study-tools-page">
  <button type="button" className="back-link" onClick={onBack}>← К заданиям</button>
  <PageIntro eyebrow="ИСТОРИЯ ОТВЕТОВ" title="Уже отвеченные задания">Сохранённые результаты, включая неверные ответы и пропуски. Повторение по сроку не удаляет историю.</PageIntro>
  <ExamPicker exam={exam} subjectId={subject} onChange={e=>onSelection(e,isActiveSubject(e,subject)?subject:"math")} onSubjectChange={s=>onSelection(exam,s)}/>
  {error&&<p role="alert">{error}</p>}
  {!groups.length&&<p role="status">По выбранному экзамену и предмету пока нет сохранённых ответов.</p>}
  {groups.map(g=><section className="study-tool-card" key={`${g.exam}-${g.subjectId}-${g.level}-${g.number}`} aria-label={`${g.exam} · ${subjectTitle(g.subjectId as SubjectId)} · №${g.number??"—"}`}>
   <h2>{g.exam} · {subjectTitle(g.subjectId as SubjectId)}{g.level?` · ${g.level==="base"?"База":"Профиль"}`:""} · {g.number===null?"Учебные задания":`№${g.number}`}</h2>
   <ul>{g.items.map((item,i)=><li key={item.id} data-answered-task={item.id}>
    <p>Задача {i+1} · {item.label}</p>
    <button type="button" className="button button-secondary" disabled={opening} onClick={async()=>{if(opening)return;setOpening(true);setError("");try{await onOpen(item.id);}catch{setError("Не удалось загрузить задание. Повторите открытие.");}finally{setOpening(false);}}}>Открыть задачу {i+1}</button>
   </li>)}</ul>
  </section>)}
 </section>;
}
