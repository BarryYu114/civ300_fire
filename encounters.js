const landmarks = [
  ['Harbourfront', 42, 157], ['Marina', 105, 119], ['Footbridge', 178, 145],
  ['Boardwalk', 250, 91], ['Rec Centre', 324, 111], ['Beach', 401, 163],
  ['Lookout', 480, 102], ['East Pier', 551, 136], ['Finish', 612, 73]
];

const jog = {label: 'Keep jogging', travel: 'jog', result: 'You settle into your pace. The next marker comes into view.'};
const walk = {label: 'Walk the next leg', travel: 'walk', result: 'You ease off and give yourself more time to reach the next marker.'};
const home = {label: 'End the run and arrange a ride home', next: 'home', result: 'The group gets your update. The rest of the route can wait.'};
const relay = {label: 'Move the run to the filtered rec centre', next: 'relay', result: 'The centre confirms the room is open. Jules redirects the group.'};
const maskExit = {
  label: 'Put on the N95 and take the short exit to the rec centre',
  requires: s => s.kit.includes('N95'), next: 'relay', hp: -2,
  result: 'You take the short connector to the centre.',
  note: 'A well-fitting respirator helps filter fine smoke particles during necessary outdoor travel.'
};

const fixed = {
  start: {
    title: 'The warning on your lock screen',
    text: 'A month of training. Twenty kilometres. Then Jules texts: “AQHI is 8. I’m meeting you halfway, but the centre says the indoor track’s open. Your call.”',
    choices: [relay, {...jog, label: 'Start the outdoor route'}]
  },
  midpoint: {
    title: 'Jules at the midpoint',
    text: 'At the rec centre doors, Jules holds up two folded route maps. “I’ve got half the group inside. What should I tell the others?”',
    choices: [
      {...relay, label: 'Dev: ask your supervisor to open the relay room', requires: s => s.runner === 'Dev'},
      {...relay, label: 'Maya: rally the group with a voice message', requires: s => s.runner === 'Maya' && s.composure >= 45 && s.phone > 0},
      maskExit, relay, home,
      {...walk, label: 'Share your location with Jules and continue on foot', requires: s => s.phone > 0 && !s.shared,
        phone: -1, shared: true, result: 'Jules pins your location and promises to check in at the next stop.'},
      jog
    ]
  },
  relay: {
    title: 'Hand off the baton',
    text: 'The air in the filtered centre feels different. Jules has taped lanes on the floor and recruited enough people to split the remaining distance.',
    choices: [
      {label: 'Join the group for the final indoor leg', next: 'indoor', composure: 12,
       result: 'Someone starts a playlist and Jules hands you the baton for the last lap.'},
      {label: 'Coach from the sidelines', next: 'indoor', composure: 6,
       result: 'You call the handoffs from the bench. Jules brings you the baton after the finish.'}
    ]
  },
  critical: {
    title: 'You can’t catch your breath',
    text: 'You stop on the trail with severe trouble breathing. The next kilometre can wait.',
    choices: [
      {label: 'Stop and call 911', requires: s => s.phone > 0, next: 'rescue',
       result: 'You tell the dispatcher your last waypoint. Paramedics meet you on the trail.'},
      {label: 'Stop and ask a passerby to call 911', next: 'rescue',
       result: 'A cyclist stops, calls 911, and stays with you until help arrives.'}
    ]
  },
  fallback: {
    title: 'Between markers',
    text: 'The lake is a flat grey strip beside the path. You can see the next trail sign through the haze.',
    choices: [jog, walk, home]
  }
};

