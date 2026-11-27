// Validation and the independent, subject-weighted overall average.
const baseRecalculate = recalculate;
recalculate = function () {
  const inputs = [...document.querySelectorAll('#gradesList input[type=number], #remainingList input, #targetGrade')];
  const invalid = inputs.some(input => {
    const v = Number(input.value);
    const bad = input.value.trim() === '' || !Number.isFinite(v) || v < Number(input.min) || (input.max && v > Number(input.max));
    input.setAttribute('aria-invalid', String(Boolean(bad)));
    return bad;
  });
  if (invalid) {
    $('#currentAverage').textContent = $('#neededGrade').textContent = $('#bestCase').textContent = '—';
    $('#statusPill').textContent = 'Controlla i valori';
    $('#advice').textContent = 'Inserisci note e obiettivo da 1 a 6 e pesi maggiori di zero. Completa tutti i campi numerici.';
    return;
  }
  baseRecalculate();
  const p = VotoCore.plan(state.grades, state.remaining, state.target);
  $('#neededCaption').textContent = 'Obiettivo sulla media esatta, prima degli arrotondamenti';
  if (p.needed !== null && p.needed >= 1 && p.needed <= 6) $('#neededGrade').textContent = (Math.ceil((p.needed - 1e-10) * 100) / 100).toFixed(2);
  if (state.target === 6 && p.best < 6 && p.remainingWeight) $('#advice').textContent = 'Una media esatta di 6 non è raggiungibile se una nota già acquisita è inferiore a 6. Lo scenario migliore mostra la media ottenibile con tutti 6 nelle prove rimaste.';
  if (p.current !== null && p.current < 4) $('#statusPill').textContent = p.already ? 'Sotto 4 · obiettivo raggiunto' : 'Sotto la sufficienza';
};
$('#targetGrade').oninput = recalculate;
$('#rounding').onchange = recalculate;
$('#schoolType').onchange = recalculate;
let subjects;
try { subjects = JSON.parse(localStorage.getItem('votoch-subjects')) || []; } catch { subjects = []; }
function updateSubjects() {
  const valid = subjects.every(s => Number.isFinite(s.grade) && s.grade >= 1 && s.grade <= 6 && Number.isFinite(s.weight) && s.weight > 0);
  const avg = valid ? VotoCore.weightedStats(subjects).average : null;
  $('#overallAverage').textContent = fmt(avg);
  const weak = subjects.filter(s => s.grade < 4).sort((a,b) => a.grade-b.grade);
  $('#subjectAdvice').textContent = !valid ? 'Completa le medie (1–6) e i pesi positivi.' : weak.length ? 'Da recuperare: ' + weak.map(s => `${s.name || 'Materia'} (${fmt(s.grade)})`).join(', ') + '. Seleziona una materia da recuperare e usa il piano delle verifiche qui sopra. I soli voti non indicano quali argomenti ripassare: confronta gli errori con il docente.' : subjects.length ? 'Tutte le materie inserite raggiungono almeno 4.' : 'Aggiungi le tue materie per calcolare la media generale.';
  try { localStorage.setItem('votoch-subjects', JSON.stringify(subjects)); } catch {}
}
function renderSubjects() {
  $('#subjects').replaceChildren();
  subjects.forEach((s,i) => {
    const row = document.createElement('div'); row.className = 'grade-row';
    row.innerHTML = `<input class="grade-name" aria-label="Nome materia ${i+1}"><input type="number" min="1" max="6" step="any" aria-label="Media materia ${i+1}"><input type="number" min="0.01" step="any" aria-label="Peso materia ${i+1}"><button class="icon-btn" aria-label="Rimuovi materia ${i+1}" type="button">×</button>`;
    const fields = row.querySelectorAll('input');
    ['name','grade','weight'].forEach((key,j) => { fields[j].value = s[key] ?? ''; fields[j].oninput = () => {s[key] = j ? num(fields[j].value) : fields[j].value; updateSubjects();}; });
    row.querySelector('button').onclick = () => { subjects.splice(i,1); renderSubjects(); };
    $('#subjects').append(row);
  }); updateSubjects();
}
$('#addSubject').onclick = () => {subjects.push({name:'',grade:null,weight:1});renderSubjects();};
renderSubjects(); recalculate();
