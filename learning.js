const health = 'https://www.canada.ca/en/health-canada/services/publications/healthy-living/wildfire-smoke-health.html';
const airQuality = 'https://www.canada.ca/en/environment-climate-change/services/air-quality-health-index/weather.html';
const airSlides = ['CIV300-ENV346-M2 Air Water 20260928-2.pdf', 'M2 · Air and Water'];
const weatherSlides = ['CIV300-ENV346 M3 Weather 20261005-1 (1).pdf', 'M3 · Weather'];

const courseTopics = {
  humidity: ['Why cooler air can feel more humid',
    'Relative humidity compares the water vapour in the air with the amount needed for saturation at that temperature. As air cools, less vapour is needed to reach saturation, so relative humidity can rise even if the amount of vapour stays the same. The damp breeze in this scene tells you about moisture. Check the AQHI to assess smoke.',
    [airSlides, 85]],
  cooling: ['Why rising air cools',
    'As a parcel of air rises, the surrounding pressure drops. The parcel expands and does work on the surrounding air, so its temperature falls even without exchanging heat. That is adiabatic cooling. A plume above the skyline can cool as it rises while another layer of smoke remains near the trail.',
    [weatherSlides, 29]],
  inversion: ['Why an inversion traps smoke',
    'Normally, air can mix upward and spread pollutants through a deeper layer. During an inversion, warmer air sits over cooler surface air and limits that vertical mixing. Smoke can accumulate near breathing height, increasing the concentration you inhale on an outdoor leg.',
    [weatherSlides, 75]],
  rain: ['How rain can remove smoke particles',
    'In warm clouds, droplets grow as they collide and merge. Falling rain can also collect some airborne particles and bring them to the ground. That can lower particle concentrations for a while. If wind keeps bringing smoke in, air quality can worsen again after the shower.',
    [weatherSlides, 81], airQuality],
  measurements: ['Match the measurement to the question',
    'A wet-bulb thermometer cools as water evaporates from its wick. The temperature difference from a dry thermometer helps estimate humidity. Your split measures pace. The AQHI describes health risk from outdoor air pollution, so use it when deciding whether to continue.',
    [airSlides, 93]],
  smoke: ['How wildfire smoke reaches Toronto',
    'Wildfires emit fine particles called PM2.5, named for their diameter of 2.5 micrometres or less. Winds carry them far from the fire. When wind direction shifts, the plume can move toward or away from the waterfront, changing how much smoke is in the air you breathe.',
    [['CIV300-M6 Climate.pdf', 'M6 · Canadian wildfires'], 28], airQuality],
  travel: ['How much smoke you breathe on the trail',
    'The amount of smoke you inhale depends on three things: the particle concentration, how much air you breathe per minute, and how long you spend in it. Running harder increases how much air you breathe each minute. Walking eases exertion, but a long detour can keep you in the smoke longer.',
    null, health],
  shelter: ['Why cleaner indoor air changes exposure',
    'Outdoor smoke can get inside through open windows, doors and ventilation. A HEPA air cleaner removes fine particles from air passing through its filter. Moving the activity to the filtered rec centre reduces the time you spend breathing smoky outdoor air.',
    null, health],
  contact: ['Why a check-in matters when smoke shifts',
    'Wind can move a plume across the city, changing outdoor air quality along the route. Sharing your location gives Jules a place to meet you if the group switches to an indoor stop or you need a pickup.',
    null, airQuality],
  gear: ['How gear changes your route',
    'A shorter route to an exit means fewer minutes breathing smoky air. A map can reveal that route, and a charged phone or radio can help arrange a pickup. The gear helps by changing where you go and how long you stay outside.',
    null, health],
  mask: ['How an N95 reduces particle exposure',
    'A well-fitting N95 filters fine particles from the air drawn through it. Gaps around the mask let smoky air bypass the filter, so fit matters. The respirator filters particles while smoke gases can still pass through.',
    null, health],
  water: ['Why humidity changes how you cool down',
    'Sweat cools your skin when it evaporates. In humid air, evaporation slows, so sweating is less effective at cooling you. Drinking water helps replace fluid lost through sweating. The amount of smoke you inhale still depends on the air you breathe.',
    [airSlides, 85]],
  emergency: ['Why serious breathing symptoms end the run',
    'Fine smoke particles can reach deep into the lungs and irritate the airways. Severe trouble breathing is a medical emergency. In this scene, stopping and getting emergency help takes priority over reaching the next marker.',
    null, health]
};

function appendSource(card, href, label) {
  const source = document.createElement('a');
  source.href = href;
  source.target = '_blank';
  source.rel = 'noopener';
  source.textContent = label;
  card.append(source);
}

function showCourseCard(container, topic) {
  const [title, explanation, lecture, reference] = courseTopics[topic];
  const card = document.createElement('details');
  card.className = 'course-card';
  card.open = true;
  const heading = document.createElement('summary');
  heading.textContent = 'CIV 300 · ' + title;
  const body = document.createElement('p');
  body.textContent = explanation;
  card.append(heading, body);
  if (lecture) {
    const [[file, module], page] = lecture;
    const citation = module + ' · PDF page ' + page;
    if (location.protocol === 'file:') {
      appendSource(card, 'course%20material/' + encodeURIComponent(file) + '#page=' + page, citation);
    } else {
      const label = document.createElement('small');
      label.textContent = citation;
      card.append(label);
    }
  }
  if (reference) {
    appendSource(card, reference, reference === health ? 'Health Canada' : 'Environment and Climate Change Canada');
  }
  container.replaceChildren(card);
}

function runCourseTopic(scene, choice, weatherId, destination) {
  if (scene === fixed.critical || destination === 'critical' || destination === 'rescue') return 'emergency';
  if (scene.id === 'humidity') return 'humidity';
  if (scene.id === 'skyline') return 'cooling';
  if (scene.id === 'pace-check') return 'measurements';
  if (choice === maskExit || choice.give === 'N95') return 'mask';
  if (choice.item === 'Water' || choice.use === 'Water' || choice.give === 'Water') return 'water';
  if (choice.travel && weatherId === 'inversion') return 'inversion';
  if (choice.travel && weatherId === 'rain') return 'rain';
  if (choice.travel && weatherId) return 'smoke';
  if (choice.shared) return 'contact';
  if (choice.item || choice.give || choice.use) return 'gear';
  return choice.travel ? 'travel' : 'shelter';
}