const encounters = [
  {
    id: 'pace', at: [1, 2, 3, 5], weight: 2, title: 'Keeping pace',
    text: 'A runner from your group draws level. “Bet you can’t beat me to the sign.”',
    choices: [
      {label: 'Sprint to the sign', travel: 'sprint', result: 'You get there first, breathing hard.',
       note: 'Hard exercise makes you breathe more air, which can increase the smoke particles you inhale.'},
      {...walk, label: 'Let them go and walk your own pace', composure: 5}
    ]
  },
  {
    id: 'bridge', at: [2, 3], weight: 3, title: 'Bridge works',
    text: 'An orange fence blocks the bridge. A handwritten sign points to a longer outdoor detour.',
    choices: [
      {...jog, label: 'Follow the longer detour', hp: -6, result: 'The detour keeps you outside longer than planned.'},
      {...relay, label: 'Take the connector to the rec centre', result: 'Jules gets your update as you leave the trail.'}, maskExit
    ]
  },
  {
    id: 'humidity', at: [2, 3, 5, 6, 7], weight: 2, title: 'The damp breeze',
    text: 'The air cools and feels damp. A group message claims the humidity must have cleared the smoke.',
    choices: [
      {...walk, label: 'Check the AQHI and walk toward the next exit', composure: 6,
       note: 'Cooling can raise relative humidity without clearing smoke. Check the simulated AQHI for the current risk.'},
      {...jog, label: 'Keep jogging in the cooler air', note: 'Cooling air can approach saturation while smoke particles remain.'}
    ]
  },
  {
    id: 'skyline', at: [3, 5, 6, 7], weight: 2, title: 'A band above the skyline',
    text: 'A layer of smoke hangs above the towers. “Looks like it’s lifting,” someone says.',
    choices: [
      {...relay, label: 'Check the AQHI and use the indoor exit', note: 'Rising air expands and cools in lower pressure. That is adiabatic cooling. Smoke aloft gives an incomplete picture of air quality at street level.'},
      {...jog, label: 'Continue beneath the plume', note: 'Smoke can remain near the ground even when you see a layer overhead.'}
    ]
  },
  {
    id: 'battery', at: [5, 6, 7], weight: 4, available: s => s.phone > 0 && s.phone <= 2, title: 'Low battery',
    text: 'Your screen dims. Jules just asked for a location pin.',
    choices: [
      {...walk, label: 'Connect the power bank and send the pin', requires: s => s.kit.includes('Power bank'),
       phone: 4, shared: true, use: 'Power bank', result: 'The charge light blinks on. Jules gets your pin.'},
      {...walk, label: 'Send your pin before the phone dies', phone: -2, shared: true, result: 'The pin goes through. The screen goes black.'},
      {...jog, label: 'Pocket the phone and keep going', result: 'You save the last of the battery and continue.'}
    ]
  },
  {
    id: 'thirst', at: [1, 2, 3, 5, 6], weight: 2, available: s => s.kit.includes('Water'), title: 'The water bottle',
    text: 'The lake breeze does little for your dry mouth. You have one bottle left.',
    choices: [
      {...walk, label: 'Drink some water and ease your pace', stamina: 8, use: 'Water',
       result: 'The water eases your thirst as you walk.', note: 'Hydration helps with thirst. It does not filter the air you breathe.'},
      {...jog, label: 'Save the water for later'}
    ]
  },
  {
    id: 'checkin', at: [1, 2, 3, 5, 6, 7], weight: 2, available: s => !s.shared && s.phone > 0, title: 'A missed call',
    text: 'A missed call from Jules appears under the AQHI alert. “Send me a pin when you get this.”',
    choices: [
      {...walk, label: 'Send your location and walk', shared: true, phone: -1,
       result: 'Jules replies with a thumbs-up and the next exit.'},
      {...jog, label: 'Keep moving and reply later', composure: -5}
    ]
  }
];

// Scenario readings and game damage factors, with fictional frequencies and durations.
const baseAir = [8, 8, 8, 7, 7, 8, 8, 7, 7];
const weather = [
  {id:'plume', label:'Smoke plume arrives', aqhi:11, chance:.05, duration:2,
   text:'A wind shift brings dense smoke toward the waterfront.'},
  {id:'inversion', label:'Stagnant air', aqhi:10, chance:.06, duration:2,
   text:'Light winds and a temperature inversion limit vertical mixing.'},
  {id:'wind', label:'Wind shift', aqhi:5, chance:.09, duration:2,
   text:'The wind carries the plume away from this part of the shore.'},
  {id:'rain', label:'Passing shower', aqhi:6, chance:.08, duration:1,
   text:'Rain can remove some particles. The simulated reading has dropped.'}
];

