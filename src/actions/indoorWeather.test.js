import { parsePm25Sensors } from './indoorWeather';

describe('parsePm25Sensors', () => {
  it('parses labels and entity ids in display order', () => {
    const sensors = parsePm25Sensors(JSON.stringify([
      { label: '客厅', entity_id: 'sensor.livingroom' },
      { label: '厨房', entity_id: 'sensor.kitchen' },
    ]));

    expect(sensors).toEqual([
      { key: 'pm25-0', label: '客厅', entityID: 'sensor.livingroom' },
      { key: 'pm25-1', label: '厨房', entityID: 'sensor.kitchen' },
    ]);
  });

  it('returns an empty list for missing or invalid config', () => {
    expect(parsePm25Sensors(undefined)).toEqual([]);
    expect(parsePm25Sensors('')).toEqual([]);
    expect(parsePm25Sensors('not json')).toEqual([]);
    expect(parsePm25Sensors('{"label": "客厅"}')).toEqual([]);
  });

  it('filters out entries without a label or entity id', () => {
    const sensors = parsePm25Sensors(JSON.stringify([
      { label: '客厅', entity_id: 'sensor.livingroom' },
      { label: '', entity_id: 'sensor.no_label' },
      { label: '厨房' },
      null,
    ]));

    expect(sensors).toEqual([
      { key: 'pm25-0', label: '客厅', entityID: 'sensor.livingroom' },
    ]);
  });

  it('trims surrounding whitespace', () => {
    const sensors = parsePm25Sensors(JSON.stringify([
      { label: ' 客厅 ', entity_id: ' sensor.livingroom ' },
    ]));

    expect(sensors).toEqual([
      { key: 'pm25-0', label: '客厅', entityID: 'sensor.livingroom' },
    ]);
  });
});
