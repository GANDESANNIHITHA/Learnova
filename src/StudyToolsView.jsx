import { useState } from 'react'
import QuizPanel from './QuizPanel.jsx'
import NotesPanel from './NotesPanel.jsx'
import ExamPrep from './ExamPrep.jsx'
import PicturePanel from './PicturePanel.jsx'
import { addResult } from './studyTools.js'

const PAGES = [['quiz', '📝 Quiz'], ['notes', '🗒️ Notes'], ['exams', '🎯 Exam prep'], ['pictures', '🎨 Pictures']]

// Study tools: practice quizzes, the student's notes, exam preparation and AI study pictures.
// `askTutor(text)`: one tutor answer (counts as a tutor question). `drawPicture(prompt, style, onWait)`: one picture.
export default function StudyToolsView({ data, update, today, askTutor, drawPicture, blocked, onPro, onPlanner }) {
  const [page, setPage] = useState('quiz')
  const [preset, setPreset] = useState(null) // what the next quiz is about, from Notes or Exam prep
  const list = (key) => [data[key] ?? [], (fn) => update((d) => ({ [key]: fn(d[key] ?? []) }))]
  const [notes, setNotes] = list('notes'), [exams, setExams] = list('exams'), [pictures, setPictures] = list('pictures')
  const quizOn = (p) => { setPreset({ ...p, at: Date.now() }); setPage('quiz') }
  function saved(r) {
    const result = { ...r, date: today }
    update((d) => ({
      quizzes: addResult(d.quizzes, result),
      ...(r.examId ? { exams: (d.exams ?? []).map((e) => (e.id === r.examId ? { ...e, lastScore: { right: r.right, total: r.total, date: today } } : e)) } : {}),
    }))
  }
  return (
    <div className="earn study-tools">
      <section className="box earn-intro">
        <h2>Study tools</h2>
        <p className="small">Test yourself with quizzes, keep your notes, get ready for exams and make pictures that help you learn.</p>
      </section>
      <div className="plan-tabs" role="tablist" aria-label="Study tools">
        {PAGES.map(([id, label]) => <button key={id} role="tab" aria-selected={page === id} className={page === id ? 'on' : ''}
          onClick={() => { setPage(id); if (id === 'quiz') setPreset(null) }}>{label}</button>)}
      </div>
      {page === 'quiz' && <QuizPanel key={preset?.at ?? 'quiz'} preset={preset} results={data.quizzes ?? []} onResult={saved} askTutor={askTutor} blocked={blocked} onPro={onPro} />}
      {page === 'notes' && <NotesPanel notes={notes} setNotes={setNotes} today={today} askTutor={askTutor} blocked={blocked} onQuiz={quizOn} />}
      {page === 'exams' && <ExamPrep exams={exams} setExams={setExams} today={today} onQuiz={quizOn} onPlanner={onPlanner} blocked={blocked} />}
      {page === 'pictures' && <PicturePanel items={pictures} setItems={setPictures} drawPicture={drawPicture} />}
    </div>
  )
}
