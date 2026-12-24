// Works out how someone can get to a place, what it costs and what to do when. No page code, so node can test it.
{
const add = (d, n) => { const [y, m, x] = d.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, x + n)); return t.toISOString().slice(0, 10); };
const COMFORT = 1.7, SOLO = 1.35;   // our own rough multipliers for nicer hotels and for not sharing a room

// Ways to travel, best first. `typed` holds real fares the person entered, by way id.
function ways(place, from, near, people, typed = {}) {
  if (place.home === from) return [{ id: 'local', name: 'You’re already close', legs: [from, place.name], arrive: place.hub, land: 0, hours: 0, typed: null, local: true }];
  const w = [], direct = place.direct[from], train = place.train && place.train[from];
  if (direct) w.push({ id: 'direct', name: 'Fly direct', legs: [from, direct], arrive: direct, book: from, land: 0, hours: 0 });
  const bus = place.bus && place.bus[from];
  // A short train ride beats flying, so it goes first and sets the estimate.
  if (train) w[train[0] <= 6 ? 'unshift' : 'push']({ id: 'train', name: 'Take the train', legs: [from, place.hub], arrive: place.hub, book: from, land: 0, hours: train[0], train });
  if (bus) w.push({ id: 'bus', name: 'Take the bus', legs: [from, place.hub], arrive: place.hub, book: from, land: 0, hours: bus[0], train: bus, bus: true });
  else if (place.via) w.push({ id: 'via', name: `Reach ${place.via[0]}, then take the overnight bus`, legs: [from, place.via[0], place.hub], arrive: place.hub, book: from, to: place.via[0], land: place.via[2], hours: place.via[1], via: true });
  // Within India a longer land trip to another airport only makes sense when nothing simpler exists.
  if (!place.india || (!direct && !train && !place.via)) for (const [hub, hours, fare] of near[from] || []) if (place.direct[hub]) w.push({ id: 'hub-' + hub, name: `Train or bus to ${hub}, then fly direct`, legs: [from, hub, place.direct[hub]], arrive: place.direct[hub], book: hub, land: fare * 2, hours });
  if (!place.via && (!place.india || !direct)) w.push({ id: 'stop', name: 'Fly with one stop', legs: [from, 'one stop', place.hub], arrive: place.hub, book: from, land: 0, hours: 0 });
  for (const x of w) { x.typed = typed[x.id] > 0 ? typed[x.id] : null; if (x.typed) x.total = (x.typed + x.land) * people; }
  const priced = w.filter(x => x.total); if (priced.length) priced.reduce((a, b) => b.total < a.total ? b : a).cheapest = true;
  return w;
}
// Cost per person, [low, high] for each part.
function cost(place, t, way) {
  const k = (t.style === 'comfort' ? COMFORT : 1) * (t.people === 1 ? SOLO : 1), both = f => [f(0), f(1)], land = way ? way.land : 0;
  const parts = [
    [place.india ? 'Getting there and back' : 'Flights and getting to the airport', way && way.local ? [0, 0] : way && way.typed ? [way.typed + land, way.typed + land] : way && way.train ? way.train.slice(1, 3) : both(i => place.fare[i] + land)],
    ['Hotel, food and local travel', both(i => Math.round(place.day[i] * t.days * k))],
    ['Sights and tours', place.tours],
    ['Visa and entry fees', both(() => place.visa(t.date, t.days).fee)],
    place.india ? ['Travel insurance, if you want it', [0, 500]] : ['SIM and travel insurance', [800, 1500]]];
  return { parts, total: both(i => parts.reduce((a, p) => a + p[1][i], 0)) };
}
const fits = (total, budget) => !budget ? '' : budget >= total[1] ? 'yes' : budget >= total[0] ? 'tight' : 'no';
// Which places the comparison list shows. `where` is 'all', 'india' or 'abroad'. `fit` keeps only places whose high estimate is within budget.
const shown = (rows, where, fit, budget) => rows.filter(r => (where === 'all' || !!r.x.india === (where === 'india')) && (!fit || !budget || fits(r.t, budget) === 'yes'));
// The trip's last day is start + days - 1.
function warnings(place, t) {
  const end = add(t.date, t.days - 1), out = place.avoid.filter(([a, b]) => t.date <= b && end >= a).map(x => x[2]), m = +t.date.slice(5, 7);
  if (!place.best.includes(m)) out.push(`${place.name} is usually better in other months, because of the weather or crowds.`);
  if (place.note) out.unshift(place.note);
  return out;
}
function days(place, t, arrive) {
  const ideas = place.plan[arrive] || place.plan[place.hub], n = Math.max(0, t.days - 2);
  return [`Arrive in ${arrive}, check in, easy evening`, ...Array.from({ length: n }, (_, i) => ideas[i] || 'Free day'), place.india ? 'Last shopping, travel home' : 'Last shopping, fly home'].slice(0, t.days);
}
function steps(place, t, today) {
  const v = place.visa(t.date, t.days), at = n => { const d = add(t.date, -n); return d < today ? today : d; };
  return [
    [today, place.docs || 'Check every passport is valid for 6 months after you land'],
    [today, place.india ? 'Compare fares, then book your tickets' : 'Compare fares, then book the flights'],
    ...(v.lead ? [[at(v.lead), `Apply for your entry approval. ${v.name}`]] : []),
    [at(14), 'Book hotels with free cancellation, and tours as a group'],
    [at(7), place.india ? 'Check the weather and any local travel notices' : 'Buy travel insurance and switch on foreign use for the cards you’ll carry'],
    ...(v.card ? [[at(3), 'Fill in the free arrival form']] : []),
    [t.date, place.india ? 'Set off' : 'Fly']].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
}
const searchLink = (from, to, t) => 'https://www.google.com/travel/flights?q=' + encodeURIComponent(`Flights from ${from} to ${to} on ${t.date} through ${add(t.date, t.days - 1)}`);
const out = { ways, cost, fits, shown, warnings, days, steps, searchLink, add };
if (typeof module !== 'undefined') module.exports = out; else window.TripGo = out;
}
