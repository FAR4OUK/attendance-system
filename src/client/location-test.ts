import { decideLocation, distanceM, type Point } from '../shared/location';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const log: string[] = [];
const KEY = 'buildingPoint';

const savedPoint = (): Point | null => JSON.parse(localStorage.getItem(KEY) ?? 'null');
const radius = () => Number($<HTMLInputElement>('radius').value) || 250;

function locate(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }),
  );
}

function add(line: string) {
  log.unshift(line);
  $('log').textContent = log.join('\n');
}

async function run(action: (p: GeolocationPosition, seconds: string) => string) {
  $('status').textContent = 'Finding your location…';
  const started = Date.now();
  try {
    const position = await locate();
    const text = action(position, ((Date.now() - started) / 1000).toFixed(1));
    $('status').textContent = text;
    add(`${new Date().toLocaleTimeString()}  ${text}`);
  } catch (error) {
    const text = `Failed: ${(error as GeolocationPositionError).message}`;
    $('status').textContent = text;
    add(`${new Date().toLocaleTimeString()}  ${text}`);
  }
}

$('set').onclick = () =>
  run((p, s) => {
    localStorage.setItem(KEY, JSON.stringify({ lat: p.coords.latitude, lon: p.coords.longitude }));
    return `Building point saved. Accuracy ${Math.round(p.coords.accuracy)} m, ${s} s.`;
  });

$('test').onclick = () =>
  run((p, s) => {
    const point = savedPoint();
    const accuracy = Math.round(p.coords.accuracy);
    if (!point) return `Accuracy ${accuracy} m, ${s} s. Set the building point first to see a distance.`;
    const distance = Math.round(distanceM(point, { lat: p.coords.latitude, lon: p.coords.longitude }));
    const verdict = { accept: 'ACCEPTED', accept_flag: 'ACCEPTED with a warning', reject: 'REJECTED' }[
      decideLocation(distance, accuracy, radius())
    ];
    return `${verdict}: distance ${distance} m, accuracy ${accuracy} m, ${s} s, radius ${radius()} m.`;
  });

$('copy').onclick = async () => {
  await navigator.clipboard.writeText(`${navigator.userAgent}\n${log.join('\n')}`);
  $('status').textContent = 'Results copied.';
};
