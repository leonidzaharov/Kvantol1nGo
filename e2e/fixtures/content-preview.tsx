import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { TheoryEditor } from "../../src/components/editor/theory-editor";
import { Markdown } from "../../src/components/Markdown";
import { NoCopyZone } from "../../src/app/lesson/no-copy-zone";
import { parseLessonDocument, parseLessonMarkdown } from "../../src/lib/lesson-document";

// Isolated browser fixture: real editor and renderer, JSON storage, no database.
function Preview() {
  const [theory, setTheory] = useState("");
  const [key, setKey] = useState(0);
  const [student, setStudent] = useState(false);
  const format = new URLSearchParams(location.search).get("format");
  function reopen() {
    setTheory(parseLessonDocument(localStorage.getItem("lesson") ?? "")?.theory ?? "");
    setKey(value => value + 1);
    setStudent(false);
  }
  return <main className="mx-auto max-w-3xl p-4">
    <label>Импорт Markdown<input type="file" accept=".md" onChange={async event => {
      const file = event.target.files?.[0];
      if (file) { setTheory(parseLessonMarkdown(await file.text()).theory); setKey(value => value + 1); }
    }} /></label>
    <button onClick={() => {
      const document = { theory, questions: format === "practice-v1" ? [{ id: "one", variants: ["a", "b"].map(id => ({ id, type: "text", prompt: "Ответ?", correctAnswer: "4", explanation: "Объяснение" })) }] : [] };
      localStorage.setItem("lesson", JSON.stringify(parseLessonDocument(JSON.stringify(format === "practice-v1" ? { ...document, format } : document))));
    }}>Сохранить JSON</button>
    <button onClick={reopen}>Повторно открыть</button>
    <button onClick={() => { reopen(); setStudent(true); }}>Показ ученику</button>
    {student ? <NoCopyZone><div data-student><Markdown>{theory}</Markdown><p>Обычный вопрос урока</p></div></NoCopyZone> : <TheoryEditor key={key} markdown={theory} onChange={setTheory} />}
  </main>;
}
createRoot(document.getElementById("root")!).render(<Preview />);
