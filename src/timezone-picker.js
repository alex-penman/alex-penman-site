import { calendarZoneChoices, calendarZoneName, calendarZoneOffset, representativeZone } from './calendar-zone.js';

export function createTimezonePicker(buttons, { getDate = () => Date.now(), offsetNote = 'GMT offsets are shown for today.', onChange } = {}) {
  const container = document.createElement('div');
  container.innerHTML = `<dialog id="timezone-dialog" aria-labelledby="timezone-heading">
  <div class="timezone-heading">
    <h2 id="timezone-heading">Calendar time zone</h2>
    <button type="button" class="button button-outline" id="timezone-cancel" aria-label="Close time zone picker">×</button>
  </div>
  <div id="timezone-device"></div>
  <label class="timezone-search">Find a city
    <input id="timezone-search" type="search" placeholder="e.g. Melbourne" autocomplete="off" autofocus>
  </label>
  <ul id="timezone-options" aria-label="Time zones"></ul>
  <p id="timezone-empty" role="status" hidden>No matching cities.</p>
  <p class="booking-note">${offsetNote}</p>
</dialog>
`;
  const zoneDialog = container.firstElementChild;
  document.body.append(zoneDialog);
  const $ = id => zoneDialog.querySelector('#' + id);
  const zoneSearch = $('timezone-search');

  const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let preferredZone = null;
  try {
    const saved = localStorage.getItem('teacherAlexCalendarZone');
    if (saved) {
      new Intl.DateTimeFormat(undefined, { timeZone: saved });
      preferredZone = representativeZone(saved);
    }
  } catch {}

  let zone = preferredZone ?? browserZone;
  function refresh() {
    const label = calendarZoneName(zone) + ' · ' + calendarZoneOffset(zone, getDate(zone));
    for (const button of buttons) {
      button.textContent = label;
      button.setAttribute('aria-label', 'Calendar time zone: ' + label);
    }
  }

  function chooseCalendarZone(choice) {
    preferredZone = choice;
    zoneDialog.close();
    try {
      if (choice) localStorage.setItem('teacherAlexCalendarZone', choice);
      else localStorage.removeItem('teacherAlexCalendarZone');
    } catch {}
    const nextZone = choice ?? browserZone;
    if (nextZone === zone) return;
    zone = nextZone;
    refresh();
    onChange(zone);
  }

  function zoneOption(zone, date) {
    const button = document.createElement('button');
    const name = document.createElement('span');
    const offset = document.createElement('span');
    const city = calendarZoneName(zone ?? browserZone);
    button.type = 'button';
    button.className = 'button button-outline timezone-option';
    name.textContent = zone ? city : 'Use device time zone';
    offset.className = 'timezone-offset';
    offset.textContent = calendarZoneOffset(zone ?? browserZone, date);
    if (!zone) {
      const detail = document.createElement('small');
      detail.textContent = city;
      name.append(detail);
    }
    if (zone === preferredZone) {
      button.setAttribute('aria-current', 'true');
    }
    button.append(name, offset);
    button.onclick = () => chooseCalendarZone(zone);
    return button;
  }

  function renderZoneOptions() {
    const date = getDate(zone);
    const options = calendarZoneChoices(zoneSearch.value, preferredZone).map(zone => {
      const item = document.createElement('li');
      item.append(zoneOption(zone, date));
      return item;
    });
    $('timezone-options').replaceChildren(...options);
    $('timezone-options').scrollTop = 0;
    $('timezone-empty').hidden = options.length > 0;
  }


  for (const button of buttons) {
    button.onclick = () => {
      zoneSearch.value = '';
      $('timezone-device').replaceChildren(zoneOption(null, getDate(zone)));
      renderZoneOptions();
      zoneDialog.showModal();
    };
  }
  zoneSearch.oninput = renderZoneOptions;
  zoneSearch.onkeydown = event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    zoneDialog.close();
  };
  $('timezone-cancel').onclick = () => zoneDialog.close();
  refresh();
  return { get zone() { return zone; }, refresh };
}
