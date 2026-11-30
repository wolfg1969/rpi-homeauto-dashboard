process.env.REACT_APP_HA_INDOOR_PM25_SENSORS = JSON.stringify([
  { label: '客厅', entity_id: 'sensor.livingroom' },
  { label: '厨房', entity_id: 'sensor.kitchen' },
  { label: '大卧室', entity_id: 'sensor.master_bedroom' },
  { label: '小卧室', entity_id: 'sensor.small_bedroom' },
]);

const reducer = require('./indoorAirQuality').default;
const { GET_INDOOR_PM25 } = require('../actions/indoorWeather');

const room = (key, Data, LastUpdate) => ({ key, Data, LastUpdate });

const action = rooms => ({ type: GET_INDOOR_PM25, payload: { rooms } });

describe('indoorAirQuality reducer', () => {
  it('initializes four empty rooms in display order', () => {
    const state = reducer(undefined, { type: '@@INIT' });

    expect(state.rooms.map(item => item.key)).toEqual([
      'pm25-0', 'pm25-1', 'pm25-2', 'pm25-3',
    ]);
    expect(state.rooms.every(item => item.Data === '' && item.isStale === false)).toBe(true);
    expect(state.rooms.map(item => item.label)).toEqual(['客厅', '厨房', '大卧室', '小卧室']);
  });

  it('updates all rooms independently, keeping 0 as a valid reading', () => {
    const state = reducer(undefined, action([
      room('pm25-0', '12 µg/m³', 't1'),
      room('pm25-1', '40 µg/m³', 't2'),
      room('pm25-2', '80 µg/m³', 't3'),
      room('pm25-3', '0 µg/m³', 't4'),
    ]));

    expect(state.rooms[0].Data).toBe('12 µg/m³');
    expect(state.rooms[3].Data).toBe('0 µg/m³');
    expect(state.rooms.every(item => item.isStale === false)).toBe(true);
  });

  it('keeps only the unavailable room stale', () => {
    const first = reducer(undefined, action([
      room('pm25-0', '12 µg/m³', 't1'),
      room('pm25-1', '40 µg/m³', 't2'),
      room('pm25-2', '80 µg/m³', 't3'),
      room('pm25-3', '20 µg/m³', 't4'),
    ]));

    const second = reducer(first, action([
      room('pm25-0', 'unavailable', ''),
      room('pm25-1', '45 µg/m³', 't5'),
      room('pm25-2', 'unknown', ''),
      room('pm25-3', '21 µg/m³', 't6'),
    ]));

    expect(second.rooms[0]).toMatchObject({
      Data: '12 µg/m³',
      LastUpdate: 't1',
      isStale: true,
    });
    expect(second.rooms[1]).toMatchObject({
      Data: '45 µg/m³',
      isStale: false,
    });
    expect(second.rooms[2]).toMatchObject({
      Data: '80 µg/m³',
      isStale: true,
    });
    expect(second.rooms[3]).toMatchObject({
      Data: '21 µg/m³',
      isStale: false,
    });
  });

  it('clears stale after a valid reading returns', () => {
    const stale = reducer(undefined, action([
      room('pm25-0', 'unavailable', ''),
    ]));

    expect(stale.rooms[0]).toMatchObject({
      Data: '',
      isStale: true,
    });

    const recovered = reducer(stale, action([
      room('pm25-0', '9 µg/m³', 't7'),
    ]));

    expect(recovered.rooms[0]).toMatchObject({
      Data: '9 µg/m³',
      LastUpdate: 't7',
      isStale: false,
      lastValidData: '9 µg/m³',
      lastValidLastUpdate: 't7',
    });
  });
});
