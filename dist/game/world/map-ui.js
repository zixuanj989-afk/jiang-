import {WORLD, blocked, buildingFootprint, buildings, facilities, kindFor, placeSpots} from '../../world-data.js';

const {width, height} = WORLD;
const listedBuildings = new Set(['ball', 'gym', 'tian']);
const labelledPlaces = new Set(['huanxi', 'danxin', 'court', 'bridge', 'garden', 'football', 'pond']);
const scenePlaces = new Set(['court', 'pond', 'football', 'danxin']);
const {id, name, bounds, entries} = facilities.find(facility => facility.id === 'wash');
const laundry = {
  id, name, position: entries.find(({x, y}) => !blocked(x, y)),
  marker: {x: bounds.x + bounds.w / 2, y: (entries[0].y + entries[1].y) / 2},
};
const mapBuildings = buildings.map(building => {
  const [id, name, x, y, w, h] = building;
  return {id, name, building, label: {x: x + w / 2, y: y + h + 15}};
});
const mapSpots = placeSpots.filter(([id]) => labelledPlaces.has(id)).map(spot => {
  const [id, name, x, y] = spot;
  return {id, name, marker: {x, y}, position: {x, y}, scene: scenePlaces.has(id) ? spot : null};
});
const garden = mapSpots.find(place => place.id === 'garden');
const markerLabelOffsets = new Map([[laundry.id, -10], [garden.id, 18]]);
const destinations = new Map([...mapBuildings, laundry, ...mapSpots].map(place => [place.id, place]));

export function createMapUI({document, state, directions, onTravel}) {
  const $ = id => document.getElementById(id);
  const map = $('bigMap');
  const view = {x: 0, y: 0, w: width, h: height};
  let zoomAnchor = null;
  let drag = null;

  function label(x, y, name) {
    return `<text x="${x}" y="${y}" text-anchor="middle" fill="#21435a" font-size="13" stroke="#edf9fb" stroke-width="3" paint-order="stroke">${name}</text>`;
  }

  function markup(labels) {
    let output = `<image href="assets/optimized/map.webp?v=tree-shadows" width="${width}" height="${height}"/>`;
    if (labels) {
      for (const {id, name, building, label: {x, y}} of mapBuildings) {
        const footprint = buildingFootprint(building).map(point => point.join(',')).join(' ');
        output += `<g class="map-destination" data-place="${id}"><polygon points="${footprint}" fill="transparent"/>${label(x, y, name)}<circle class="map-visited" cx="${x}" cy="${y - 21}" r="4" hidden/></g>`;
      }
      for (const {id, name, marker: {x, y}} of [...mapSpots, laundry]) {
        output += `<g class="map-destination" data-place="${id}"><circle cx="${x}" cy="${y}" r="15" fill="transparent"/>${label(x, y + (markerLabelOffsets.get(id) ?? 10), name)}`;
        if (markerLabelOffsets.has(id)) output += `<circle cx="${x}" cy="${y}" r="5" fill="#a7cbd2" stroke="#21435a" stroke-width="2"/>`;
        if (scenePlaces.has(id)||id==='wash') output += `<circle class="map-visited" cx="${x}" cy="${y - 8}" r="4" hidden/>`;
        output += '</g>';
      }
      output += '<circle class="map-zoom-anchor" r="7" hidden/>';
    } else {
      const {marker: {x, y}, name} = garden;
      output += `<g class="mini-landmark" data-place="${garden.id}"><circle cx="${x}" cy="${y}" r="11"/><text x="${x + 23}" y="${y + 20}">${name}</text></g>`;
    }
    return output + '<g class="map-player" pointer-events="none"><path d="M0 -26L-10 -9H10Z" fill="#fff4c7" stroke="#263e4e" stroke-width="2"/><circle r="8" fill="#f7ebbc" stroke="#263e4e" stroke-width="2"/></g>';
  }

  function updatePlayer(id) {
    $(id).querySelector('.map-player')?.setAttribute('transform', `translate(${state.p.x} ${state.p.y}) rotate(${180 + directions.indexOf(state.p.dir) * 45})`);
  }

  function update() {
    for (const id of ['minimap', 'bigMap']) {
      if (!$(id).querySelector('.map-player')) $(id).innerHTML = markup(id === 'bigMap');
      updatePlayer(id);
    }
    for (const marker of map.querySelectorAll('.map-visited')) {
      marker.toggleAttribute('hidden', !state.visited.has(marker.parentElement.dataset.place));
    }
  }

  const list = $('mapPlaces');
  for (const place of destinations.values()) {
    if (place.building && !kindFor(place.building) && !listedBuildings.has(place.id)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = place.name;
    button.dataset.place = place.id;
    list.append(button);
  }

  function showStatus(message = '') {
    const status = $('mapStatus');
    status.textContent = message;
    status.hidden = !message;
  }

  function travel(place) {
    showStatus(onTravel(place));
  }

  function mapPoint(event) {
    const point = map.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(map.getScreenCTM().inverse());
  }

  function withinView({x, y}) {
    return x >= view.x && x <= view.x + view.w && y >= view.y && y <= view.y + view.h;
  }

  function setAnchor(point) {
    zoomAnchor = point;
    const marker = map.querySelector('.map-zoom-anchor');
    if (point) {
      marker.setAttribute('cx', point.x);
      marker.setAttribute('cy', point.y);
    }
    marker.toggleAttribute('hidden', !point);
  }

  function setView(x, y, w, h) {
    Object.assign(view, {x: Math.max(0, Math.min(width - w, x)), y: Math.max(0, Math.min(height - h, y)), w, h});
    map.setAttribute('viewBox', `${view.x} ${view.y} ${w} ${h}`);
  }

  list.addEventListener('click', event => {
    const place = destinations.get(event.target.closest('[data-place]')?.dataset.place);
    if (place) travel(place);
  });
  map.addEventListener('click', event => {
    if (event.button !== 0) return;
    const place = destinations.get(event.target.closest('[data-place]')?.dataset.place);
    if (place) {
      travel(place);
      return;
    }
    const point = mapPoint(event);
    if (withinView(point)) setAnchor(point);
  });
  map.addEventListener('wheel', event => {
    event.preventDefault();
    if (!event.deltaY || drag) return;
    const w = Math.max(width / 5, Math.min(width, view.w * (event.deltaY < 0 ? 1 / 1.2 : 1.2)));
    if (w === view.w) return;
    const anchor = zoomAnchor ?? {x: view.x + view.w / 2, y: view.y + view.h / 2};
    const scale = w / view.w;
    setView(anchor.x - (anchor.x - view.x) * scale, anchor.y - (anchor.y - view.y) * scale, w, height * w / width);
  }, {passive: false});
  map.addEventListener('pointerdown', event => {
    if (event.button !== 1) return;
    event.preventDefault();
    const matrix = map.getScreenCTM();
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, scale: matrix.a};
    map.setPointerCapture(event.pointerId);
    map.classList.add('panning');
  });
  map.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!dx && !dy) return;
    if (zoomAnchor) setAnchor(null);
    setView(view.x - dx / drag.scale, view.y - dy / drag.scale, view.w, view.h);
    Object.assign(drag, {x: event.clientX, y: event.clientY});
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    map.addEventListener(type, event => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      map.classList.remove('panning');
    });
  }
  map.addEventListener('auxclick', event => {
    if (event.button === 1) event.preventDefault();
  });

  return {update, showStatus, updatePlayers: () => ['minimap', 'bigMap'].forEach(updatePlayer)};
}
