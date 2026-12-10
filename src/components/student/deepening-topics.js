"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { loadDeepeningTopics, startDeepeningExercise } from '@/lib/student/deepening.mjs';
import { getSubjectSessionError } from '@/lib/student/subject-session';

export default function DeepeningTopics() {
  const router = useRouter();
  const [state, setState] = useState({ loading: true, groups: [], error: '' });
  const [selected, setSelected] = useState(0);
  const [retry, setRetry] = useState(0);
  const [starting, setStarting] = useState(false);
  const [message, setMessage] = useState('');
  const [conflict, setConflict] = useState(null);
  const busy = useRef(false);
  const mounted = useRef(false);
  const tabs = useRef([]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    let active = true;
    loadDeepeningTopics(supabase).then(groups => {
      if (active) { setState({ loading: false, groups, error: '' }); setSelected(0); }
    }).catch(error => {
      if (active) setState({ loading: false, groups: [], error: error.message || 'Kompetensi belum berhasil dimuat.' });
    });
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (!message && !conflict) return undefined;
    const timer = window.setTimeout(() => {
      setMessage('');
      setConflict(null);
    }, conflict?.href ? 8000 : 5000);
    return () => window.clearTimeout(timer);
  }, [message, conflict]);

  async function start(item) {
    if (busy.current) return;
    busy.current = true;
    setStarting(true); setMessage(''); setConflict(null);
    try {
      const result = await startDeepeningExercise(supabase, item);
      if (!mounted.current) return;
      if (result.conflict) setConflict(result.conflict);
      else router.push(result.href);
    } catch (error) {
      if (mounted.current) setMessage(getSubjectSessionError(error, 'Latihan belum berhasil dimulai.'));
    } finally {
      busy.current = false;
      if (mounted.current) setStarting(false);
    }
  }

  function moveTab(event, index) {
    const count = state.groups.length;
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % count;
    else if (event.key === 'ArrowLeft') next = (index + count - 1) % count;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else return;
    event.preventDefault(); setSelected(next); tabs.current[next]?.focus();
  }

  return (
    <section id="topik" aria-labelledby="label-topik" className="mb-10 scroll-mt-28">
      <h2 id="label-topik" className="mb-5 text-2xl font-extrabold tracking-tight text-slate-950">Perlu Pendalaman Materi</h2>
      {!state.loading && !state.error && state.groups.length > 0 && (
        <div role="tablist" aria-label="Mata pelajaran pendalaman" className="mb-3 flex w-full gap-2">
          {state.groups.map((group, index) => <button key={group.subject_code} ref={node => { tabs.current[index] = node; }} type="button" role="tab" id={`topik-tab-${index}`} aria-controls={`topik-panel-${index}`} aria-selected={selected === index} tabIndex={selected === index ? 0 : -1} onClick={() => setSelected(index)} onKeyDown={event => moveTab(event, index)} className={`min-w-0 flex-1 basis-0 break-words rounded-xl border px-3 py-2.5 text-center text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-blue-700 ${selected === index ? 'border-blue-700 bg-blue-700 text-white shadow-sm' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'}`}>{group.name}</button>)}
        </div>
      )}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {state.loading ? <p role="status" className="p-5 text-sm text-slate-600">Memuat kompetensi…</p>
          : state.error ? <div role="alert" className="p-5 text-sm text-amber-800"><p>{state.error}</p><button type="button" className="mt-3 font-bold underline" onClick={() => { setState({ loading: true, groups: [], error: '' }); setRetry(value => value + 1); }}>Coba lagi</button></div>
          : !state.groups.length ? <p role="status" className="p-5 text-sm text-slate-600">Belum ada topik dengan kompetensi KURANG yang perlu didalami.</p>
          : <>
            {state.groups.map((group, index) => <div key={group.subject_code} role="tabpanel" id={`topik-panel-${index}`} aria-labelledby={`topik-tab-${index}`} hidden={selected !== index} tabIndex={0}>
              <ul className="divide-y divide-slate-100">
                {group.items.map(item => <li key={JSON.stringify([item.theme, item.topic])} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <div className="min-w-0 flex-1 break-words">
                    <p className="font-bold text-slate-900">{item.theme} · {item.topic}</p>
                    <p className="mt-1 text-sm text-slate-500">Dikerjakan {item.no_of_questions ?? 0} · Benar {item.correct_answers ?? 0} · Skor Kompetensi (0-100): {item.score !== null && item.score !== undefined ? Math.round(Number(item.score)) : 0}</p>
                  </div>
                  <button type="button" disabled={starting} aria-label={`Latihan Soal: ${group.name}, ${item.theme}, ${item.topic}`} onClick={() => start(item)} className="ml-auto shrink-0 rounded-lg bg-blue-700 px-3 py-2 text-sm font-bold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50">Latihan Soal</button>
                </li>)}
              </ul>
            </div>)}
          </>}
        {starting && <p role="status" className="p-4 text-sm text-slate-600">Menyiapkan latihan…</p>}
      </div>
      {(message || conflict) && (
        <div
          role={message ? 'alert' : 'status'}
          aria-live={message ? 'assertive' : 'polite'}
          className={`fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${
            message
              ? 'border-red-300 bg-red-50 text-red-800'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          <div className="min-w-0 flex-1">
            <p className="font-medium">{message || conflict.message}</p>
            {conflict?.href && (
              <Link href={conflict.href} className="mt-1.5 inline-block font-bold underline">
                {conflict.label}
              </Link>
            )}
          </div>
          <button
            type="button"
            aria-label="Tutup notifikasi"
            onClick={() => { setMessage(''); setConflict(null); }}
            className="shrink-0 rounded-md px-1.5 py-0.5 text-base font-bold leading-none opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}
    </section>
  );
}
