"use client";
import { useEffect, useState } from "react";
import type { Route } from "@/lib/navigation";
import { ensureTaskPackages, savedTaskIds } from "@/lib/task-packages";
import { isTaskAvailableToUser } from "@/lib/task-bank-availability";

/** Restore previously used shards BEFORE parsing stored task IDs/drafts. */
export function useTaskPackages(route: Route, enabled: boolean) {
  const key = JSON.stringify([route.exam, route.subjectId, route.level,route.examNumber, route.topicId, route.prototypeId, route.taskId,route.subtypeId,route.taxonomyTopicId,route.subtopicId,route.sourceCategoryId]);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    setError("");
    const saved: string[] = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const name = localStorage.key(i);
        if (name?.startsWith("tochka")) saved.push(localStorage.getItem(name) ?? "");
      }
    } catch { /* The existing storage warning owns unavailable storage. */ }
    ensureTaskPackages(route.view==="tasks" && route.exam && route.subjectId ? { publicOnly:true,examType:route.exam,subjectId:route.subjectId,level:route.level,examNumber:route.examNumber,topicId:route.topicId,prototypeId:route.prototypeId,subtypeId:route.subtypeId,taxonomyTopicId:route.taxonomyTopicId,subtopicId:route.subtopicId,sourceCategoryId:route.sourceCategoryId } : undefined, "",{maxPackages:1,taskIds:[...savedTaskIds(saved),...(route.taskId&&isTaskAvailableToUser({id:route.taskId})?[route.taskId]:[])]})
      .then(() => { if (alive) setLoaded(key); })
      .catch(() => { if (alive) setError("Не удалось загрузить задания. Сохранённые ответы не изменены. Обновите страницу, чтобы повторить."); });
    return () => { alive = false; };
  }, [enabled, key, route.view, route.exam, route.subjectId, route.level,route.examNumber, route.topicId, route.prototypeId, route.taskId,route.subtypeId,route.taxonomyTopicId,route.subtopicId,route.sourceCategoryId]);
  return { ready: enabled && loaded === key, error };
}
