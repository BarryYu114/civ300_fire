const ui = Object.fromEntries([
  'distance', 'location', 'map', 'skyline', 'field-guide', 'guide', 'progress', 'stats', 'equipment', 'context', 'title', 'story',
  'choices', 'utilities', 'result', 'learning', 'continue', 'air', 'runner', 'portrait', 'runner-name', 'hp', 'stamina', 'composure', 'hp-value', 'stamina-value', 'composure-value'
].map(id => [id, document.getElementById(id)]));

const runners = [
  {name: 'Maya', phone: 7, kit: ['Power bank', 'Water'], composure: 80, detail: 'Student radio host · charged phone, power bank and water'},
  {name: 'Dev', phone: 5, kit: ['N95', 'Water'], composure: 65, detail: 'Rec centre volunteer · N95, water and a contact at the centre'}
];

const paces = {
  walk: {hp: -4, stamina: -3, composure: 2},
  jog: {hp: -13, stamina: -12, composure: -4},
  sprint: {hp: -24, stamina: -22, composure: -9}
};
const endings = {
  indoor: ['The Indoor Relay', 'Jules puts the baton in your hand for the group photo. The route changed. Everyone still finished together.'],
  home: ['Home With Jules', 'Jules checks in as you leave the trail. Before you’re home, the group has picked a day to try again.'],
  finish: ['The Empty Finish', 'You reach the marker. Only the wind is there to greet you. Jules texts that the group moved indoors.'],
  rescue: ['Found on the Trail', 'Paramedics take over and bring you to hospital. The 20K can wait.'],
  pickup: ['Pickup at the Trail Gate', 'You’re too winded to make it to the pickup point. A marshal stays with you, calls Jules over and arranges help at the gate.'],
  escorted: ['Officially Disqualified', 'A police officer sends you back on the shuttle. Your run log says “waterfront closed.” Jules renames it “20K, mostly by bus.”'],
  mascot: ['Employee of the Pond', 'You meant to run 20 km. Instead, the rec centre puts your salmon photo on next month’s timetable. Jules asks if you get a staff discount.']
};
const outcomes = new Set();
let run;
let pending;

function clamp(value, max) {
  return Math.max(0, Math.min(max, value));
}

function airReading() {
  return run?.weather?.aqhi ?? baseAir[run?.leg ?? 0];
}

function updateWeather(random = Math.random) {
  if (run.weather && run.leg < run.weatherUntil) return;
  run.weather = undefined;
  if (![2, 5, 7].includes(run.leg) || run.weatherSeen) return;
  let roll = random();
  for (const change of weather) {
    roll -= change.chance;
    if (roll < 0) {
      run.weather = change;
      run.weatherUntil = run.leg + change.duration;
      run.weatherSeen = true;
      break;
    }
  }
}

function exposureLoss(pace) {
  if (!pace) return 0;
  const aqhi = airReading();
  const factor = aqhi <= 6 ? .65 : aqhi > 10 ? 1.65 : aqhi === 10 ? 1.35 : aqhi === 9 ? 1.15 : aqhi === 7 ? .85 : 1;
  return Math.round(-pace.hp * factor);
}

function drawPortrait(canvas = ui.portrait, runner = run.runner) {
  const ctx = canvas.getContext('2d');
  const maya = runner === 'Maya';
  const blocks = [
    ['#2b4140',0,0,64,64], ['#405b54',7,7,50,50],
    [maya ? '#30404f' : '#2e3b32', 15,46,34,18],
    [maya ? '#a0506e' : '#437d6e', 19,43,26,21],
    ['#be8967', 27,38,10,9], ['#c99573', 21,20,22,22],
    [maya ? '#2d222c' : '#272c27', 19,13,26,11],
    [maya ? '#2d222c' : '#272c27', 17,20,5,maya ? 25 : 12],
    ['#332a29', 24,27,4,4], ['#332a29', 36,27,4,4],
    ['#844e49', 29,35,7,2], [maya ? '#f4a9bd' : '#e9cf79', 20,54,24,4]
  ];
  for (const [colour, x, y, w, h] of blocks) {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  }
}