encounters.push(
  {id:'crew', at:[1,2,3,5,6], weight:2, title:'The repair crew',
   text:'A trail volunteer waves you over. Their crew keeps spare power banks for people who need to contact a ride.',
   choices:[{...walk,label:'Borrow a power bank and walk', give:'Power bank', composure:8,
     result:'The volunteer clips a spare battery to your bag and marks the nearest exit on your map.'}, jog]},
  {id:'station', at:[2,3,5,6,7], weight:2, title:'The air-filter demo',
   text:'A library outreach worker is showing people the portable air cleaner in a nearby community room.',
   choices:[{...relay,label:'Accept the worker’s offer to head indoors', result:'The worker helps you get inside and calls the rec centre for Jules.'}, walk]},
  {id:'bench', at:[1,2,3,5,6], weight:2, title:'A volunteer with a radio',
   text:'A marshal hears Jules checking in over the radio and offers to relay your location.',
   choices:[{...walk,label:'Ask the marshal to radio Jules', shared:true, composure:8,
     result:'Jules reads your waypoint back over the radio. Your phone can stay in your pocket.'}, jog]},
  {id:'broken', at:[2,3,5,6,7], weight:2, title:'A soaked charging cable',
   text:'You open your bag and find water near the charging cable.',
   available:s=>s.kit.includes('Power bank'),
   choices:[{...walk,label:'Pack the cable away and ask the next marshal for help', use:'Power bank',
     result:'The cable is out of action. You head for the next staffed spot.'}, home]},
  {id:'closure', at:[3,5,6,7], weight:2, closed:true, title:'The last barrier',
   text:'A police officer is clearing a temporarily closed stretch of waterfront. The gate ahead is already locked.',
   choices:[{label:'Take the supervised shuttle back', next:'escorted',
     result:'The officer points you toward the staffed shuttle. The waterfront leg ends here.'},
     {...relay,label:'Ask for the shuttle stop nearest the rec centre'}]},
  {id:'mascot', at:[2,3,5,6], weight:1, title:'The mascot needs a substitute',
   text:'A rec centre volunteer is holding a foam salmon head in the doorway. “Our mascot called in sick. Can you hold this for one photo?”',
   choices:[{label:'Accept the indoor photo assignment', next:'mascot',
     result:'You step inside. The local paper’s photographer asks you to look more like a fish.'}, walk]},
  {id:'boards', at:[1,2,3,5,6,7], weight:2, title:'Slippery boards',
   text:'The boards by the marina are slick. The detour is dry, but it adds time outdoors.',
   choices:[{...walk,label:'Walk the longer dry detour', hp:-3,result:'You stay on your feet, though you spend extra time outside.'}, home]}
);



encounters.push(
  {
    id:'neighbours', at:[1,2,3,5,6,7], weight:2, title:'The Saturday run club',
    text:'Two runners in matching blue shirts are walking toward the next marker. One asks if you want company.',
    choices:[
      {...walk, label:'Walk with them to the next marker', composure:3,
       result:'You trade favourite waterfront routes. They turn off at the next marker and wave goodbye.'},
      {...walk, label:'Wave and walk on your own',
       result:'They wave back. The sound of their conversation fades behind you.'}
    ]
  },
  {
    id:'pace-check', at:[1,2,3,5,6,7], weight:2, title:'Check your split',
    text:'A trail sign marks the start of a measured stretch. You could time an easy walk to see how your pace feels today.',
    choices:[
      {...walk, label:'Time an easy walk to the next marker', requires:s=>s.phone > 0, phone:-1,
       result:'You save the split on your phone and keep your pace comfortable.'},
      {...walk, label:'Skip the timing and walk on',
       result:'You leave the timer off and follow the distance signs.'}
    ]
  },
  {
    id:'water-kiosk', at:[2,3,5,7], weight:2, title:'The waterfront kiosk',
    text:'A little kiosk is open beside the trail. The fridge is stocked with cold water.',
    choices:[
      {...walk, label:'Buy water and carry it to the next marker', requires:s=>!s.kit.includes('Water'), give:'Water',
       result:'You tuck the bottle into your bag for later.'},
      {...walk, label:'Keep the water you already packed', requires:s=>s.kit.includes('Water'),
       result:'You check your bag, wave to the cashier, and keep walking.'},
      {...walk, label:'Pass the kiosk and keep walking',
       result:'The kiosk bell rings behind you as you head along the trail.'}
    ]
  },
  {
    id:'quick-rest', at:[2,3,5,6], weight:2, title:'A seat by the window',
    text:'The nearest rec centre has a filtered foyer with an empty bench. You have time for a short break before the next leg.',
    choices:[
      {...walk, label:'Rest indoors briefly, then walk to the next marker', stamina:7,
       result:'You take a seat for a few minutes, then walk the next outdoor leg.'},
      {...walk, label:'Skip the break and walk on',
       result:'You stay on the path and head for the next marker.'}
    ]
  }
);

