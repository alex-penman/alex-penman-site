import { mkdir, writeFile } from 'node:fs/promises';
import { categories, lessons } from './catalogue.mjs';

const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]
);
const coursePath = '/courses/';
const lessonPath = id => coursePath + id + '/';
const categoryById = new Map(categories.map(category => [category.id, category]));
const lessonById = new Map(lessons.map(lesson => [lesson.id, lesson]));
const kinds = { first: 'Learn first', practise: 'Practise next', related: 'Related lesson' };

function layout(title, description, content, quiz = false) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(description)}">
  <title>${escape(title)} · Teacher Alex Online</title>
  <link rel="icon" href="/assets/alex-favicon.ico" type="image/x-icon">
  <link rel="stylesheet" href="/assets/profile.css">
  <link rel="stylesheet" href="/assets/courses.css">
  ${quiz ? '<script src="/assets/course-practice.js" type="module"></script>' : ''}
</head>
<body>
  <a class="skip-link" href="#course-content">Skip to content</a>
  <header class="site-header">
    <div class="shell courses-header">
      <a class="site-brand" href="/">Teacher Alex Online</a>
      <nav aria-label="Main navigation">
        <a class="header-account-action" href="${coursePath}"${quiz ? '' : ' aria-current="page"'}>Courses</a>
        <a class="header-account-action" href="/#availability">Book a lesson</a>
      </nav>
    </div>
  </header>
  <main class="shell courses-main" id="course-content">
    ${content}
  </main>
  <footer class="site-footer">
    <div class="shell"><a href="/">Teacher Alex Online</a></div>
  </footer>
</body>
</html>
`;
}

function cataloguePage() {
  const cards = categories.map(category => `
    <section class="course-category" id="${category.id}" aria-labelledby="${category.id}-title">
      <h3 id="${category.id}-title">${escape(category.name)}</h3>
      <p>${escape(category.description)}</p>
      <ul class="course-nodes">
        ${lessons.filter(lesson => lesson.category === category.id).map(lesson => `
          <li>
            <a href="${lessonPath(lesson.id)}">${escape(lesson.title)}</a>
            <p>${escape(lesson.summary)}</p>
          </li>`).join('')}
      </ul>
    </section>`).join('');

  return layout('Courses', 'English explanations, examples, and practice with Teacher Alex Online.', `
    <div class="course-intro">
      <h1 class="section-title">Courses</h1>
      <p>Explore English topics, work through examples, and check what you’ve learned.</p>
    </div>
    <section class="course-map" aria-labelledby="grammar-title">
      <div class="course-root">
        <h2 id="grammar-title">Grammar</h2>
        <p>Choose a topic to start.</p>
      </div>
      <div class="course-branches">${cards}</div>
    </section>`);
}

function renderSection(section) {
  const table = section.table ? `
    <div class="course-table-wrap" role="region" aria-label="The 12-form chart" tabindex="0">
      <table class="course-table">
        <thead><tr>${section.table.headers.map(header => `<th scope="col">${escape(header)}</th>`).join('')}</tr></thead>
        <tbody>${section.table.rows.map(([heading, ...cells]) =>
          `<tr><th scope="row">${escape(heading)}</th>${cells.map(cell => `<td>${escape(cell)}</td>`).join('')}</tr>`
        ).join('')}</tbody>
      </table>
    </div>` : '';

  const examples = section.examples ? `
    <dl class="course-examples">
      ${section.examples.map(([example, description]) => `<div><dt>${escape(example)}</dt><dd>${escape(description)}</dd></div>`).join('')}
    </dl>` : '';

  return `
    <section class="course-section">
      <h2>${escape(section.title)}</h2>
      <p>${escape(section.explanation)}</p>
      ${table}${examples}
    </section>`;
}

function renderQuestion(question, index) {
  const name = 'question-' + (index + 1);
  const answers = question.choices ? [String(question.answer)] : question.accepted;
  const inputs = question.choices
    ? question.choices.map((choice, value) => `
        <label class="course-choice"><input type="radio" name="${name}" value="${value}" required>
          <span>${escape(choice)}</span></label>`).join('')
    : `<input class="course-answer" type="text" name="${name}" aria-label="Answer to question ${index + 1}" required maxlength="160" autocomplete="off">`;
  return `
    <fieldset class="course-question" data-answers="${escape(JSON.stringify(answers))}">
      <legend>${index + 1}. ${escape(question.prompt)}</legend>
      ${inputs}
      <p class="course-feedback" hidden><strong></strong> ${escape(question.feedback)}</p>
    </fieldset>`;
}

function lessonPage(lesson) {
  const category = categoryById.get(lesson.category);
  const links = lesson.links.map(([kind, id, description]) => `
    <li>
      <span>${kinds[kind]}</span>
      <a href="${lessonPath(id)}">${escape(lessonById.get(id).title)}</a>
      <p>${escape(description)}</p>
    </li>`).join('');

  return layout(lesson.title, lesson.summary, `
    <nav class="course-breadcrumbs" aria-label="Breadcrumb">
      <ol>
        <li><a href="${coursePath}">Courses</a></li>
        <li><a href="${coursePath}#grammar-title">Grammar</a></li>
        <li><a href="${coursePath}#${category.id}">${escape(category.name)}</a></li>
      </ol>
    </nav>
    <div class="course-lesson-layout">
      <article>
        <div class="course-intro">
          <h1 class="section-title">${escape(lesson.title)}</h1>
          <p>${escape(lesson.summary)}</p>
        </div>
        ${lesson.sections.map(renderSection).join('')}
        <section class="course-practice" aria-labelledby="practice-title">
          <h2 id="practice-title">Check your understanding</h2>
          <form id="course-practice-form">
            ${lesson.questions.map(renderQuestion).join('')}
            <p id="course-score" role="status"></p>
            <div class="course-form-actions">
              <button class="button button-dark" type="submit">Check answers</button>
              <button class="button button-outline" type="reset" hidden>Try again</button>
            </div>
          </form>
        </section>
      </article>
      <aside class="course-related" aria-labelledby="related-title">
        <h2 id="related-title">Connected lessons</h2>
        <ul>${links}</ul>
      </aside>
    </div>`, true);
}

export async function buildCourses() {
  await mkdir('public/courses', { recursive: true });
  await writeFile('public/courses/index.html', cataloguePage());
  for (const lesson of lessons) {
    const path = 'public' + lessonPath(lesson.id);
    await mkdir(path, { recursive: true });
    await writeFile(path + 'index.html', lessonPage(lesson));
  }
}