function drawSkyline() {
  const ctx = ui.skyline.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 260);
  sky.addColorStop(0, '#4c4465');
  sky.addColorStop(.72, '#e8916e');
  sky.addColorStop(1, '#f4b779');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1080, 260);
  ctx.fillStyle = '#ffcf89';
  ctx.beginPath();
  ctx.arc(843, 111, 53, 0, Math.PI * 2);
  ctx.fill();
  // Two layers of buildings use repeatable heights and lit windows.
  for (const [row, tone, shore] of [[0, '#76566b', 203], [1, '#423b59', 215]]) {
    for (let i = 0; i < 22; i++) {
      const x = 262 + 41 * i + (row ? 13 : 0);
      const width = 25 + (i * 17 + 13) % 20;
      const height = 21 + (i * 31 + row * 13) % 71;
      ctx.fillStyle = tone;
      ctx.fillRect(x, shore - height, width, height);
      if (!row) continue;
      ctx.fillStyle = '#f4b67999';
      for (let y = shore - height + 8; y < shore - 8; y += 10) {
        if ((x + y) % 3) ctx.fillRect(x + 6, y, 5, 3);
      }
    }
  }
  ctx.fillStyle = '#35344d';
  ctx.beginPath();
  ctx.moveTo(690, 214);
  ctx.lineTo(705, 92);
  ctx.lineTo(713, 31);
  ctx.lineTo(717, 31);
  ctx.lineTo(721, 92);
  ctx.lineTo(740, 214);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(715, 95, 27, 7, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillRect(0, 212, 1080, 48);
  ctx.fillStyle = '#df8f7e66';
  for (let i = 0; i < 22; i++) ctx.fillRect(325 + (i * 77) % 755, 216 + (i * 13) % 43, 18 + (i % 4) * 21, 2);
}

