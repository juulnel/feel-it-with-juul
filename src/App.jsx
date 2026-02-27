import { useEffect, useState } from 'react';
import './App.css';
import { supabase } from './supabaseClient';
import logo from './assets/logo.svg';

// 14 dagen aan oefeningen – herhalen daarna
const FEEL_EXERCISES = [
  'Sluit je ogen en scan langzaam je lichaam van kruin tot tenen. Waar voel je spanning, waar ruimte?',
  'Leg je hand op je buik en adem 10 keer rustig in en uit. Voel hoe je buik onder je hand beweegt.',
  'Voel je voeten op de grond. Druk ze zacht in de vloer en laat dan weer los. Herhaal 10 keer.',
  'Leg één hand op je hartstreek. Vraag jezelf: “Hoe gaat het echt met me?” en luister 1 minuut zonder oordeel.',
  'Span je schouders richting je oren en laat ze daarna bewust zakken. Herhaal dit 5 keer.',
  'Adem 4 tellen in door je neus, houd 2 tellen vast, adem 6 tellen uit. Herhaal dit 8 keer.',
  'Sta even stil en benoem in gedachten 5 dingen die je nu fysiek voelt (warm, koud, tinteling, druk…).',
  'Maak je kaak helemaal zacht. Open je mond iets en laat je tong zwaar in je mond liggen. Blijf zo 1 minuut.',
  'Leg beide handen op je buik en stel je voor dat je daar naartoe ademt. Volg 10 ademhalingen.',
  'Loop 2 minuten langzaam door de kamer en voel bij elke stap je voeten de grond raken.',
  'Laat je schouders naar voren en naar achter rollen. Voel het verschil voor en na.',
  'Ga zitten en voel je rug tegen de leuning. Zoek een houding die 5% comfortabeler is dan nu.',
  'Adem in en denk “ik mag voelen”, adem uit en denk “ik mag loslaten”. Herhaal 10 keer.',
  'Neem 1 minuut om alleen maar te voelen hoe de lucht je neus in en uit gaat, zonder iets te veranderen.',
];

const BODY_EXERCISES = [
  'Ga zitten, adem rustig in, en ontspan bewust je bekkenbodem bij elke uitademing. Herhaal 15 ademhalingen.',
  'Span je bilspieren 5 seconden aan en laat ze dan los. Herhaal dit 10 keer en voel het verschil.',
  'Stel je bij het uitademen voor dat spanning via je bekkenbodem de aarde in stroomt. Doe dit 10 ademhalingen.',
  'Lig of zit comfortabel en wieg je bekken zachtjes heen en weer. Blijf 1–2 minuten in een rustig ritme.',
  'Span je bekkenbodem kort aan (alsof je plas ophoudt) en laat daarna langer los. Herhaal 10 keer.',
  'Ga staan, voeten op heupbreedte. Buig licht door je knieën en voel hoe je bekken zwaarder wordt.',
  'Adem naar de zijkanten van je ribben en stel je voor dat er ruimte komt rondom je bekken.',
  'Zit rechtop en kantel je bekken langzaam naar voren en naar achter. Herhaal 15 keer.',
  'Leg één hand op je onderbuik en één op je onderrug. Adem rustig en voel de beweging onder je handen.',
  'Maak kleine cirkels met je bekken (linksom en rechtsom). Blijf in een rustig tempo 1 minuut.',
  'Ga liggen met opgetrokken knieën. Adem in, en bij de uitademing laat je onderrug zwaarder in de ondergrond zakken.',
  'Stel je voor dat je bekkenbodem als een parachute is die bij elke uitademing zachtjes opent.',
  'Loop 3 minuten rustig en voel specifiek het gebied rondom je bekken bij elke stap.',
  'Leg je handen op je heupbotten. Adem 10 keer en stel je voor dat het gebied ertussen zachter wordt.',
];

function getExerciseForDate(list, dateString) {
  const base = new Date('2026-01-01');
  const current = new Date(dateString);
  const diffMs = current.getTime() - base.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const index = ((diffDays % list.length) + list.length) % list.length;
  return list[index];
}

