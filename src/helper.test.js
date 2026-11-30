import { getPm25ClassName, parseSensorNumber } from './helper';

describe('getPm25ClassName', () => {
  it('maps PM2.5 concentration boundaries without holes', () => {
    expect(getPm25ClassName(0)).toBe('pm25-green');
    expect(getPm25ClassName(35)).toBe('pm25-green');
    expect(getPm25ClassName(35.5)).toBe('pm25-yellow');
    expect(getPm25ClassName(75)).toBe('pm25-yellow');
    expect(getPm25ClassName(75.1)).toBe('pm25-orange');
    expect(getPm25ClassName(115)).toBe('pm25-orange');
    expect(getPm25ClassName(116)).toBe('pm25-red');
    expect(getPm25ClassName(150)).toBe('pm25-red');
    expect(getPm25ClassName(151)).toBe('pm25-purple');
    expect(getPm25ClassName(250)).toBe('pm25-purple');
    expect(getPm25ClassName(251)).toBe('pm25-maroon');
  });

  it('treats unavailable and negative values as unavailable', () => {
    expect(getPm25ClassName('unavailable')).toBe('pm25-unavailable');
    expect(getPm25ClassName('unknown')).toBe('pm25-unavailable');
    expect(getPm25ClassName(-1)).toBe('pm25-unavailable');
    expect(getPm25ClassName(null)).toBe('pm25-unavailable');
    expect(getPm25ClassName('')).toBe('pm25-unavailable');
  });

  it('parses values with units', () => {
    expect(parseSensorNumber('12.3 µg/m³')).toBe(12.3);
    expect(parseSensorNumber('0 µg/m³')).toBe(0);
    expect(parseSensorNumber(8)).toBe(8);
    expect(parseSensorNumber('unavailable')).toBe(null);
    expect(parseSensorNumber('unknown')).toBe(null);
  });
});