const utilities = [
  {item:'Water', label:'Drink water', stamina:8, use:'Water',
   requires:s=>s.stamina < 100, result:'You finish the bottle. Your throat feels less dry.'},
  {item:'Power bank', label:'Recharge your phone', phone:4, use:'Power bank',
   requires:s=>s.phone < 7, result:'The phone lights up again. You pack away the spent power bank.'},
  {item:'Trail radio', label:'Radio your location to Jules', shared:true,
   requires:s=>!s.shared, result:'Jules reads back your waypoint and tells the group where you are.'}
];

fixed.start.choices.push(
  {...walk, label:'Walk the first leg and reassess at the marina'},
  {...walk, label:'Tell Jules your route before leaving', shared:true,
   result:'Jules saves your route and asks you to check in at the midpoint.'},
  {...home, label:'Postpone and head home before starting'}
);
fixed.midpoint.choices.push(
  {...walk, label:'Borrow Jules’s trail radio and continue on foot', give:'Trail radio',
   requires:s=>!s.kit.includes('Trail radio'), result:'Jules shows you which channel the marshals are using.'}
);
fixed.relay.choices.push(
  {label:'Log everyone’s splits from the timing table', next:'indoor', composure:8,
   result:'You announce the group total as the final runner crosses the line.'}
);
fixed.critical.choices.push(
  {label:'Use the trail radio to ask a marshal to call 911', next:'rescue',
   requires:s=>s.kit.includes('Trail radio'), result:'A marshal relays your waypoint to emergency services and comes to stay with you.'}
);

const extraChoices = {
  pace: {...walk,label:'Ask the runner to slow down and stay with you', composure:4},
  bridge: {...walk,label:'Unfold the trail map and take the marked short detour',
    requires:s=>s.kit.includes('Trail map'), result:'You find a marked connector that avoids the long detour.'},
  humidity: {...walk,label:'Call Jules and compare readings before moving on', requires:s=>s.phone>0, phone:-1, shared:true,
    result:'You compare readings and tell Jules where you are.'},
  skyline: {...walk,label:'Take the marked path to the next marshal', composure:3},
  battery: {...walk,label:'Use the trail radio to check in instead', requires:s=>s.kit.includes('Trail radio'), shared:true,
    result:'Jules gets your waypoint without using your phone.'},
  thirst: {...walk,label:'Save the bottle and walk to the next stop'},
  checkin: {...relay,label:'Call Jules and arrange an indoor meetup'},
  crew: {...walk,label:'Pick up a printed trail map and continue', give:'Trail map',
    requires:s=>!s.kit.includes('Trail map'), result:'The volunteer circles the short detours and staffed exits.'},
  station: {...walk,label:'Pick up a spare N95 and continue on foot', give:'N95',
    requires:s=>!s.kit.includes('N95'), result:'The outreach worker gives you a sealed N95 for necessary travel.'},
  bench: {...walk,label:'Borrow the spare trail radio', give:'Trail radio',
    requires:s=>!s.kit.includes('Trail radio'), result:'The marshal hands you a radio tuned to the trail crew.'},
  broken: {...walk,label:'Use the trail radio and leave the cable packed', requires:s=>s.kit.includes('Trail radio'),
    use:'Power bank', shared:true, result:'Jules hears your check-in over the radio.'},
  closure: {...home,label:'Ask the officer to wait with you while you arrange a pickup'},
  mascot: {...relay,label:'Decline the photo and ask about the indoor track'},
  boards: {...walk,label:'Use the trail map to find the paved connector',
    requires:s=>s.kit.includes('Trail map'), result:'The paved connector avoids the slick boards and the longer detour.'},
  neighbours: {...walk,label:'Ask the club for the nearest staffed exit', give:'Trail map',
    requires:s=>!s.kit.includes('Trail map'), result:'One of the runners hands you an extra route map.'},
  'pace-check': {...walk,label:'Walk to the marker and compare your pace by feel', composure:3},
  'water-kiosk': {...walk,label:'Ask the cashier to point out a place to rest', composure:3},
  'quick-rest': {...relay,label:'Stay inside and ask Jules to bring the group here'}
};

for (const encounter of encounters) {
  const extra = extraChoices[encounter.id];
  if (extra) encounter.choices.push(extra);
}