function App() {
  const [today] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const todayLabel = new Date(today)
    .toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })
    .replace('.', '');

  const [view, setView] = useState('today'); // 'today' of 'month'

  // Maand die je bekijkt in de kalender (start op de maand van vandaag)
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date(today);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() }; // month: 0–11
  });

  // Vandaag-state
  const [mood, setMood] = useState(null);
  const [strength, setStrength] = useState(null);
  const [didFeel, setDidFeel] = useState(false);
  const [didExercise, setDidExercise] = useState(false);

  const [loadingToday, setLoadingToday] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');

  // Maand-state
  const [monthEntries, setMonthEntries] = useState([]);
  const [loadingMonth, setLoadingMonth] = useState(true);

  // Streak-data: laad een grotere range dan 1 maand
  const [streakEntries, setStreakEntries] = useState([]);

  // UI voor oefeningen
  const [showFeel, setShowFeel] = useState(false);
  const [showBody, setShowBody] = useState(false);

  const feelExercise = getExerciseForDate(FEEL_EXERCISES, today);
  const bodyExercise = getExerciseForDate(BODY_EXERCISES, today);

  // Vandaag laden
  useEffect(() => {
    async function loadToday() {
      setLoadingToday(true);
      setError(null);

      const { data, error } = await supabase
        .from('day_entries')
        .select('*')
        .eq('entry_date', today)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading today', error);
        setError('Kon de gegevens van vandaag niet laden.');
      } else if (data) {
        setMood(data.mood);
        setStrength(data.strength);
        setDidFeel(data.did_feel);
        setDidExercise(data.did_exercise);
      }

      setLoadingToday(false);
    }

    loadToday();
  }, [today]);

  // Maand laden (huidige maand van 'today')
  useEffect(() => {
    async function loadMonth() {
      setLoadingMonth(true);

      const { year, month } = monthCursor;

      // Gebruik UTC zodat de datum-strings exact overeenkomen met Supabase
      const monthStart = new Date(Date.UTC(year, month, 1))
        .toISOString()
        .slice(0, 10);
      const monthEnd = new Date(Date.UTC(year, month + 1, 0))
        .toISOString()
        .slice(0, 10);

      const { data, error } = await supabase
        .from('day_entries')
        .select('*')
        .gte('entry_date', monthStart)
        .lte('entry_date', monthEnd)
        .order('entry_date', { ascending: true });

      if (error) {
        console.error('Error loading month', error);
      } else {
        setMonthEntries(data || []);
      }

      setLoadingMonth(false);
    }

    loadMonth();
  }, [monthCursor.year, monthCursor.month]);

  // Streak entries laden (bijv. laatste 120 dagen)
  useEffect(() => {
    async function loadStreakEntries() {
      const end = today;
      const startDate = new Date(today);
      startDate.setUTCDate(startDate.getUTCDate() - 120);
      const start = startDate.toISOString().slice(0, 10);

      const { data, error } = await supabase
        .from('day_entries')
        .select('*')
        .gte('entry_date', start)
        .lte('entry_date', end)
        .order('entry_date', { ascending: true });

      if (error) {
        console.error('Error loading streak entries', error);
        setStreakEntries([]);
      } else {
        setStreakEntries(data || []);
      }
    }

    loadStreakEntries();
  }, [today]);

  async function handleSave() {
    setSaving(true);
    setError(null);
    setMessage('');

    const { error } = await supabase.from('day_entries').upsert(
      {
        entry_date: today,
        mood,
        strength,
        did_feel: didFeel,
        did_exercise: didExercise,
      },
      { onConflict: 'entry_date' }
    );

    if (error) {
      console.error('Error saving', error);
      setError('Opslaan is mislukt.');
    } else {
      setMessage('Opgeslagen!');
      // Maand- en streak-data direct opnieuw ophalen zodat het maandoverzicht meteen klopt
      const { year, month } = monthCursor;
      const monthStart = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
      const monthEnd = new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10);
      const { data: monthData } = await supabase
        .from('day_entries')
        .select('*')
        .gte('entry_date', monthStart)
        .lte('entry_date', monthEnd)
        .order('entry_date', { ascending: true });
      setMonthEntries(monthData || []);

      const startDate = new Date(today);
      startDate.setUTCDate(startDate.getUTCDate() - 120);
      const start = startDate.toISOString().slice(0, 10);
      const { data: streakData } = await supabase
        .from('day_entries')
        .select('*')
        .gte('entry_date', start)
        .lte('entry_date', today)
        .order('entry_date', { ascending: true });
      setStreakEntries(streakData || []);
    }

    setSaving(false);
  }

  // Helper: entries per datum (normaliseer datum-string zodat 'YYYY-MM-DD' altijd matcht)
  const entriesByDate = monthEntries.reduce((acc, entry) => {
    const key = String(entry.entry_date).slice(0, 10);
    acc[key] = {
      ...entry,
      // fallback voor oudere kolomnamen (als je die ooit gebruikt hebt)
      did_feel: entry.did_feel ?? entry.voelen_done,
      did_exercise: entry.did_exercise ?? entry.oefening_done,
    };
    return acc;
  }, {});

  // Streak: aantal dagen op rij (tot en met vandaag) dat beide oefeningen gedaan zijn
  const streakEntriesByDate = streakEntries.reduce((acc, entry) => {
    const key = String(entry.entry_date).slice(0, 10);
    acc[key] = {
      ...entry,
      did_feel: entry.did_feel ?? entry.voelen_done,
      did_exercise: entry.did_exercise ?? entry.oefening_done,
    };
    return acc;
  }, {});

  let streak = 0;
  {
    let currentDate = new Date(today);
    while (true) {
      const dateStr = currentDate.toISOString().slice(0, 10);
      const entry = streakEntriesByDate[dateStr];
      if (!entry || !entry.did_feel || !entry.did_exercise) break;
      streak += 1;
      currentDate.setUTCDate(currentDate.getUTCDate() - 1);
    }
  }

  // Huidige maand-dagen genereren op basis van monthCursor
  const { year, month } = monthCursor;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const firstDow = new Date(Date.UTC(year, month, 1)).getUTCDay(); // 0=zo..6=za
  const leadingEmpty = (firstDow + 6) % 7; // maak maandag=0..zondag=6

  const calendarCells = [
    ...Array.from({ length: leadingEmpty }, (_, i) => ({
      kind: 'empty',
      key: `empty-${i}`,
    })),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const dateStr = new Date(Date.UTC(year, month, day))
        .toISOString()
        .slice(0, 10);
      return {
        kind: 'day',
        key: dateStr,
        day,
        dateStr,
        entry: entriesByDate[dateStr],
      };
    }),
  ];

  function changeMonth(delta) {
    setMonthCursor((prev) => {
      let y = prev.year;
      let m = prev.month + delta;
      if (m < 0) {
        m = 11;
        y -= 1;
      } else if (m > 11) {
        m = 0;
        y += 1;
      }
      return { year: y, month: m };
    });
  }

  return (
    <div className={`app ${view}-view`}>
      <div className="app-content">
        <div className="top-area">
          <header className="app-header">
            <img src={logo} alt="Feel it with Juul" className="app-logo" />
            <div className="date-pill">{todayLabel}</div>
            <h1>Feel it with Juul</h1>
          </header>

          <p className="streak-text">
            Streak: {streak} dag(en) op rij oefeningen gedaan
          </p>

          <div className="view-switch">
            <div className="view-switch-inner">
              <button
                className={view === 'today' ? 'tab active' : 'tab'}
                onClick={() => setView('today')}
              >
                Vandaag
              </button>
              <button
                className={view === 'month' ? 'tab active' : 'tab'}
                onClick={() => setView('month')}
              >
                Maand
              </button>
            </div>
          </div>
        </div>

        <div className="main-scroll">
        {view === 'today' ? (
        <>
          {loadingToday ? (
            <p>Gegevens voor vandaag worden geladen...</p>
          ) : (
            <div className="today-screen">
              <section className="tracker-card">
                <h3>Mood</h3>
                <div className="pill-row">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      className={
                        'pill level-' + value + (value === mood ? ' selected' : '')
                      }
                      onClick={() => setMood(value)}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </section>

              <section className="tracker-card">
                <h3>Kracht</h3>
                <div className="pill-row">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      className={
                        'pill level-' + value + (value === strength ? ' selected' : '')
                      }
                      onClick={() => setStrength(value)}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <h3>Oefeningen</h3>

                <div className="exercise-buttons">
                  <button
                    type="button"
                    className={showFeel ? 'exercise-button active' : 'exercise-button'}
                    onClick={() => setShowFeel((v) => !v)}
                  >
                    Voelen
                  </button>
                  <button
                    type="button"
                    className={showBody ? 'exercise-button active' : 'exercise-button'}
                    onClick={() => setShowBody((v) => !v)}
                  >
                    Oefening
                  </button>
                </div>

                {showFeel && (
                  <div className="exercise-content">
                    <p>{feelExercise}</p>
                    <label>
                      <input
                        type="checkbox"
                        checked={didFeel}
                        onChange={(e) => setDidFeel(e.target.checked)}
                      />
                      Oefening uitgevoerd
                    </label>
                  </div>
                )}

                {showBody && (
                  <div className="exercise-content">
                    <p>{bodyExercise}</p>
                    <label>
                      <input
                        type="checkbox"
                        checked={didExercise}
                        onChange={(e) => setDidExercise(e.target.checked)}
                      />
                      Oefening uitgevoerd
                    </label>
                  </div>
                )}

                <div className="save-row">
                  <button className="save-button" onClick={handleSave} disabled={saving}>
                    {saving ? 'Opslaan...' : 'Opslaan'}
                  </button>
                </div>
              </section>

              {error && <p style={{ color: 'red' }}>{error}</p>}
              {message && <p style={{ color: 'green' }}>{message}</p>}
            </div>
          )}
        </>
        ) : (
        <>
          <div className="month-header">
            <button
              type="button"
              className="month-nav"
              onClick={() => changeMonth(-1)}
              aria-label="Vorige maand"
            >
              ‹
            </button>
            <h2 className="month-title">
              {new Date(Date.UTC(monthCursor.year, monthCursor.month, 1)).toLocaleDateString(
                'nl-NL',
                {
                  month: 'long',
                  year: 'numeric',
                }
              )}
            </h2>
            <button
              type="button"
              className="month-nav"
              onClick={() => changeMonth(1)}
              aria-label="Volgende maand"
            >
              ›
            </button>
          </div>

          {loadingMonth ? (
            <p>Maandgegevens worden geladen...</p>
          ) : (
            <>
              <div className="calendar-weekdays">
                {['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].map((d) => (
                  <div key={d} className="weekday">
                    {d}
                  </div>
                ))}
              </div>
              <div className="calendar-grid">
                {calendarCells.map((cell) => {
                  if (cell.kind === 'empty') {
                    return <div key={cell.key} className="day-cell day-empty" />;
                  }

                  const entry = cell.entry;
                  const completed = entry?.did_feel && entry?.did_exercise;
                  const moodLevel = entry?.mood;
                  const strengthLevel = entry?.strength;

                  return (
                    <div
                      key={cell.key}
                      className={'day-cell' + (completed ? ' day-completed' : '')}
                    >
                      <div className="day-number">{cell.day}</div>
                      <div className="day-dots">
                        <span
                          className={
                            moodLevel ? `dot level-${moodLevel}` : 'dot dot-empty'
                          }
                        />
                        <span
                          className={
                            strengthLevel
                              ? `dot level-${strengthLevel}`
                              : 'dot dot-empty'
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
        )}
        </div>
      </div>
    </div>
  );
}

export default App;