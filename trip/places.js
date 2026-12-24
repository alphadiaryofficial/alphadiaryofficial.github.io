// Destination facts for "How to go". Read docs/TRIP-PLANNER.md before editing.
// Money is rupees per person: [low, high]. `day` = shared room, food and local transport. `tours` = the whole trip.
// `direct` = arrival city for each Indian city reported to have a non-stop flight. Airlines change these often.
{
const CHECKED = '2026-12-24';
const all = (city, ...from) => Object.fromEntries(from.map(f => [f, city]));
const PLACES = [
  { id: 'vietnam', name: 'Vietnam', hub: 'Hanoi', fare: [20000, 26000], day: [2500, 4000], tours: [6000, 8000], best: [2, 3, 4, 10, 11],
    direct: { ...all('Hanoi', 'Delhi', 'Mumbai', 'Kolkata', 'Ahmedabad'), ...all('Ho Chi Minh City', 'Bengaluru', 'Hyderabad') },
    visa: () => ({ fee: 2400, name: 'E-visa needed, US$25', how: 'Apply yourself on the official site about 3 weeks before you fly. It usually takes 3 to 5 working days.', link: 'https://evisa.gov.vn/', lead: 21 }),
    avoid: [['2027-02-04', '2027-02-10', 'Tet, the lunar new year, falls in your dates. Many shops and sights close and transport fills up.']],
    plan: { Hanoi: ['Ha Long Bay day cruise', 'Ninh Binh: boat ride and Mua Cave viewpoint', 'Temple of Literature, Old Quarter and night market', 'Perfume Pagoda or Bat Trang pottery village', 'Mai Chau valley day trip', 'Free day for shopping and cafés'],
      'Ho Chi Minh City': ['War Remnants Museum, Notre-Dame and Ben Thanh market', 'Cu Chi tunnels', 'Mekong Delta day trip', 'Cho Lon markets and a river cruise', 'Vung Tau beach day', 'Free day for shopping and cafés'] },
    save: 'Book day cruises, not overnight ones, which often cost two to three times more.' },
  { id: 'thailand', name: 'Thailand', hub: 'Bangkok', fare: [14500, 27000], day: [3200, 5000], tours: [4000, 7000], best: [11, 12, 1, 2],
    direct: all('Bangkok', 'Delhi', 'Mumbai', 'Kolkata', 'Chennai', 'Bengaluru', 'Hyderabad'),
    visa: () => ({ fee: 0, name: 'No visa for up to 30 days', how: 'Fill in the free Thailand Digital Arrival Card within 3 days before you land.', link: 'https://tdac.immigration.go.th/', lead: 3 }),
    avoid: [['2027-04-13', '2027-04-15', 'Songkran, the Thai new year, falls in your dates. It is fun, but fares and hotels cost more.']],
    plan: { Bangkok: ['Grand Palace, Wat Pho and Wat Arun', 'Ayutthaya temples by train', 'Pattaya: Coral Island', 'Pattaya: Sanctuary of Truth, back to Bangkok', 'Floating market and Maeklong railway market', 'Chatuchak market and shopping'] },
    save: 'Bangkok with Pattaya needs no domestic flight. Phuket and Krabi usually do.' },
  { id: 'srilanka', name: 'Sri Lanka', hub: 'Colombo', fare: [8000, 19000], day: [2500, 3500], tours: [3000, 6000], best: [12, 1, 2, 3],
    direct: all('Colombo', 'Chennai', 'Bengaluru', 'Kochi', 'Delhi', 'Mumbai', 'Hyderabad', 'Ahmedabad'),
    visa: () => ({ fee: 0, name: 'Free ETA, but you must apply', how: 'Apply on the official site before you fly and wait for approval. It covers 30 days.', link: 'https://www.eta.gov.lk/', lead: 14 }),
    avoid: [], plan: { Colombo: ['Kandy: Temple of the Tooth', 'Train from Kandy to Ella', 'Ella: Nine Arches Bridge and Little Adam’s Peak', 'Galle Fort and a south coast beach', 'Mirissa beach and whale watching', 'Colombo markets and Galle Face Green'] },
    save: 'Trains are very cheap. Four people can also share one car and driver.' },
  { id: 'malaysia', name: 'Malaysia', hub: 'Kuala Lumpur', fare: [12000, 26000], day: [3500, 5000], tours: [3000, 5000], best: [1, 2, 5, 6, 7],
    direct: all('Kuala Lumpur', 'Delhi', 'Mumbai', 'Bengaluru', 'Chennai', 'Hyderabad', 'Kochi', 'Kolkata', 'Ahmedabad'),
    visa: date => date < '2027-01-01'
      ? { fee: 0, name: 'No visa if you land by 31 December 2026', how: 'Fill in the free Malaysia Digital Arrival Card within 3 days before you land.', link: 'https://imigresen-online.imi.gov.my/mdac/main', lead: 3 }
      : { fee: 3500, name: 'eVISA needed from 1 January 2027, about RM155', how: 'Apply on the MyVISA portal before you fly. The rule goes by the day you land, even if you booked earlier. Fees are not refunded.', link: 'https://malaysiavisa.imi.gov.my/', lead: 21 },
    avoid: [], plan: { 'Kuala Lumpur': ['Petronas Towers, KLCC Park and Bukit Bintang', 'Batu Caves and the city’s old quarter', 'Genting Highlands by cable car', 'Malacca day trip by bus', 'Putrajaya and shopping', 'Kuala Selangor fireflies'] },
    save: 'Buses to Genting and Malacca cost far less than private tours.' },
  { id: 'bali', name: 'Bali', hub: 'Bali', fare: [24000, 36000], day: [3000, 4800], tours: [4000, 7000], best: [4, 5, 6, 7, 8, 9, 10],
    direct: all('Bali', 'Delhi'),
    visa: () => ({ fee: 3500, name: 'Visa on arrival, IDR 500,000, plus IDR 150,000 tourist levy', how: 'Apply online before you fly to skip the airport queue. Pay the levy on the Love Bali site and fill in the free arrival card within 3 days before you land.', link: 'https://evisa.imigrasi.go.id/', lead: 14 }),
    avoid: [['2027-03-01', '2027-03-31', 'Bali’s airport closes for a full day each March or so for Nyepi, the day of silence. Check the date before you book.']],
    plan: { Bali: ['Ubud: rice terraces and Monkey Forest', 'Waterfalls and a temple near Ubud', 'Nusa Penida island day trip', 'Uluwatu temple and Kecak dance at sunset', 'Seminyak or Canggu beach day', 'Tanah Lot temple and shopping'] },
    save: 'Four people can share a car with driver for the day instead of booking tours.' },
];
// Nearest big airports by land, with rough train or road hours and a rough one-way fare per person.
const NEAR = { Pune: [['Mumbai', 4, 500]], Jaipur: [['Delhi', 5, 700]], Lucknow: [['Delhi', 7, 1000]], Chandigarh: [['Delhi', 4, 700]], Ahmedabad: [['Mumbai', 7, 1000]], Chennai: [['Bengaluru', 6, 800]], Bengaluru: [['Chennai', 6, 800]], Hyderabad: [['Bengaluru', 9, 1200]], Kochi: [['Bengaluru', 11, 1200]], Bhubaneswar: [['Kolkata', 7, 900]], Patna: [['Kolkata', 8, 1000]], Indore: [['Mumbai', 12, 1200]], Goa: [['Mumbai', 9, 1200]], Mumbai: [], Delhi: [], Kolkata: [], Guwahati: [], Coimbatore: [['Bengaluru', 7, 900]] };
const out = { PLACES, NEAR, PLACES_CHECKED: CHECKED };
if (typeof module !== 'undefined') module.exports = out; else window.TripPlaces = out;
}
