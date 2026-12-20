const form = document.getElementById('course-practice-form');
const questions = [...form.querySelectorAll('.course-question')];
const score = document.getElementById('course-score');
const retry = form.querySelector('[type="reset"]');

const normalize = answer => answer.trim().toLowerCase().replace(/[’‘]/g, "'")
  .replace(/[.,!?]/g, '').replace(/\s+/g, ' ');

function clearFeedback(question) {
  question.removeAttribute('data-result');
  question.querySelector('.course-feedback').hidden = true;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const values = new FormData(form);
  let correct = 0;

  questions.forEach((question, index) => {
    const answer = normalize(values.get('question-' + (index + 1)));
    const accepted = JSON.parse(question.dataset.answers).map(normalize);
    const matches = accepted.includes(answer);
    if (matches) correct += 1;

    question.dataset.result = matches ? 'correct' : 'review';
    const feedback = question.querySelector('.course-feedback');
    feedback.querySelector('strong').textContent = matches ? 'Correct.' : 'Review this answer.';
    feedback.hidden = false;
  });
  score.textContent = `${correct} of ${questions.length} correct.`;
  retry.hidden = false;
});

form.addEventListener('input', event => {
  const question = event.target.closest('.course-question');
  if (question) clearFeedback(question);
  score.textContent = '';
});

form.addEventListener('reset', () => {
  questions.forEach(clearFeedback);
  score.textContent = '';
  form.querySelector('input').focus();
  retry.hidden = true;
});