function drawMap(branch) {
  const ctx = ui.map.getContext('2d');
  const points = landmarks.map(([, x, y]) => [x, y]);
  const fork = branch === 'care' ? [points[run.leg][0], 235] : branch === 'home' ? [points[run.leg][0], 38] : [322, 39];
  ctx.fillStyle = '#31514e';
  ctx.fillRect(0, 0, 650, 295);
  ctx.beginPath();
  ctx.moveTo(0, 220);
  ctx.bezierCurveTo(210, 107, 390, 280, 650, 140);
  ctx.lineTo(650, 295);
  ctx.lineTo(0, 295);
  ctx.closePath();
  ctx.fillStyle = '#24434a';
  ctx.fill();
  ctx.fillStyle = '#6ba4ab';
  for (let i = 0; i < 20; i++) ctx.fillRect(12 + (i * 89) % 610, 247 + (i * 19) % 46, 14 + i % 3 * 9, 1);
  for (let i = 0; i < 21; i++) {
    const x = 15 + (i * 59) % 630;
    const y = 22 + (i * 41) % 58;
    ctx.fillStyle = '#294541';
    ctx.fillRect(x - 1, y, 3, 9);
    ctx.beginPath();
    ctx.arc(x, y - 2, 5 + i % 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#bdd0ca';
  ctx.font = '600 17px system-ui';
  ctx.fillText('LAKE ONTARIO', 24, 268);

  function line(coords, colour, width) {
    ctx.beginPath();
    coords.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  line(points, '#809087', 5);
  line(points.slice(0, (run?.leg ?? 0) + 1), '#ffbd83', 6);
  ctx.font = '600 18px system-ui';
  ctx.textAlign = 'center';
  points.forEach(([x,y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#f0e8dc';
    ctx.fill();
    if (i % 2 === 0) {
      ctx.fillText(i * 2.5 + ' km', x, y + 26);
    }
  });
  ctx.textAlign = 'start';
  const recCentre = [322, 39];
  line([points[4], recCentre], '#91bca9', 3);
  ctx.fillStyle = '#d5eadf';
  ctx.fillText('Indoor exit', 338, 43);

  const position = points[run?.leg ?? 0];
  if (branch) line([position, fork], '#ffbd83', 4);
  const [x, y] = branch ? fork : position;
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#ffbd83';
  ctx.fill();
  ctx.strokeStyle = '#242923';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (!branch && airReading() >= 10) {
    ctx.fillStyle = airReading() > 10 ? '#d7997242' : '#d7997229';
    ctx.fillRect(0, 0, 650, 295);
  }
  ui.map.setAttribute('aria-label', 'Waterfront map. Current marker: ' + ui.location.textContent + '.');
}

function dashboard(branch) {
  const km = (run?.leg ?? 0) * 2.5;
  ui.distance.textContent = km;
  ui.progress.value = km;
  ui.location.textContent = {indoor:'Filtered rec centre', home:'Off trail · heading home', care:'Off trail · emergency care'}[branch] ?? landmarks[run?.leg ?? 0][0];
  ui.stats.hidden = !run;
  const aqhi = airReading();
  const risk = aqhi > 10 ? 'Very high' : aqhi >= 7 ? 'High' : 'Moderate';
  ui.air.setAttribute('data-risk', risk.toLowerCase().replace(' ', '-'));
  const reading = document.createElement('strong');
  reading.textContent = 'Outdoor AQHI ' + (aqhi > 10 ? '10+' : aqhi) + ' · ' + risk + ' risk';
  const weatherText = document.createElement('small');
  weatherText.textContent = branch === 'indoor' ? 'Inside the filtered rec centre.'
    : run?.weather ? run.weather.label + '. ' + run.weather.text : 'Persistent wildfire haze.';
  ui.air.replaceChildren(reading, weatherText);
  ui.runner.hidden = !run;
  ui.equipment.replaceChildren();
  if (run) {
    drawPortrait();
    ui['runner-name'].textContent = run.runner;
    const icons = {'Power bank':'battery-charging', Water:'droplet', N95:'shield', 'Trail radio':'radio', 'Trail map':'map'};
    const items = run.kit.map(item => [icons[item], item]);
    items.push(['battery-charging', run.phone ? 'Phone ' + run.phone + '/7' : 'Phone dead']);
    if (run.shared) items.push(['map-pin', 'Jules has your location']);
    for (const [symbol, label] of items) {
      const item = document.createElement('li');
      const icon = document.createElement('img');
      icon.className = 'icon';
      icon.src = 'assets/' + symbol + '.svg';
      icon.alt = '';
      item.append(icon, label);
      ui.equipment.append(item);
    }
  }
  if (run) {
    for (const stat of ['hp', 'stamina', 'composure']) {
      ui[stat].value = run[stat];
      ui[stat + '-value'].textContent = run[stat];
    }
  }
  drawMap(branch);
}

function screen(context, title, story) {
  ui.context.textContent = context;
  ui.title.textContent = title;
  ui.story.textContent = story;
  ui.choices.hidden = false;
  ui.choices.replaceChildren();
  ui.utilities.replaceChildren();
  ui.result.replaceChildren();
  ui.learning.replaceChildren();
  ui.continue.hidden = true;
  pending = undefined;
  ui.title.focus();
}

function button(label, action, detail, container = ui.choices, runner) {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = label;
  if (runner) {
    const portrait = document.createElement('canvas');
    portrait.width = portrait.height = 64;
    portrait.setAttribute('aria-hidden', 'true');
    drawPortrait(portrait, runner);
    control.className = 'runner-choice';
    control.replaceChildren(portrait);
    const copy = document.createElement('span');
    copy.className = 'choice-copy';
    copy.textContent = label;
    control.append(copy);
    const description = document.createElement('span');
    description.textContent = detail;
    copy.append(description);
  } else if (detail) {
    const caption = document.createElement('span');
    caption.textContent = detail;
    control.append(caption);
  }
  control.addEventListener('click', () => {
    if (control.getAttribute('aria-disabled') !== 'true') action(control);
  });
  container.append(control);
}

function menu() {
  run = undefined;
  dashboard();
  screen('Choose your runner', 'One route. Two runners.', 'You and Jules have trained for a month. With the city under smoke, your group needs a plan.');
  for (const runner of runners) {
    button(runner.name, () => {
      run = {runner:runner.name, leg:0, hp:100, stamina:100, composure:runner.composure,
        phone:runner.phone, kit:[...runner.kit], shared:false, seen:new Set()};
      show('route');
    }, runner.detail, ui.choices, runner.name);
  }
}

function routeScene(random = Math.random) {
  if (run.leg === 0) return fixed.start;
  if (run.leg === 4) return fixed.midpoint;
  const pool = encounters.filter(event => event.at.includes(run.leg)
    && !run.seen.has(event.id) && (!event.available || event.available(run)));
  if (!pool.length) return fixed.fallback;
  let roll = random() * pool.reduce((sum, event) => sum + event.weight, 0);
  for (const event of pool) {
    roll -= event.weight;
    if (roll < 0) {
      run.seen.add(event.id);
      return event;
    }
  }
}

function show(destination) {
  if (destination === 'route') updateWeather();
  const branch = {relay:'indoor', indoor:'indoor', mascot:'indoor', home:'home', escorted:'home', pickup:'care', rescue:'care'}[destination];
  dashboard(branch);
  if (endings[destination]) {
    outcomes.add(destination);
    const [title, story] = endings[destination];
    screen('Ending · ' + outcomes.size + ' of ' + Object.keys(endings).length + ' found', title,
      story + ' Outdoor distance: ' + run.leg * 2.5 + ' km.');
    button('Choose a runner and replay', menu);
    return;
  }

  const scene = destination === 'route' ? routeScene() : fixed[destination];
  screen(run.runner + ' / ' + ui.location.textContent, scene.title, scene.text);
  renderChoices(scene, destination);
}

function renderChoices(scene, destination) {
  ui.choices.hidden = false;
  ui.choices.replaceChildren();
  const choices = [...scene.choices];
  if (destination === 'route' && run.leg > 0 && !scene.closed) {
    if (!choices.some(choice => choice.travel === 'walk' && (!choice.requires || choice.requires(run)))) choices.push(walk);
    if (!choices.includes(home)) choices.push(home);
  }
  if (destination === 'route' && run.leg > 0 && !scene.closed && run.kit.includes('N95') && !choices.includes(maskExit)) {
    choices.push(maskExit);
  }
  for (const choice of choices) {
    if (choice.requires && !choice.requires(run)) continue;
    if (choice.travel && choice.travel !== 'walk' && run.stamina < -paces[choice.travel].stamina) continue;
    button(choice.label, control => apply(choice, control, scene));
  }
  if (destination === 'route' && !scene.closed) showUtilities(scene);
}

function showUtilities(scene) {
  ui.utilities.replaceChildren();
  const available = utilities.filter(tool => run.kit.includes(tool.item) && tool.requires(run));
  if (!available.length) return;
  const heading = document.createElement('p');
  const bag = document.createElement('img');
  bag.className = 'icon';
  bag.src = 'assets/backpack.svg';
  bag.alt = '';
  heading.append(bag, 'Use a tool before choosing your next move');
  ui.utilities.append(heading);
  for (const tool of available) {
    button(tool.label, () => {
      if (pending || !run.kit.includes(tool.item) || !tool.requires(run)) return;
      updateStats(tool);
      dashboard();
      const result = document.createElement('p');
      result.textContent = tool.result;
      ui.result.replaceChildren(result);
      showCourseCard(ui.learning, runCourseTopic({}, tool));
      // Refresh the same scene so a newly charged phone can unlock its choices.
      renderChoices(scene, 'route');
      (ui.utilities.querySelector('button') || ui.choices.querySelector('button'))?.focus();
    }, undefined, ui.utilities);
  }
}

function updateStats(choice, pace) {
  for (const stat of ['hp', 'stamina', 'composure']) {
    const change = stat === 'hp' ? -exposureLoss(pace) : (pace?.[stat] ?? 0);
    run[stat] = clamp(run[stat] + change + (choice[stat] ?? 0), 100);
  }
  run.phone = clamp(run.phone + (choice.phone ?? 0) - (pace ? 1 : 0), 7);
  if (choice.use) run.kit = run.kit.filter(item => item !== choice.use);
  if (choice.give && !run.kit.includes(choice.give)) run.kit.push(choice.give);
  if (choice.shared) run.shared = true;
  if (pace) run.leg += 1;
}

function apply(choice, control, scene) {
  ui.utilities.replaceChildren();
  for (const other of ui.choices.children) {
    if (other === control) other.setAttribute('aria-disabled', 'true');
    else other.disabled = true;
  }

  const pace = paces[choice.travel];
  updateStats(choice, pace);

  let destination = choice.next || 'route';
  let text = choice.result;
  if (pace && run.hp === 0) {
    destination = 'rescue';
    text = run.shared
      ? 'You collapse near the marker. Jules follows your pin, finds you and calls 911.'
      : 'You collapse near the marker. A cyclist stops and calls 911.';
  } else if (pace && run.hp <= 15) {
    destination = 'critical';
    text = 'You reach the marker, then stop. You are having serious trouble breathing.';
  } else if (destination === 'home' && run.hp <= 30) {
    destination = 'pickup';
    text = 'You stop short of the pickup point. A trail marshal notices and comes over to help.';
  } else if (pace && run.leg === landmarks.length - 1) {
    destination = 'finish';
  }
  dashboard();
  ui.choices.hidden = true;
  const selected = document.createElement('p');
  selected.className = 'result-choice';
  selected.textContent = choice.label;
  const consequence = document.createElement('p');
  consequence.textContent = text;
  ui.result.replaceChildren(selected, consequence);
  if (choice.note && destination !== 'rescue' && destination !== 'critical') {
    const note = document.createElement('p');
    note.textContent = choice.note;
    ui.result.append(note);
  }
  showCourseCard(ui.learning, runCourseTopic(scene, choice, run.weather?.id, destination));
  pending = destination;
  ui.continue.textContent = endings[destination] ? 'See ending' : 'Continue';
  ui.continue.hidden = false;
  ui.result.focus();
}

ui.continue.addEventListener('click', () => {
  if (pending) show(pending);
});
ui['field-guide'].addEventListener('click', () => ui.guide.showModal());
drawSkyline();
menu();







